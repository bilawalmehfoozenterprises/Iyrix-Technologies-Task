"use client";

import { useState } from "react";
import { LoaderCircle, RotateCcw } from "lucide-react";

import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useRetryOrder } from "@/features/orders/hooks/use-retry-order";

type RetryOrderDialogProps = {
  orderId: string;
  failedMailboxCount: number;
};

export function RetryOrderDialog({ orderId, failedMailboxCount }: RetryOrderDialogProps) {
  const [open, setOpen] = useState(false);
  const { isPending, retry } = useRetryOrder(orderId);

  async function confirmRetry() {
    if (await retry()) setOpen(false);
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger render={<Button variant="outline" disabled={isPending} />}>
        <RotateCcw aria-hidden="true" />
        Retry {failedMailboxCount} failed {failedMailboxCount === 1 ? "mailbox" : "mailboxes"}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogTitle>Retry failed mailboxes?</AlertDialogTitle>
        <AlertDialogDescription>
          This will retry {failedMailboxCount} failed {failedMailboxCount === 1 ? "mailbox" : "mailboxes"}. Active mailboxes will stay available and will not be processed again.
        </AlertDialogDescription>
        <div className="mt-6 flex justify-end gap-2">
          <AlertDialogClose render={<Button variant="outline" disabled={isPending} />}>
            Cancel
          </AlertDialogClose>
          <Button type="button" variant="default" disabled={isPending} onClick={confirmRetry}>
            {isPending ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <RotateCcw aria-hidden="true" />}
            {isPending ? "Starting retry…" : "Confirm retry"}
          </Button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
