import "server-only";

import { and, count, desc, eq, inArray, sql, type SQL } from "drizzle-orm";

import { auditEvents } from "@/dal/schema/audit-events";
import { idempotencyRecords } from "@/dal/schema/idempotency-records";
import { mailboxItems } from "@/dal/schema/mailbox-items";
import { orders } from "@/dal/schema/orders";
import { users } from "@/dal/schema/users";
import { getDatabase } from "@/server/database";

export type OrderReadScope =
  | { kind: "customer"; customerId: string }
  | { kind: "admin" };

export type OrderListItem = {
  id: string;
  reference: string;
  domain: string;
  provider: "GOOGLE" | "MICROSOFT";
  mailboxCount: number;
  status: "PENDING" | "PROVISIONING" | "ACTIVE" | "FAILED";
  createdAt: Date;
  updatedAt: Date;
  mailboxStatusCounts: Partial<Record<OrderListItem["status"], number>>;
};

export type OrderDetail = OrderListItem & {
  customerEmail: string | null;
  mailboxes: Array<{
    id: string;
    ordinal: number;
    status: OrderListItem["status"];
    createdAt: Date;
    updatedAt: Date;
  }>;
  auditEvents: Array<{
    id: string;
    entityType: "ORDER" | "MAILBOX";
    fromStatus: OrderListItem["status"] | null;
    toStatus: OrderListItem["status"];
    actorType: "CUSTOMER" | "ADMIN" | "WORKER" | "SYSTEM";
    actorEmail: string | null;
    mailboxOrdinal: number | null;
    createdAt: Date;
  }>;
};

export type CreateOrderInput = {
  customerId: string;
  reference: string;
  domain: string;
  provider: "GOOGLE" | "MICROSOFT";
  mailboxCount: number;
  idempotencyKey: string;
  requestHash: string;
};

export type CreateOrderResult =
  | { kind: "created"; orderId: string; reference: string }
  | { kind: "replayed"; orderId: string; reference: string }
  | { kind: "idempotency-conflict" };

/**
 * Creates the order, mailbox rows, first audit entry, and idempotency record together.
 * A transaction-scoped lock makes simultaneous requests with the same customer key
 * reuse the first order or report that the key was reused for different input.
 * `customerId` must come from the authenticated customer context established by the service.
 */
export async function createOrder(input: CreateOrderInput): Promise<CreateOrderResult> {
  const database = getDatabase();

  return database.transaction(async (transaction) => {
    await transaction.execute(sql`
      select pg_advisory_xact_lock(
        hashtext(${input.customerId}),
        hashtext(${input.idempotencyKey})
      )
    `);

    const [existingRequest] = await transaction
      .select({
        requestHash: idempotencyRecords.requestHash,
        orderId: orders.id,
        reference: orders.reference,
      })
      .from(idempotencyRecords)
      .innerJoin(orders, eq(idempotencyRecords.orderId, orders.id))
      .where(
        and(
          eq(idempotencyRecords.userId, input.customerId),
          eq(idempotencyRecords.key, input.idempotencyKey),
        ),
      )
      .limit(1);

    if (existingRequest) {
      return existingRequest.requestHash === input.requestHash
        ? {
            kind: "replayed",
            orderId: existingRequest.orderId,
            reference: existingRequest.reference,
          }
        : { kind: "idempotency-conflict" };
    }

    const [order] = await transaction
      .insert(orders)
      .values({
        reference: input.reference,
        customerId: input.customerId,
        domain: input.domain,
        provider: input.provider,
        mailboxCount: input.mailboxCount,
      })
      .returning({ id: orders.id, reference: orders.reference });

    if (!order) {
      throw new Error("Order insert did not return a record.");
    }

    await transaction.insert(mailboxItems).values(
      Array.from({ length: input.mailboxCount }, (_, index) => ({
        orderId: order.id,
        ordinal: index + 1,
      })),
    );

    await transaction.insert(idempotencyRecords).values({
      userId: input.customerId,
      key: input.idempotencyKey,
      requestHash: input.requestHash,
      orderId: order.id,
    });

    await transaction.insert(auditEvents).values({
      orderId: order.id,
      entityType: "ORDER",
      fromStatus: null,
      toStatus: "PENDING",
      actorType: "CUSTOMER",
      actorUserId: input.customerId,
    });

    return { kind: "created", orderId: order.id, reference: order.reference };
  });
}

export type ListOrdersInput = {
  scope: OrderReadScope;
  limit?: number;
  offset?: number;
};

/**
 * Lists orders for one customer or for an admin-authorized caller.
 * Customer filtering is applied in SQL so another customer's rows never enter the result.
 * Services must establish the caller's identity and role before choosing the scope.
 */
export async function listOrders({ scope, limit, offset = 0 }: ListOrdersInput): Promise<OrderListItem[]> {
  const database = getDatabase();
  const where = scope.kind === "customer" ? eq(orders.customerId, scope.customerId) : undefined;

  const query = database
    .select({
      id: orders.id,
      reference: orders.reference,
      domain: orders.domain,
      provider: orders.provider,
      mailboxCount: orders.mailboxCount,
      status: orders.status,
      createdAt: orders.createdAt,
      updatedAt: orders.updatedAt,
    })
    .from(orders)
    .where(where)
    .orderBy(desc(orders.createdAt), desc(orders.id));

  const rows = limit === undefined
    ? await query
    : await query.limit(limit).offset(offset);

  if (rows.length === 0) {
    return [];
  }

  const counts = await database
    .select({
      orderId: mailboxItems.orderId,
      status: mailboxItems.status,
      count: sql<number>`count(*)::int`,
    })
    .from(mailboxItems)
    .where(inArray(mailboxItems.orderId, rows.map(({ id }) => id)))
    .groupBy(mailboxItems.orderId, mailboxItems.status);

  const countsByOrder = new Map<string, Partial<Record<OrderListItem["status"], number>>>();
  for (const row of counts) {
    const orderCounts = countsByOrder.get(row.orderId) ?? {};
    orderCounts[row.status] = row.count;
    countsByOrder.set(row.orderId, orderCounts);
  }

  return rows.map((row) => ({
    ...row,
    mailboxStatusCounts: countsByOrder.get(row.id) ?? {},
  }));
}

export type AdminOrderListItem = {
  id: string;
  reference: string;
  customerEmail: string;
  domain: string;
  provider: OrderListItem["provider"];
  mailboxCount: number;
  readyCount: number;
  status: OrderListItem["status"];
  createdAt: Date;
};

export type ListAdminOrdersInput = {
  status?: OrderListItem["status"];
  provider?: OrderListItem["provider"];
  limit: number;
  offset: number;
};

/**
 * Returns a filtered page of orders with the customer and ready mailbox count.
 * The admin query checks the caller's role before it chooses this all-customer read path.
 */
export async function listAdminOrders({
  status,
  provider,
  limit,
  offset,
}: ListAdminOrdersInput): Promise<{ items: AdminOrderListItem[]; total: number }> {
  const database = getDatabase();
  const conditions: SQL[] = [];
  if (status) conditions.push(eq(orders.status, status));
  if (provider) conditions.push(eq(orders.provider, provider));
  const where = conditions.length ? and(...conditions) : undefined;

  const [totalRows, rows] = await Promise.all([
    database.select({ total: count() }).from(orders).where(where),
    database
      .select({
        id: orders.id,
        reference: orders.reference,
        customerEmail: users.email,
        domain: orders.domain,
        provider: orders.provider,
        mailboxCount: orders.mailboxCount,
        status: orders.status,
        createdAt: orders.createdAt,
      })
      .from(orders)
      .innerJoin(users, eq(orders.customerId, users.id))
      .where(where)
      .orderBy(desc(orders.createdAt), desc(orders.id))
      .limit(limit)
      .offset(offset),
  ]);

  if (rows.length === 0) {
    return { items: [], total: totalRows[0]?.total ?? 0 };
  }

  const mailboxCounts = await database
    .select({
      orderId: mailboxItems.orderId,
      status: mailboxItems.status,
      count: sql<number>`count(*)::int`,
    })
    .from(mailboxItems)
    .where(inArray(mailboxItems.orderId, rows.map(({ id }) => id)))
    .groupBy(mailboxItems.orderId, mailboxItems.status);

  const readyByOrder = new Map<string, number>();
  for (const row of mailboxCounts) {
    if (row.status === "ACTIVE") readyByOrder.set(row.orderId, row.count);
  }

  return {
    items: rows.map((row) => ({
      ...row,
      readyCount: readyByOrder.get(row.id) ?? 0,
    })),
    total: totalRows[0]?.total ?? 0,
  };
}

export type GetOrderDetailInput = {
  scope: OrderReadScope;
  orderId: string;
};

/**
 * Returns details only in the authenticated caller's scope, with admin-only customer and actor emails.
 * Customer results keep those identities null, and missing/out-of-scope orders are indistinguishable.
 */
export async function getOrderDetail({ scope, orderId }: GetOrderDetailInput): Promise<OrderDetail | null> {
  const database = getDatabase();
  const [order] = scope.kind === "admin"
    ? await database
      .select({
        id: orders.id,
        reference: orders.reference,
        domain: orders.domain,
        provider: orders.provider,
        mailboxCount: orders.mailboxCount,
        status: orders.status,
        createdAt: orders.createdAt,
        updatedAt: orders.updatedAt,
        customerEmail: users.email,
      })
      .from(orders)
      .innerJoin(users, eq(orders.customerId, users.id))
      .where(eq(orders.id, orderId))
      .limit(1)
    : await database
      .select({
        id: orders.id,
        reference: orders.reference,
        domain: orders.domain,
        provider: orders.provider,
        mailboxCount: orders.mailboxCount,
        status: orders.status,
        createdAt: orders.createdAt,
        updatedAt: orders.updatedAt,
        customerEmail: sql<string | null>`null`,
      })
      .from(orders)
      .where(and(eq(orders.id, orderId), eq(orders.customerId, scope.customerId)))
      .limit(1);

  if (!order) {
    return null;
  }

  const [mailboxes, events] = await Promise.all([
    database
      .select({
        id: mailboxItems.id,
        ordinal: mailboxItems.ordinal,
        status: mailboxItems.status,
        createdAt: mailboxItems.createdAt,
        updatedAt: mailboxItems.updatedAt,
      })
      .from(mailboxItems)
      .where(eq(mailboxItems.orderId, order.id))
      .orderBy(mailboxItems.ordinal),
    scope.kind === "admin"
      ? database
        .select({
          id: auditEvents.id,
          entityType: auditEvents.entityType,
          fromStatus: auditEvents.fromStatus,
          toStatus: auditEvents.toStatus,
          actorType: auditEvents.actorType,
          actorEmail: users.email,
          mailboxOrdinal: mailboxItems.ordinal,
          createdAt: auditEvents.createdAt,
        })
        .from(auditEvents)
        .leftJoin(mailboxItems, eq(auditEvents.mailboxItemId, mailboxItems.id))
        .leftJoin(users, eq(auditEvents.actorUserId, users.id))
        .where(eq(auditEvents.orderId, order.id))
        .orderBy(desc(auditEvents.createdAt), desc(auditEvents.id))
      : database
        .select({
          id: auditEvents.id,
          entityType: auditEvents.entityType,
          fromStatus: auditEvents.fromStatus,
          toStatus: auditEvents.toStatus,
          actorType: auditEvents.actorType,
          actorEmail: sql<string | null>`null`,
          mailboxOrdinal: mailboxItems.ordinal,
          createdAt: auditEvents.createdAt,
        })
        .from(auditEvents)
        .leftJoin(mailboxItems, eq(auditEvents.mailboxItemId, mailboxItems.id))
        .where(eq(auditEvents.orderId, order.id))
        .orderBy(desc(auditEvents.createdAt), desc(auditEvents.id)),
  ]);

  const counts = await database
    .select({
      status: mailboxItems.status,
      count: sql<number>`count(*)::int`,
    })
    .from(mailboxItems)
    .where(eq(mailboxItems.orderId, order.id))
    .groupBy(mailboxItems.status);

  const mailboxStatusCounts: OrderListItem["mailboxStatusCounts"] = {};
  for (const row of counts) {
    mailboxStatusCounts[row.status] = row.count;
  }

  return { ...order, mailboxStatusCounts, mailboxes, auditEvents: events };
}
