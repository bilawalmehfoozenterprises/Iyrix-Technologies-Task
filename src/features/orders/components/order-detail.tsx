import Link from "next/link";
import { ArrowLeft, Building2, Clock3, Users } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { OrderLiveProgress } from "@/features/orders/components/order-live-progress";
import { RetryOrderDialog } from "@/features/orders/components/retry-order-dialog";
import type { OrderDetailPageData } from "@/features/orders/queries/get-order-detail";

type OrderDetailViewProps = OrderDetailPageData & {
  returnTo: string;
};

function formatStatus(status: string): string {
  return status.toLowerCase().replaceAll("_", " ");
}

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function OrderDetailView({ order, caller, returnTo }: OrderDetailViewProps) {
  const failedMailboxCount = order.mailboxStatusCounts.FAILED ?? 0;

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:py-10">
      <Link
        href={returnTo}
        className="inline-flex min-h-10 items-center gap-2 text-sm font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Back to {caller.role === "ADMIN" ? "all orders" : "your orders"}
      </Link>

      <header className="flex flex-col gap-3 border-b pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">Order {order.reference}</p>
          <h1 className="mt-1 break-all text-2xl font-semibold tracking-tight sm:text-3xl">
            {order.domain}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <p className="w-fit rounded-full bg-secondary px-3 py-1 text-sm font-medium capitalize text-secondary-foreground">
            {formatStatus(order.status)}
          </p>
          {caller.role === "ADMIN" && order.status === "FAILED" && failedMailboxCount > 0 ? (
            <RetryOrderDialog orderId={order.id} failedMailboxCount={failedMailboxCount} />
          ) : null}
        </div>
      </header>

      <section
        aria-label="Order summary"
        className={`grid gap-4 sm:grid-cols-2 ${caller.role === "ADMIN" ? "lg:grid-cols-3" : "lg:grid-cols-2"}`}
      >
        {caller.role === "ADMIN" ? (
          <Card>
            <CardHeader>
              <CardDescription className="flex items-center gap-2">
                <Users aria-hidden="true" className="size-4" />
                Customer
              </CardDescription>
              <CardTitle className="break-all text-sm">{order.customerEmail ?? "Unknown customer"}</CardTitle>
            </CardHeader>
          </Card>
        ) : null}
        <Card>
          <CardHeader>
            <CardDescription className="flex items-center gap-2">
              <Building2 aria-hidden="true" className="size-4" />
              Provider
            </CardDescription>
            <CardTitle className="capitalize">{formatStatus(order.provider)}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription className="flex items-center gap-2">
              <Clock3 aria-hidden="true" className="size-4" />
              Created
            </CardDescription>
            <CardTitle className="text-sm">{formatDate(order.createdAt)}</CardTitle>
          </CardHeader>
        </Card>
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <OrderLiveProgress
          key={order.id}
          orderId={order.id}
          initialProgress={{
            status: order.status,
            mailboxCount: order.mailboxCount,
            readyCount: order.mailboxStatusCounts.ACTIVE ?? 0,
            mailboxes: order.mailboxes.map(({ ordinal, status }) => ({ ordinal, status })),
          }}
        />

        <Card className="self-start lg:sticky lg:top-6">
          <CardHeader>
            <CardTitle>Status history</CardTitle>
            <CardDescription>Recorded order and mailbox status changes.</CardDescription>
          </CardHeader>
          <CardContent>
            {order.auditEvents.length === 0 ? (
              <p className="text-sm text-muted-foreground">No status changes recorded yet.</p>
            ) : (
              <ol className="space-y-4">
                {order.auditEvents.map((event) => (
                  <li key={event.id} className="border-l-2 border-border pl-4">
                    <p className="text-sm font-medium">
                      {event.entityType === "MAILBOX" && event.mailboxOrdinal !== null ? `Mailbox ${event.mailboxOrdinal}: ` : "Order: "}
                      {event.fromStatus ? `${formatStatus(event.fromStatus)} → ` : "Created → "}
                      {formatStatus(event.toStatus)}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {formatDate(event.createdAt)}
                      {caller.role === "ADMIN" && event.actorType === "ADMIN" && event.actorEmail ? ` · ${event.actorEmail}` : ""}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
