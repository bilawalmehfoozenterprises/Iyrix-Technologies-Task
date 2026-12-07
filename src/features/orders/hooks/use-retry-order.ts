"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { toast } from "@/components/ui/toast";
import { retryOrderAction } from "@/features/orders/actions/retry-order";

/** Runs one confirmed retry and refreshes the server-rendered order after it is queued. */
export function useRetryOrder(orderId: string) {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);

  async function retry(): Promise<boolean> {
    setIsPending(true);
    try {
      const result = await retryOrderAction({ orderId });
      if (!result.ok) {
        toast.add({
          id: crypto.randomUUID(),
          title: "Retry not started",
          description: result.message,
          type: "error",
        });
        return false;
      }

      toast.add({
        id: crypto.randomUUID(),
        title: "Retry queued",
        description: `${result.mailboxCount} failed mailbox${result.mailboxCount === 1 ? "" : "es"} will be retried.`,
        type: "success",
      });
      router.refresh();
      return true;
    } catch {
      toast.add({
        id: crypto.randomUUID(),
        title: "Retry not started",
        description: "We could not retry this order. Please try again.",
        type: "error",
      });
      return false;
    } finally {
      setIsPending(false);
    }
  }

  return { isPending, retry };
}
