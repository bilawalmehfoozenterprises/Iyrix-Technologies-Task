import { NewOrderSheet } from "@/features/orders/components/new-order-sheet";
import { requireRole } from "@/server/auth/session";

export default async function NewOrderPage() {
  await requireRole("CUSTOMER");

  return <NewOrderSheet />;
}
