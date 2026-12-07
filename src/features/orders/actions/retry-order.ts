"use server";

import { randomUUID } from "node:crypto";

import { retryFailedOrder } from "@/features/orders/services/retry-failed-mailboxes";
import { retryOrderSchema } from "@/features/orders/schemas/retry-order";
import { getCurrentCaller } from "@/server/auth/session";

export type RetryOrderActionResult =
  | { ok: true; orderId: string; mailboxCount: number }
  | { ok: false; code: "VALIDATION_ERROR"; message: string }
  | { ok: false; code: "UNAUTHENTICATED" | "FORBIDDEN" | "NOT_FOUND" | "INVALID_TRANSITION" | "INTERNAL_ERROR"; message: string };

/** Validates the requested order and establishes the admin session at the action boundary. */
export async function retryOrderAction(input: unknown): Promise<RetryOrderActionResult> {
  const parsed = retryOrderSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, code: "VALIDATION_ERROR", message: "Choose a valid order to retry." };
  }

  try {
    const caller = await getCurrentCaller();
    if (!caller) return { ok: false, code: "UNAUTHENTICATED", message: "Sign in to retry an order." };
    if (caller.role !== "ADMIN") return { ok: false, code: "FORBIDDEN", message: "Only admins can retry failed orders." };

    const result = await retryFailedOrder(parsed.data.orderId);
    if (!result.ok) {
      const messages = {
        UNAUTHENTICATED: "Sign in to retry an order.",
        FORBIDDEN: "Only admins can retry failed orders.",
        NOT_FOUND: "Order not found.",
        INVALID_TRANSITION: "This order has no failed mailboxes available to retry.",
      } as const;
      return { ok: false, code: result.code, message: messages[result.code] };
    }

    return result;
  } catch (error) {
    const requestId = randomUUID();
    console.error("Order retry failed", { requestId, orderId: parsed.data.orderId, errorName: error instanceof Error ? error.name : "UnknownError" });
    return { ok: false, code: "INTERNAL_ERROR", message: "We could not retry this order. Please try again." };
  }
}
