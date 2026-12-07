import Link from "next/link";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { OrderLiveProgress } from "@/features/orders/components/order-live-progress";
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
  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:py-10">
      <Link
        href={returnTo}
        className="inline-flex min-h-10 items-center text-sm font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
      >
        ← Back to {caller.role === "ADMIN" ? "all orders" : "your orders"}
      </Link>

      <header className="flex flex-col gap-3 border-b pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">Order {order.reference}</p>
          <h1 className="mt-1 break-all text-2xl font-semibold tracking-tight sm:text-3xl">
            {order.domain}
          </h1>
        </div>
      </header>

      <section aria-label="Order summary" className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardDescription>Provider</CardDescription>
            <CardTitle className="capitalize">{formatStatus(order.provider)}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Created</CardDescription>
            <CardTitle className="text-sm">{formatDate(order.createdAt)}</CardTitle>
          </CardHeader>
        </Card>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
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

        <Card>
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
                      {event.fromStatus ? `${formatStatus(event.fromStatus)} → ` : "Created → "}
                      {formatStatus(event.toStatus)}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">{formatDate(event.createdAt)}</p>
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
