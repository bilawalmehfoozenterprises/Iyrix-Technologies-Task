import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, test } from "node:test";

import { and, eq } from "drizzle-orm";

import { auditEvents } from "@/dal/schema/audit-events";
import { mailboxItems } from "@/dal/schema/mailbox-items";
import { orders } from "@/dal/schema/orders";
import { users } from "@/dal/schema/users";
import { createOrder } from "@/dal/orders";
import { getDatabase, getDatabasePool } from "@/server/database";
import { runMailboxWorker } from "@/features/orders/services/run-mailbox-worker";
import type { MailboxProvider } from "@/features/orders/providers/provider";

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
if (!testDatabaseUrl) throw new Error("TEST_DATABASE_URL is required for the worker integration test.");

const parsedTestUrl = new URL(testDatabaseUrl);
if (
  !["localhost", "127.0.0.1", "::1"].includes(parsedTestUrl.hostname)
  || !decodeURIComponent(parsedTestUrl.pathname.slice(1)).endsWith("_test")
) {
  throw new Error("The worker integration test requires an isolated local PostgreSQL database ending in _test.");
}

process.env.DATABASE_URL = testDatabaseUrl;
const database = getDatabase();
const pool = getDatabasePool();
const customerEmail = `worker-integration-${randomUUID()}@example.test`;
let customerId: string | null = null;

after(async () => {
  const [customer] = await database.select({ id: users.id }).from(users).where(eq(users.email, customerEmail));
  if (customer) {
    await database.delete(orders).where(eq(orders.customerId, customer.id));
    await database.delete(users).where(eq(users.id, customer.id));
  }
  await pool.end();
});

async function createTestOrder(mailboxCount: number): Promise<string> {
  if (!customerId) {
    const [customer] = await database
      .insert(users)
      .values({ email: customerEmail })
      .returning({ id: users.id });
    assert.ok(customer);
    customerId = customer.id;
  }

  const result = await createOrder({
    customerId,
    reference: `MW-${randomUUID().slice(0, 20)}`,
    domain: "example.com",
    provider: "GOOGLE",
    mailboxCount,
    idempotencyKey: randomUUID(),
    requestHash: randomUUID().replaceAll("-", "").slice(0, 64),
  });
  assert.equal(result.kind, "created");
  if (result.kind !== "created") throw new Error("Could not create the worker integration order.");
  return result.orderId;
}

function deterministicProvider(
  run: (mailboxId: string) => Promise<void> | void,
): MailboxProvider {
  return {
    name: "google",
    provisionMailbox: ({ mailboxId }) => Promise.resolve(run(mailboxId)),
  };
}

test("concurrent worker runs claim each mailbox only once", async () => {
  const orderId = await createTestOrder(4);
  const calls: string[] = [];
  const provider = deterministicProvider(async (mailboxId) => {
    calls.push(mailboxId);
    await new Promise((resolve) => setTimeout(resolve, 10));
  });
  const providers = { google: provider, microsoft: { ...provider, name: "microsoft" as const } };

  const processed = await Promise.all([
    runMailboxWorker({ providers }),
    runMailboxWorker({ providers }),
  ]);

  assert.equal(processed.flat().reduce((total, count) => total + count, 0), 4);
  assert.equal(calls.length, 4);
  assert.equal(new Set(calls).size, 4);

  const savedMailboxes = await database
    .select({ status: mailboxItems.status, workState: mailboxItems.workState })
    .from(mailboxItems)
    .where(eq(mailboxItems.orderId, orderId));
  assert.equal(savedMailboxes.length, 4);
  assert.ok(savedMailboxes.every((mailbox) => mailbox.status === "ACTIVE" && mailbox.workState === "COMPLETED"));

  const [savedOrder] = await database.select({ status: orders.status }).from(orders).where(eq(orders.id, orderId));
  assert.equal(savedOrder?.status, "ACTIVE");
});

test("a failed provider attempt is audited and retried once before order rollup", async () => {
  const orderId = await createTestOrder(1);
  let calls = 0;
  const provider = deterministicProvider(() => {
    calls += 1;
    if (calls === 1) throw new Error("deterministic provider failure");
  });

  assert.equal(await runMailboxWorker({ providers: { google: provider, microsoft: { ...provider, name: "microsoft" } } }), 2);

  const [mailbox] = await database
    .select({ status: mailboxItems.status, workState: mailboxItems.workState, attemptCount: mailboxItems.attemptCount })
    .from(mailboxItems)
    .where(eq(mailboxItems.orderId, orderId));
  assert.deepEqual(mailbox, { status: "ACTIVE", workState: "COMPLETED", attemptCount: 2 });

  const events = await database
    .select({ entityType: auditEvents.entityType, fromStatus: auditEvents.fromStatus, toStatus: auditEvents.toStatus })
    .from(auditEvents)
    .where(and(eq(auditEvents.orderId, orderId), eq(auditEvents.entityType, "MAILBOX")));
  assert.deepEqual(events.map(({ fromStatus, toStatus }) => [fromStatus, toStatus]), [
    ["PENDING", "PROVISIONING"],
    ["PROVISIONING", "FAILED"],
    ["FAILED", "PENDING"],
    ["PENDING", "PROVISIONING"],
    ["PROVISIONING", "ACTIVE"],
  ]);

  const [savedOrder] = await database.select({ status: orders.status }).from(orders).where(eq(orders.id, orderId));
  assert.equal(savedOrder?.status, "ACTIVE");
});
