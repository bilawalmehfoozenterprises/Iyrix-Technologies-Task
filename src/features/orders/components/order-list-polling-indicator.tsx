"use client";

import { RefreshCw } from "lucide-react";

import { useOrderListPolling } from "@/features/orders/hooks/use-order-list-polling";

export function OrderListPollingIndicator({ hasProcessingOrders }: { hasProcessingOrders: boolean }) {
  useOrderListPolling(hasProcessingOrders);

  if (!hasProcessingOrders) return null;

  return (
    <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
      <RefreshCw aria-hidden="true" className="size-4 animate-spin" />
      Updating orders every 10 seconds
    </p>
  );
}
