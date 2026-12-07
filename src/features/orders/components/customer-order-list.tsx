import Link from "next/link";
import { Mail } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import type { OrderListItem } from "@/dal/orders";
import { OrderListPollingIndicator } from "@/features/orders/components/order-list-polling-indicator";

type CustomerOrderListProps = {
  orders: OrderListItem[];
  returnTo: string;
};

const statusStyles: Record<OrderListItem["status"], string> = {
  PENDING: "bg-amber-100 text-amber-800",
  PROVISIONING: "bg-blue-100 text-blue-800",
  ACTIVE: "bg-emerald-100 text-emerald-800",
  FAILED: "bg-red-100 text-red-800",
};

function getReadyCount(order: OrderListItem): number {
  return order.mailboxStatusCounts.ACTIVE ?? 0;
}

function getOrderHref(orderId: string, returnTo: string): string {
  const params = new URLSearchParams({ returnTo });
  return `/orders/${encodeURIComponent(orderId)}?${params.toString()}`;
}

function OrderStatus({ status }: { status: OrderListItem["status"] }) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${statusStyles[status]}`}>
      {status.toLowerCase().replace("_", " ")}
    </span>
  );
}

function OrderDate({ date }: { date: Date }) {
  return (
    <time dateTime={date.toISOString()}>
      {new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(date)}
    </time>
  );
}

export function CustomerOrderList({ orders, returnTo }: CustomerOrderListProps) {
  if (orders.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
          <div className="grid size-12 place-items-center rounded-full bg-muted" aria-hidden="true">
            <Mail className="size-5 text-muted-foreground" />
          </div>
          <div>
            <h2 className="font-medium">No orders yet</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Create an order to start warming your mailboxes.
            </p>
          </div>
          <Link
            href="/customer/orders/new"
            className="inline-flex h-9 items-center justify-center rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/80 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            New order
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <OrderListPollingIndicator
        hasProcessingOrders={orders.some((order) => order.status === "PENDING" || order.status === "PROVISIONING")}
      />
      <div className="hidden overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10 md:block">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-5 py-3 font-medium">Order</th>
              <th className="px-5 py-3 font-medium">Provider</th>
              <th className="px-5 py-3 font-medium">Mailboxes</th>
              <th className="px-5 py-3 font-medium">Status</th>
              <th className="px-5 py-3 font-medium">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {orders.map((order) => (
              <tr key={order.id} className="transition-colors hover:bg-muted/30">
                <td className="px-5 py-4">
                  <Link
                    href={getOrderHref(order.id, returnTo)}
                    className="font-medium text-foreground underline-offset-4 hover:underline"
                  >
                    {order.reference}
                  </Link>
                  <p className="mt-1 text-muted-foreground">{order.domain}</p>
                </td>
                <td className="px-5 py-4 capitalize">{order.provider.toLowerCase()}</td>
                <td className="px-5 py-4">
                  <span>{getReadyCount(order)} ready</span>
                  <span className="text-muted-foreground"> / {order.mailboxCount} requested</span>
                </td>
                <td className="px-5 py-4"><OrderStatus status={order.status} /></td>
                <td className="px-5 py-4 text-muted-foreground"><OrderDate date={order.createdAt} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="space-y-3 md:hidden">
        {orders.map((order) => (
          <li key={order.id}>
            <Card>
              <CardContent className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <Link
                      href={getOrderHref(order.id, returnTo)}
                      className="font-medium underline-offset-4 hover:underline"
                    >
                      {order.reference}
                    </Link>
                    <p className="mt-1 break-all text-sm text-muted-foreground">{order.domain}</p>
                  </div>
                  <OrderStatus status={order.status} />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-sm">
                  <span className="capitalize">{order.provider.toLowerCase()}</span>
                  <span>{getReadyCount(order)} / {order.mailboxCount} ready</span>
                  <span className="text-muted-foreground"><OrderDate date={order.createdAt} /></span>
                </div>
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>
    </>
  );
}
