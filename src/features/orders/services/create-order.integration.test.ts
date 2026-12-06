import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, test } from "node:test";

import { eq } from "drizzle-orm";

import { auditEvents } from "@/dal/schema/audit-events";
import { idempotencyRecords } from "@/dal/schema/idempotency-records";
import { mailboxItems } from "@/dal/schema/mailbox-items";
import { orders } from "@/dal/schema/orders";
import { users } from "@/dal/schema/users";
import { getDatabase, getDatabasePool } from "@/server/database";

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
if (!testDatabaseUrl) throw new Error("TEST_DATABASE_URL is required for the isolated order integration test.");

const parsedUrl = new URL(testDatabaseUrl);
const testDatabaseName = decodeURIComponent(parsedUrl.pathname.slice(1));
if (!["localhost", "127.0.0.1", "::1"].includes(parsedUrl.hostname) || !testDatabaseName.endsWith("_test")) {
  throw new Error("The order integration test requires a local PostgreSQL database ending in _test.");
}

process.env.DATABASE_URL = testDatabaseUrl;
const database = getDatabase();
const pool = getDatabasePool();
const customerEmail = `order-integration-${randomUUID()}@example.test`;

after(async () => {
  const [customer] = await database.select({ id: users.id }).from(users).where(eq(users.email, customerEmail));
  if (customer) {
    await database.delete(orders).where(eq(orders.customerId, customer.id));
    await database.delete(users).where(eq(users.id, customer.id));
  }
  await pool.end();
});

test("creates an order transactionally and replays only the matching idempotent request", async () => {
  const { createOrder } = await import("@/dal/orders");
  const [customer] = await database.insert(users).values({ email: customerEmail }).returning({ id: users.id });
  assert.ok(customer, "test customer should be inserted");

  const idempotencyKey = randomUUID();
  const request = {
    customerId: customer.id,
    reference: `MO-${randomUUID().slice(0, 16)}`,
    domain: "example.com",
    provider: "GOOGLE" as const,
    mailboxCount: 3,
    idempotencyKey,
    requestHash: "a".repeat(64),
  };

  const first = await createOrder(request);
  assert.equal(first.kind, "created");
  if (first.kind !== "created") return;

  const replay = await createOrder({ ...request, reference: `MO-${randomUUID().slice(0, 16)}` });
  assert.deepEqual(replay, { kind: "replayed", orderId: first.orderId, reference: first.reference });

  const mismatch = await createOrder({ ...request, mailboxCount: 4, requestHash: "b".repeat(64) });
  assert.deepEqual(mismatch, { kind: "idempotency-conflict" });

  const [savedOrder] = await database.select().from(orders).where(eq(orders.id, first.orderId));
  const savedMailboxes = await database.select().from(mailboxItems).where(eq(mailboxItems.orderId, first.orderId));
  const savedRequest = await database.select().from(idempotencyRecords).where(eq(idempotencyRecords.orderId, first.orderId));
  const savedAudit = await database.select().from(auditEvents).where(eq(auditEvents.orderId, first.orderId));

  assert.equal(savedOrder?.mailboxCount, 3);
  assert.equal(savedMailboxes.length, 3);
  assert.equal(savedRequest.length, 1);
  assert.equal(savedAudit.length, 1);
});
