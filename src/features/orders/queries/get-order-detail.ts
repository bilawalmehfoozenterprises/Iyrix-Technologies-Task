import "server-only";

import { getOrderDetail, type OrderDetail } from "@/dal/orders";
import { requireCaller } from "@/server/auth/session";

export type OrderDetailPageData = {
  order: OrderDetail;
  caller: { role: "CUSTOMER" | "ADMIN" };
};

/**
 * Loads order progress only after resolving the caller from the server session.
 * Customer IDs come from that session, so changing the URL cannot reveal another
 * customer's order; admins receive the wider scope only after their role is verified.
 */
export async function getOrderDetailPageData(orderId: string): Promise<OrderDetailPageData | null> {
  const caller = await requireCaller();
  const scope = caller.role === "ADMIN"
    ? { kind: "admin" as const }
    : { kind: "customer" as const, customerId: caller.id };
  const order = await getOrderDetail({ scope, orderId });

  if (!order) return null;

  return { order, caller: { role: caller.role } };
}
