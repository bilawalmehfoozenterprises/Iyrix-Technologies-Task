"use server";

import { randomUUID } from "node:crypto";

import { createCustomerOrder } from "@/features/orders/services/create-order";
import { createOrderSchema } from "@/features/orders/schemas/create-order";

export type CreateOrderActionResult =
  | { ok: true; order: { id: string; reference: string }; replayed: boolean }
  | {
      ok: false;
      code: "VALIDATION_ERROR";
      fieldErrors: Partial<Record<"domain" | "provider" | "mailboxCount" | "idempotencyKey", string>>;
    }
  | { ok: false; code: "UNAUTHENTICATED" | "FORBIDDEN" | "IDEMPOTENCY_CONFLICT" | "INTERNAL_ERROR"; message: string };

/** Validates the browser submission and returns only safe feedback the order form can display. */
export async function createOrderAction(input: unknown): Promise<CreateOrderActionResult> {
  const parsed = createOrderSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Extract<CreateOrderActionResult, { code: "VALIDATION_ERROR" }>['fieldErrors'] = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0];
      if ((field === "domain" || field === "provider" || field === "mailboxCount" || field === "idempotencyKey") && !fieldErrors[field]) {
        fieldErrors[field] = issue.message;
      }
    }
    return { ok: false, code: "VALIDATION_ERROR", fieldErrors };
  }

  try {
    const outcome = await createCustomerOrder(parsed.data);
    if (!outcome.ok) {
      if (outcome.code === "IDEMPOTENCY_CONFLICT") {
        return { ok: false, code: "IDEMPOTENCY_CONFLICT", message: "This submission key was already used. Start a new order submission." };
      }
      return {
        ok: false,
        code: outcome.code,
        message: outcome.code === "UNAUTHENTICATED" ? "Sign in to create an order." : "Customers can create orders only for their own account.",
      };
    }
    return outcome;
  } catch (error) {
    const requestId = randomUUID();
    console.error("Order creation failed", { requestId, errorName: error instanceof Error ? error.name : "UnknownError" });
    return { ok: false, code: "INTERNAL_ERROR", message: "We could not create your order. Please try again." };
  }
}
