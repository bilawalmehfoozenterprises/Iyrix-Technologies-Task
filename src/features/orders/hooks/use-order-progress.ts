"use client";

import { useEffect, useState } from "react";
import { z } from "zod";

import {
  orderProgressSchema,
  shouldPollOrderProgress,
  type OrderProgress,
} from "@/features/orders/domain/order-progress";

const POLL_INTERVAL_MS = 3_000;
const progressEnvelopeSchema = z.object({ data: orderProgressSchema });

/** Keeps the last known mailbox status visible while a temporary poll request reconnects. */
export function useOrderProgress(orderId: string, initialProgress: OrderProgress) {
  const [progress, setProgress] = useState(initialProgress);
  const [reconnecting, setReconnecting] = useState(false);

  useEffect(() => {
    if (!shouldPollOrderProgress(progress.status)) return;

    let inFlight = false;
    const controller = new AbortController();
    const timer = window.setInterval(async () => {
      if (inFlight) return;
      inFlight = true;
      try {
        const response = await fetch(`/api/orders/${orderId}/status`, {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Progress request failed");

        const body: unknown = await response.json();
        const parsed = progressEnvelopeSchema.safeParse(body);
        if (!parsed.success) throw new Error("Progress response was invalid");
        setProgress(parsed.data.data);
        setReconnecting(false);
      } catch {
        if (!controller.signal.aborted) setReconnecting(true);
      } finally {
        inFlight = false;
      }
    }, POLL_INTERVAL_MS);

    return () => {
      window.clearInterval(timer);
      controller.abort();
    };
  }, [orderId, progress.status]);

  return { progress, reconnecting };
}
