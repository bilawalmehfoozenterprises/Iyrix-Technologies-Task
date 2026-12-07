"use client";

import { LoaderCircle } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { OrderProgress } from "@/features/orders/domain/order-progress";
import { useOrderProgress } from "@/features/orders/hooks/use-order-progress";

type OrderLiveProgressProps = {
  orderId: string;
  initialProgress: OrderProgress;
};

function formatStatus(status: string): string {
  return status.toLowerCase().replaceAll("_", " ");
}

export function OrderLiveProgress({ orderId, initialProgress }: OrderLiveProgressProps) {
  const { progress, reconnecting } = useOrderProgress(orderId, initialProgress);

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle>Mailbox progress</CardTitle>
            <CardDescription>Each mailbox is tracked separately as provisioning runs.</CardDescription>
          </div>
          <span className="rounded-full bg-secondary px-3 py-1 text-sm font-medium capitalize text-secondary-foreground">
            {formatStatus(progress.status)}
          </span>
        </div>
        <p className="text-sm font-medium">{progress.readyCount} of {progress.mailboxCount} mailboxes ready</p>
        {reconnecting ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status" aria-live="polite">
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Reconnecting…
          </p>
        ) : null}
      </CardHeader>
      <CardContent>
        <ol className="divide-y">
          {progress.mailboxes.map((mailbox) => (
            <li key={mailbox.ordinal} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
              <span className="font-medium">Mailbox {mailbox.ordinal}</span>
              <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium capitalize text-muted-foreground">
                {formatStatus(mailbox.status)}
              </span>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}
