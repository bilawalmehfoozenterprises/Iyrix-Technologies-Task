import "server-only";

import { getOrderProgress } from "@/dal/order-progress";
import type { OrderProgress } from "@/features/orders/domain/order-progress";
import { getCurrentCaller } from "@/server/auth/session";

export type OrderProgressResult =
  | { kind: "unauthenticated" }
  | { kind: "not-found" }
  | { kind: "found"; progress: OrderProgress };

/** Resolves every poll against the live session before reading customer-scoped progress. */
export async function getOrderProgressForCaller(orderId: string): Promise<OrderProgressResult> {
  const caller = await getCurrentCaller();
  if (!caller) return { kind: "unauthenticated" };

  const scope = caller.role === "ADMIN"
    ? { kind: "admin" as const }
    : { kind: "customer" as const, customerId: caller.id };
  const progress = await getOrderProgress(scope, orderId);
  return progress ? { kind: "found", progress } : { kind: "not-found" };
}
