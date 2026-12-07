"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { scheduleOrderListRefresh } from "@/features/orders/hooks/order-list-polling";

export function useOrderListPolling(hasProcessingOrders: boolean): void {
  const router = useRouter();

  useEffect(
    () => scheduleOrderListRefresh(hasProcessingOrders, () => router.refresh()),
    [hasProcessingOrders, router],
  );
}
