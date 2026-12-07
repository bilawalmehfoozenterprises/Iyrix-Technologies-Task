import "server-only";

import { randomUUID } from "node:crypto";
import { and, asc, eq, inArray, lte, or } from "drizzle-orm";

import { auditEvents } from "@/dal/schema/audit-events";
import { mailboxItems } from "@/dal/schema/mailbox-items";
import { orders } from "@/dal/schema/orders";
import { summarizeOrderProgress, transitionMailboxStatus, transitionOrderStatus } from "@/features/orders/domain/order-state";
import { getDatabase } from "@/server/database";

export type ClaimedMailboxWork = {
  mailboxId: string;
  orderId: string;
  claimToken: string;
  domain: string;
  provider: "GOOGLE" | "MICROSOFT";
  attemptCount: number;
};

/**
 * Gives one worker exclusive use of a mailbox until its short lease expires.
 * An interrupted call can be reclaimed with the same attempt number, while completed
 * items are never selected again.
 */
export async function claimNextMailboxWork(leaseMilliseconds = 60_000): Promise<ClaimedMailboxWork | null> {
  const database = getDatabase();

  return database.transaction(async (transaction) => {
    const now = new Date();
    const [candidate] = await transaction
      .select({
        mailboxId: mailboxItems.id,
        orderId: orders.id,
        orderStatus: orders.status,
        domain: orders.domain,
        provider: orders.provider,
        mailboxStatus: mailboxItems.status,
        workState: mailboxItems.workState,
        attemptCount: mailboxItems.attemptCount,
      })
      .from(mailboxItems)
      .innerJoin(orders, eq(mailboxItems.orderId, orders.id))
      .where(or(
        and(
          inArray(mailboxItems.workState, ["QUEUED", "RETRYABLE"]),
          lte(mailboxItems.availableAt, now),
        ),
        and(
          eq(mailboxItems.workState, "CLAIMED"),
          lte(mailboxItems.leaseExpiresAt, now),
        ),
      ))
      .orderBy(asc(mailboxItems.availableAt), asc(mailboxItems.createdAt), asc(mailboxItems.id))
      .limit(1)
      .for("update", { skipLocked: true });

    if (!candidate) return null;

    const recoveringClaim = candidate.workState === "CLAIMED";
    if (!recoveringClaim) {
      const transition = transitionMailboxStatus(candidate.mailboxStatus, "PROVISIONING");
      if (!transition.ok) throw new Error("Mailbox is not eligible for provisioning.");
    }

    const claimToken = randomUUID();
    const [claimed] = await transaction
      .update(mailboxItems)
      .set({
        ...(recoveringClaim ? {} : { status: "PROVISIONING" as const }),
        workState: "CLAIMED",
        attemptCount: candidate.attemptCount + (recoveringClaim ? 0 : 1),
        claimToken,
        claimedAt: now,
        leaseExpiresAt: new Date(now.getTime() + leaseMilliseconds),
        updatedAt: now,
      })
      .where(eq(mailboxItems.id, candidate.mailboxId))
      .returning({ attemptCount: mailboxItems.attemptCount });

    if (!claimed) throw new Error("Mailbox claim was not saved.");

    if (!recoveringClaim) {
      await transaction.insert(auditEvents).values({
        orderId: candidate.orderId,
        mailboxItemId: candidate.mailboxId,
        entityType: "MAILBOX",
        fromStatus: candidate.mailboxStatus,
        toStatus: "PROVISIONING",
        actorType: "WORKER",
      });
    }

    const [order] = await transaction
      .select({ status: orders.status })
      .from(orders)
      .where(eq(orders.id, candidate.orderId))
      .for("update");

    if (!order) throw new Error("Mailbox order no longer exists.");

    if (order.status === "PENDING") {
      const transition = transitionOrderStatus(order.status, "PROVISIONING");
      if (!transition.ok) throw new Error("Order cannot start provisioning.");
      await transaction
        .update(orders)
        .set({ status: transition.status, updatedAt: now })
        .where(eq(orders.id, candidate.orderId));
      await transaction.insert(auditEvents).values({
        orderId: candidate.orderId,
        entityType: "ORDER",
        fromStatus: order.status,
        toStatus: transition.status,
        actorType: "WORKER",
      });
    }

    return {
      mailboxId: candidate.mailboxId,
      orderId: candidate.orderId,
      claimToken,
      domain: candidate.domain,
      provider: candidate.provider,
      attemptCount: claimed.attemptCount,
    };
  });
}

/**
 * Saves a provider result only if this worker still owns the mailbox lease.
 * The mailbox history and final order rollup are written together so a stale worker
 * cannot overwrite a newer attempt or leave the order timeline incomplete.
 */
export async function finishMailboxWork(input: {
  mailboxId: string;
  claimToken: string;
  succeeded: boolean;
}): Promise<boolean> {
  const database = getDatabase();

  return database.transaction(async (transaction) => {
    const [work] = await transaction
      .select({
        orderId: mailboxItems.orderId,
        status: mailboxItems.status,
        attemptCount: mailboxItems.attemptCount,
      })
      .from(mailboxItems)
      .where(and(
        eq(mailboxItems.id, input.mailboxId),
        eq(mailboxItems.claimToken, input.claimToken),
        eq(mailboxItems.workState, "CLAIMED"),
      ))
      .for("update");

    if (!work) return false;

    const [order] = await transaction
      .select({ status: orders.status })
      .from(orders)
      .where(eq(orders.id, work.orderId))
      .for("update");

    if (!order) return false;

    const now = new Date();
    const resultingStatus = input.succeeded ? "ACTIVE" : "FAILED";
    const transition = transitionMailboxStatus(work.status, resultingStatus);
    if (!transition.ok) throw new Error("Mailbox result is not a valid status transition.");

    const shouldRetry = !input.succeeded && work.attemptCount < 2;
    const finalStatus = shouldRetry
      ? transitionMailboxStatus(transition.status, "PENDING")
      : transition;
    if (!finalStatus.ok) throw new Error("Mailbox retry is not a valid status transition.");

    await transaction
      .update(mailboxItems)
      .set({
        status: finalStatus.status,
        workState: shouldRetry ? "RETRYABLE" : "COMPLETED",
        availableAt: shouldRetry ? now : undefined,
        claimToken: null,
        claimedAt: null,
        leaseExpiresAt: null,
        completedAt: shouldRetry ? null : now,
        lastError: input.succeeded ? null : "Mock provider attempt failed.",
        updatedAt: now,
      })
      .where(eq(mailboxItems.id, input.mailboxId));

    await transaction.insert(auditEvents).values({
      orderId: work.orderId,
      mailboxItemId: input.mailboxId,
      entityType: "MAILBOX",
      fromStatus: work.status,
      toStatus: resultingStatus,
      actorType: "WORKER",
    });

    if (shouldRetry) {
      await transaction.insert(auditEvents).values({
        orderId: work.orderId,
        mailboxItemId: input.mailboxId,
        entityType: "MAILBOX",
        fromStatus: resultingStatus,
        toStatus: "PENDING",
        actorType: "WORKER",
      });
    }

    const mailboxRows = await transaction
      .select({ status: mailboxItems.status, workState: mailboxItems.workState })
      .from(mailboxItems)
      .where(eq(mailboxItems.orderId, work.orderId));

    const allComplete = mailboxRows.every((mailbox) => mailbox.workState === "COMPLETED");
    const nextOrderStatus = allComplete
      ? summarizeOrderProgress(mailboxRows.map((mailbox) => mailbox.status)).status
      : "PROVISIONING";

    if (nextOrderStatus !== order.status) {
      const orderTransition = transitionOrderStatus(order.status, nextOrderStatus);
      if (!orderTransition.ok) throw new Error("Order result is not a valid status transition.");
      await transaction
        .update(orders)
        .set({ status: orderTransition.status, updatedAt: now })
        .where(eq(orders.id, work.orderId));
      await transaction.insert(auditEvents).values({
        orderId: work.orderId,
        entityType: "ORDER",
        fromStatus: order.status,
        toStatus: orderTransition.status,
        actorType: "WORKER",
      });
    }

    return true;
  });
}
