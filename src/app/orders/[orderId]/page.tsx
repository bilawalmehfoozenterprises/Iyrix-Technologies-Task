import { notFound } from "next/navigation";
import { z } from "zod";

import { OrderDetailView } from "@/features/orders/components/order-detail";
import { getOrderDetailPageData } from "@/features/orders/queries/get-order-detail";

type OrderDetailPageProps = {
  params: Promise<{ orderId: string }>;
  searchParams: Promise<{ returnTo?: string }>;
};

const orderIdSchema = z.uuid();

/** Restricts back navigation to the caller's own list route while preserving its filters. */
function getSafeReturnPath(returnTo: string | undefined, role: "CUSTOMER" | "ADMIN"): string {
  const defaultPath = role === "ADMIN" ? "/admin/orders" : "/customer/orders";
  if (!returnTo || !returnTo.startsWith("/")) return defaultPath;

  try {
    const parsed = new URL(returnTo, "http://local.invalid");
    const allowedPath = role === "ADMIN" ? "/admin/orders" : "/customer/orders";
    return parsed.origin === "http://local.invalid" && parsed.pathname === allowedPath
      ? `${parsed.pathname}${parsed.search}`
      : defaultPath;
  } catch {
    return defaultPath;
  }
}

export default async function OrderDetailPage({ params, searchParams }: OrderDetailPageProps) {
  const [{ orderId }, { returnTo }] = await Promise.all([params, searchParams]);
  const parsedOrderId = orderIdSchema.safeParse(orderId);
  if (!parsedOrderId.success) notFound();

  const pageData = await getOrderDetailPageData(parsedOrderId.data);

  if (!pageData) notFound();

  return (
    <OrderDetailView
      {...pageData}
      returnTo={getSafeReturnPath(returnTo, pageData.caller.role)}
    />
  );
}
