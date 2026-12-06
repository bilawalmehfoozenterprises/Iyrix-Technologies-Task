import Link from "next/link";

import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { AuthToast } from "@/features/auth/components/auth-toast";
import { signOut } from "@/features/auth/actions/auth-actions";
import {
  ADMIN_ORDERS_PER_PAGE,
  getAdminOrderList,
  type AdminOrderSearchParams,
} from "@/features/orders/queries/admin-order-list";

type AdminOrdersPageProps = {
  searchParams: Promise<AdminOrderSearchParams & { signedIn?: string }>;
};

const statusOptions = ["PENDING", "PROVISIONING", "ACTIVE", "FAILED"] as const;
const providerOptions = ["GOOGLE", "MICROSOFT"] as const;

function pageHref(page: number, status?: string, provider?: string): string {
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (provider) params.set("provider", provider);
  params.set("page", String(page));
  return `/admin/orders?${params.toString()}`;
}

export default async function AdminOrdersPage({ searchParams }: AdminOrdersPageProps) {
  const params = await searchParams;
  const { caller, items, filters, page, pageCount, total } = await getAdminOrderList(params);
  const firstItem = total === 0 ? 0 : (page - 1) * ADMIN_ORDERS_PER_PAGE + 1;
  const lastItem = Math.min(page * ADMIN_ORDERS_PER_PAGE, total);

  return (
    <main className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">All orders</h1>
          <p className="mt-1 text-sm text-muted-foreground">Signed in as {caller.email}</p>
        </div>
        <form action={signOut}>
          <Button type="submit" variant="outline">
            Sign out
          </Button>
        </form>
      </header>

      <Card>
        <CardContent className="space-y-5 py-5">
          <details className="group md:block">
            <summary className="mb-4 inline-flex cursor-pointer list-none items-center rounded-lg border px-3 py-2 text-sm font-medium md:hidden">
              Filters
            </summary>
            <form
              action="/admin/orders"
              method="get"
              className="hidden flex-col gap-4 group-open:flex md:flex md:flex-row md:items-end"
            >
              <label className="grid gap-2 text-sm font-medium" htmlFor="status-filter">
                Status
                <select
                  id="status-filter"
                  name="status"
                  defaultValue={filters.status ?? ""}
                  className="h-9 min-w-44 rounded-lg border border-input bg-background px-3 text-sm font-normal"
                >
                  <option value="">All statuses</option>
                  {statusOptions.map((status) => (
                    <option key={status} value={status}>
                      {status.toLowerCase().replace("_", " ")}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid gap-2 text-sm font-medium" htmlFor="provider-filter">
                Provider
                <select
                  id="provider-filter"
                  name="provider"
                  defaultValue={filters.provider ?? ""}
                  className="h-9 min-w-44 rounded-lg border border-input bg-background px-3 text-sm font-normal"
                >
                  <option value="">All providers</option>
                  {providerOptions.map((provider) => (
                    <option key={provider} value={provider}>
                      {provider === "GOOGLE" ? "Google" : "Microsoft"}
                    </option>
                  ))}
                </select>
              </label>
              <Button type="submit">Apply filters</Button>
              <Link
                href="/admin/orders"
                className="inline-flex h-8 items-center text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              >
                Clear filters
              </Link>
            </form>
          </details>

          {items.length === 0 ? (
            <div className="rounded-lg border border-dashed px-5 py-12 text-center">
              <p className="font-medium">No orders match these filters</p>
              <Link
                href="/admin/orders"
                className="mt-2 inline-flex text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
              >
                Clear filters
              </Link>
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
                        <td className="whitespace-nowrap px-4 py-4 font-medium">{order.reference}</td>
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
                    <Link
                      className={buttonVariants({ variant: "outline", size: "sm" })}
                      href={pageHref(page - 1, filters.status, filters.provider)}
                    >
                      Previous
                    </Link>
                  ) : (
                    <Button variant="outline" size="sm" disabled>
                      Previous
                    </Button>
                  )}
                  <span className="px-2 text-sm text-muted-foreground">
                    Page {page} of {pageCount}
                  </span>
                  {page < pageCount ? (
                    <Link
                      className={buttonVariants({ variant: "outline", size: "sm" })}
                      href={pageHref(page + 1, filters.status, filters.provider)}
                    >
                      Next
                    </Link>
                  ) : (
                    <Button variant="outline" size="sm" disabled>
                      Next
                    </Button>
                  )}
                </div>
              </nav>
            </>
          )}
        </CardContent>
      </Card>
      <AuthToast notice={params.signedIn === "1" ? "sign-in-success" : null} />
    </main>
  );
}
