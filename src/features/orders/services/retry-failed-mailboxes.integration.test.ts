import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";

import { eq, inArray } from "drizzle-orm";

import { retryFailedMailboxes } from "@/dal/admin-retries";
import { getOrderDetail } from "@/dal/orders";
import { auditEvents } from "@/dal/schema/audit-events";
import { mailboxItems } from "@/dal/schema/mailbox-items";
import { orders } from "@/dal/schema/orders";
import { users } from "@/dal/schema/users";
import { getDatabase, getDatabasePool } from "@/server/database";

test("admin retry resets only failed mailboxes and records all changes atomically", async () => {
  const database = getDatabase();
  const token = randomUUID();
  const adminEmail = `admin-${token}@example.test`;
  const [admin] = await database.insert(users).values({
    email: adminEmail, role: "ADMIN", passwordHash: "test-hash",
  }).returning({ id: users.id });
  assert.ok(admin);

  const [order] = await database.insert(orders).values({
    reference: `MO-${token.slice(0, 16)}`, customerId: admin.id, domain: "retry.example.test",
    provider: "GOOGLE", mailboxCount: 3, status: "FAILED",
  }).returning({ id: orders.id });
  assert.ok(order);

  const now = new Date();
  const [activeItem, ...failedItems] = await database.insert(mailboxItems).values([
    { orderId: order.id, ordinal: 1, status: "ACTIVE", workState: "COMPLETED", attemptCount: 1, completedAt: now },
    { orderId: order.id, ordinal: 2, status: "FAILED", workState: "COMPLETED", attemptCount: 2, completedAt: now, lastError: "mock failure" },
    { orderId: order.id, ordinal: 3, status: "FAILED", workState: "COMPLETED", attemptCount: 2, completedAt: now, lastError: "mock failure" },
  ]).returning({ id: mailboxItems.id, ordinal: mailboxItems.ordinal });

  try {
    const result = await retryFailedMailboxes({ orderId: order.id, adminUserId: admin.id });
    assert.deepEqual(result, { kind: "retried", orderId: order.id, mailboxCount: 2 });

    const saved = await database.select().from(mailboxItems).where(eq(mailboxItems.orderId, order.id));
    const active = saved.find(({ ordinal }) => ordinal === 1);
    assert.equal(active?.status, "ACTIVE");
    assert.equal(active?.workState, "COMPLETED");
    for (const item of saved.filter(({ ordinal }) => ordinal > 1)) {
      assert.equal(item.status, "PENDING");
      assert.equal(item.workState, "QUEUED");
      assert.equal(item.attemptCount, 0);
      assert.equal(item.completedAt, null);
      assert.equal(item.lastError, null);
    }

    const [savedOrder] = await database.select().from(orders).where(eq(orders.id, order.id));
    assert.equal(savedOrder?.status, "PENDING");
    const events = await database.select().from(auditEvents).where(eq(auditEvents.orderId, order.id));
    assert.equal(events.length, 3);
    assert.equal(events.filter(({ entityType, fromStatus, toStatus, actorUserId }) =>
      entityType === "ORDER" && fromStatus === "FAILED" && toStatus === "PENDING" && actorUserId === admin.id,
    ).length, 1);
    assert.equal(events.filter(({ entityType, fromStatus, toStatus, actorUserId }) =>
      entityType === "MAILBOX" && fromStatus === "FAILED" && toStatus === "PENDING" && actorUserId === admin.id,
    ).length, 2);

    const adminDetail = await getOrderDetail({ scope: { kind: "admin" }, orderId: order.id });
    assert.equal(adminDetail?.customerEmail, adminEmail);
    assert.equal(adminDetail?.auditEvents.find(({ actorType }) => actorType === "ADMIN")?.actorEmail, adminEmail);
    assert.ok(adminDetail?.auditEvents.every((event) => event.mailboxOrdinal !== null || event.entityType === "ORDER"));

    const customerDetail = await getOrderDetail({ scope: { kind: "customer", customerId: admin.id }, orderId: order.id });
    assert.equal(customerDetail?.customerEmail, null);
    assert.ok(customerDetail?.auditEvents.every((event) => event.actorEmail === null));

    assert.deepEqual(
      await retryFailedMailboxes({ orderId: order.id, adminUserId: admin.id }),
      { kind: "invalid-transition" },
    );
  } finally {
    await database.delete(auditEvents).where(eq(auditEvents.orderId, order.id));
    await database.delete(mailboxItems).where(inArray(mailboxItems.id, [activeItem!.id, ...failedItems.map(({ id }) => id)]));
    await database.delete(orders).where(eq(orders.id, order.id));
    await database.delete(users).where(eq(users.id, admin.id));
    await getDatabasePool().end();
  }
});
