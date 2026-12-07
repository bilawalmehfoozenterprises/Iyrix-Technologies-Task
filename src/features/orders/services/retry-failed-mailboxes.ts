import "server-only";

import { retryFailedMailboxes as persistRetry } from "@/dal/admin-retries";
import { getCurrentCaller } from "@/server/auth/session";

export type RetryFailedMailboxesOutcome =
  | { ok: true; orderId: string; mailboxCount: number }
  | { ok: false; code: "UNAUTHENTICATED" | "FORBIDDEN" | "NOT_FOUND" | "INVALID_TRANSITION" };

/** Resolves the admin from the live session before retrying a failed order. */
export async function retryFailedOrder(orderId: string): Promise<RetryFailedMailboxesOutcome> {
  const caller = await getCurrentCaller();
  if (!caller) return { ok: false, code: "UNAUTHENTICATED" };
  if (caller.role !== "ADMIN") return { ok: false, code: "FORBIDDEN" };

  const result = await persistRetry({ orderId, adminUserId: caller.id });
  if (result.kind === "not-found") return { ok: false, code: "NOT_FOUND" };
  if (result.kind === "invalid-transition") return { ok: false, code: "INVALID_TRANSITION" };

  return { ok: true, orderId: result.orderId, mailboxCount: result.mailboxCount };
}
