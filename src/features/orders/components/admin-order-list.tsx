import Link from "next/link";
import { Inbox } from "lucide-react";

import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { OrderListPollingIndicator } from "@/features/orders/components/order-list-polling-indicator";
import type { AdminOrderListItem } from "@/dal/orders";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type AdminOrderListProps = {
  items: AdminOrderListItem[];
  filters: {
    status: "PENDING" | "PROVISIONING" | "ACTIVE" | "FAILED" | undefined;
    provider: "GOOGLE" | "MICROSOFT" | undefined;
  };
  page: number;
  pageCount: number;
  total: number;
};

const statusOptions = ["PENDING", "PROVISIONING", "ACTIVE", "FAILED"] as const;
const providerOptions = ["GOOGLE", "MICROSOFT"] as const;

function pageHref(page: number, filters: AdminOrderListProps["filters"]): string {
  const params = new URLSearchParams();
  if (filters.status) params.set("status", filters.status);
  if (filters.provider) params.set("provider", filters.provider);
  params.set("page", String(page));
  return "/admin/orders?" + params.toString();
}

function orderHref(orderId: string, returnTo: string): string {
  const params = new URLSearchParams({ returnTo });
  return "/orders/" + encodeURIComponent(orderId) + "?" + params.toString();
}

export function AdminOrderList({ items, filters, page, pageCount, total }: AdminOrderListProps) {
  const firstItem = total === 0 ? 0 : (page - 1) * 20 + 1;
  const lastItem = Math.min(page * 20, total);
  const returnTo = pageHref(page, filters);
  const hasActiveFilters = Boolean(filters.status || filters.provider);
  const hasProcessingOrders = items.some(
    (order) => order.status === "PENDING" || order.status === "PROVISIONING",
  );

  return (
    <Card>
      <CardContent className="space-y-5 py-5">
        <section aria-labelledby="order-filters-title" className="space-y-3">
          <h2 id="order-filters-title" className="text-sm font-semibold">Filter orders</h2>
          <form
            key={`${filters.status ?? "all"}:${filters.provider ?? "all"}`}
            action="/admin/orders"
            method="get"
            className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end"
          >
            <div className="grid gap-2 text-sm font-medium">
              <label htmlFor="status-filter">Status</label>
              <Select name="status" defaultValue={filters.status}>
                <SelectTrigger id="status-filter" className="h-10 w-full min-w-44 sm:w-48">
                  <SelectValue placeholder="All statuses" />
                </SelectTrigger>
                <SelectContent>
                  {statusOptions.map((status) => (
                    <SelectItem key={status} value={status}>
                      {status.toLowerCase().replace("_", " ")}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2 text-sm font-medium">
              <label htmlFor="provider-filter">Provider</label>
              <Select name="provider" defaultValue={filters.provider}>
                <SelectTrigger id="provider-filter" className="h-10 w-full min-w-44 sm:w-48">
                  <SelectValue placeholder="All providers" />
                </SelectTrigger>
                <SelectContent>
                  {providerOptions.map((provider) => (
                    <SelectItem key={provider} value={provider}>
                      {provider === "GOOGLE" ? "Google" : "Microsoft"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button type="submit" className="h-10">Apply filters</Button>
            {hasActiveFilters && (
              <Link
                href="/admin/orders"
                className="inline-flex h-10 items-center text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              >
                Clear filters
              </Link>
            )}
          </form>
        </section>

        <OrderListPollingIndicator hasProcessingOrders={hasProcessingOrders} />

        {items.length === 0 ? (
          <div className="rounded-lg border border-dashed px-5 py-12 text-center">
            <Inbox aria-hidden="true" className="mx-auto mb-3 size-8 text-muted-foreground" />
            <p className="font-medium">
              {hasActiveFilters ? "No orders match these filters" : "No orders yet"}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {hasActiveFilters
                ? "Try changing the filters above."
                : "New customer orders will appear here."}
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full min-w-[900px] border-collapse text-left text-sm">
                <thead className="bg-muted/60 text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-medium">Customer</th>
                    <th className="px-4 py-3 font-medium">Reference</th>
                    <th className="px-4 py-3 font-medium">Domain</th>
                    <th className="px-4 py-3 font-medium">Provider</th>
                    <th className="px-4 py-3 font-medium">Ready / requested</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {items.map((order) => (
                    <tr key={order.id} className="align-top">
                      <td className="px-4 py-4">{order.customerEmail}</td>
                      <td className="whitespace-nowrap px-4 py-4 font-medium">
                        <Link
                          href={orderHref(order.id, returnTo)}
                          className="underline-offset-4 hover:underline"
                        >
                          {order.reference}
                        </Link>
                      </td>
                      <td className="px-4 py-4">{order.domain}</td>
                      <td className="px-4 py-4">{order.provider === "GOOGLE" ? "Google" : "Microsoft"}</td>
                      <td className="whitespace-nowrap px-4 py-4">
                        {order.readyCount} / {order.mailboxCount} ready
                      </td>
                      <td className="px-4 py-4">
                        <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium">
                          {order.status.toLowerCase().replace("_", " ")}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-muted-foreground">
                        <time dateTime={order.createdAt.toISOString()}>
                          {order.createdAt.toLocaleDateString()}
                        </time>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <nav aria-label="Order pages" className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">
                Showing {firstItem}–{lastItem} of {total}
              </p>
              <div className="flex items-center gap-2">
                {page > 1 ? (
                  <Link className={buttonVariants({ variant: "outline", size: "sm" })} href={pageHref(page - 1, filters)}>
                    Previous
                  </Link>
                ) : (
                  <Button variant="outline" size="sm" disabled>Previous</Button>
                )}
                <span className="px-2 text-sm text-muted-foreground">Page {page} of {pageCount}</span>
                {page < pageCount ? (
                  <Link className={buttonVariants({ variant: "outline", size: "sm" })} href={pageHref(page + 1, filters)}>
                    Next
                  </Link>
                ) : (
                  <Button variant="outline" size="sm" disabled>Next</Button>
                )}
              </div>
            </nav>
          </>
        )}
      </CardContent>
    </Card>
  );
}
