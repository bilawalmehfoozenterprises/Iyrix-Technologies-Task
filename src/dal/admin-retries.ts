import "server-only";

import { and, eq } from "drizzle-orm";

import { auditEvents } from "@/dal/schema/audit-events";
import { mailboxItems } from "@/dal/schema/mailbox-items";
import { orders } from "@/dal/schema/orders";
import { transitionOrderStatus } from "@/features/orders/domain/order-state";
import { getDatabase } from "@/server/database";

export type RetryFailedMailboxesResult =
  | { kind: "retried"; orderId: string; mailboxCount: number }
  | { kind: "not-found" }
  | { kind: "invalid-transition" };

/**
 * Returns only terminally failed mailboxes to the queue and records the admin retry.
 * The order lock keeps two admins from resetting the same failures in parallel; both
 * the reset and audit history commit together, so the worker cannot see a partial retry.
 */
export async function retryFailedMailboxes({
  orderId,
  adminUserId,
}: {
  orderId: string;
  adminUserId: string;
}): Promise<RetryFailedMailboxesResult> {
  const database = getDatabase();

  return database.transaction(async (transaction) => {
    const [order] = await transaction
      .select({ id: orders.id, status: orders.status })
      .from(orders)
      .where(eq(orders.id, orderId))
      .for("update")
      .limit(1);

    if (!order) return { kind: "not-found" };
    if (!transitionOrderStatus(order.status, "PENDING").ok) {
      return { kind: "invalid-transition" };
    }

    const failedItems = await transaction
      .select({ id: mailboxItems.id })
      .from(mailboxItems)
      .where(and(
        eq(mailboxItems.orderId, order.id),
        eq(mailboxItems.status, "FAILED"),
        eq(mailboxItems.workState, "COMPLETED"),
      ));

    if (failedItems.length === 0) return { kind: "invalid-transition" };
    const retriedAt = new Date();
    const failedIds = failedItems.map(({ id }) => id);

    const resetItems = await transaction
      .update(mailboxItems)
      .set({
        status: "PENDING",
        workState: "QUEUED",
        attemptCount: 0,
        availableAt: retriedAt,
        claimToken: null,
        claimedAt: null,
        leaseExpiresAt: null,
        completedAt: null,
        lastError: null,
        updatedAt: retriedAt,
      })
      .where(and(
        eq(mailboxItems.orderId, order.id),
        eq(mailboxItems.status, "FAILED"),
        eq(mailboxItems.workState, "COMPLETED"),
      ))
      .returning({ id: mailboxItems.id });

    if (resetItems.length !== failedItems.length) {
      throw new Error("Failed mailbox set changed during admin retry.");
    }

    await transaction
      .update(orders)
      .set({ status: "PENDING", updatedAt: retriedAt })
      .where(and(eq(orders.id, order.id), eq(orders.status, "FAILED")));

    await transaction.insert(auditEvents).values([
      {
        orderId: order.id,
        entityType: "ORDER",
        fromStatus: "FAILED",
        toStatus: "PENDING",
        actorType: "ADMIN",
        actorUserId: adminUserId,
        createdAt: retriedAt,
      },
      ...failedIds.map((mailboxItemId) => ({
        orderId: order.id,
        mailboxItemId,
        entityType: "MAILBOX" as const,
        fromStatus: "FAILED" as const,
        toStatus: "PENDING" as const,
        actorType: "ADMIN" as const,
        actorUserId: adminUserId,
        createdAt: retriedAt,
      })),
    ]);

    return { kind: "retried", orderId: order.id, mailboxCount: resetItems.length };
  });
}
