import "server-only";

import { createHash, randomBytes } from "node:crypto";

import { createOrder as persistOrder } from "@/dal/orders";
import type { CreateOrderInput } from "@/features/orders/schemas/create-order";
import { getCurrentCaller } from "@/server/auth/session";

export type CreateOrderOutcome =
  | { ok: true; order: { id: string; reference: string }; replayed: boolean }
  | { ok: false; code: "UNAUTHENTICATED" | "FORBIDDEN" | "IDEMPOTENCY_CONFLICT" };

/**
 * Creates an order only for the signed-in customer and binds the retry key to its request.
 * Reusing a key after an ambiguous network failure returns the first order; changing the
 * domain, provider, or count with that key is rejected by the DAL's stored request hash.
 */
export async function createCustomerOrder(input: CreateOrderInput): Promise<CreateOrderOutcome> {
  const caller = await getCurrentCaller();
  if (!caller) return { ok: false, code: "UNAUTHENTICATED" };
  if (caller.role !== "CUSTOMER") return { ok: false, code: "FORBIDDEN" };

  const provider: "GOOGLE" | "MICROSOFT" = input.provider === "google" ? "GOOGLE" : "MICROSOFT";
  const request = {
    domain: input.domain,
    provider,
    mailboxCount: input.mailboxCount,
  };
  const requestHash = createHash("sha256").update(JSON.stringify(request)).digest("hex");
  const reference = createOrderReference();
  const result = await persistOrder({
    customerId: caller.id,
    reference,
    ...request,
    idempotencyKey: input.idempotencyKey,
    requestHash,
  });

  if (result.kind === "idempotency-conflict") {
    return { ok: false, code: "IDEMPOTENCY_CONFLICT" };
  }

  return {
    ok: true,
    order: { id: result.orderId, reference: result.reference },
    replayed: result.kind === "replayed",
  };
}

function createOrderReference(): string {
  return `MO-${Date.now().toString(36).toUpperCase()}-${randomBytes(5).toString("hex").toUpperCase()}`;
}
