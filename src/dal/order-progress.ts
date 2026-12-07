import "server-only";

import { and, eq, sql } from "drizzle-orm";

import type { OrderReadScope } from "@/dal/orders";
import { mailboxItems } from "@/dal/schema/mailbox-items";
import { orders } from "@/dal/schema/orders";
import type { OrderProgress } from "@/features/orders/domain/order-progress";
import { getDatabase } from "@/server/database";

/**
 * Reads only the fields needed for a live progress display.
 * Customer requests stay scoped to the session owner's orders so polling cannot
 * reveal whether another customer's order exists.
 */
export async function getOrderProgress(
  scope: OrderReadScope,
  orderId: string,
): Promise<OrderProgress | null> {
  const database = getDatabase();
  const conditions = [eq(orders.id, orderId)];
  if (scope.kind === "customer") conditions.push(eq(orders.customerId, scope.customerId));

  const [order] = await database
    .select({ status: orders.status, mailboxCount: orders.mailboxCount })
    .from(orders)
    .where(and(...conditions))
    .limit(1);
  if (!order) return null;

  const [mailboxes, [ready]] = await Promise.all([
    database
      .select({ ordinal: mailboxItems.ordinal, status: mailboxItems.status })
      .from(mailboxItems)
      .where(eq(mailboxItems.orderId, orderId))
      .orderBy(mailboxItems.ordinal),
    database
      .select({ count: sql<number>`count(*)::int` })
      .from(mailboxItems)
      .where(and(eq(mailboxItems.orderId, orderId), eq(mailboxItems.status, "ACTIVE"))),
  ]);

  return {
    status: order.status,
    mailboxCount: order.mailboxCount,
    readyCount: ready?.count ?? 0,
    mailboxes,
  };
}
