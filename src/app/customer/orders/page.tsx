import Link from "next/link";

import { Button } from "@/components/ui/button";
import { AuthToast } from "@/features/auth/components/auth-toast";
import { signOut } from "@/features/auth/actions/auth-actions";
import { CustomerOrderList } from "@/features/orders/components/customer-order-list";
import { getCustomerOrderList } from "@/features/orders/queries/customer-order-list";
import { requireRole } from "@/server/auth/session";

type CustomerOrdersPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function CustomerOrdersPage({ searchParams }: CustomerOrdersPageProps) {
  const caller = await requireRole("CUSTOMER");
  const [params, orders] = await Promise.all([
    searchParams,
    getCustomerOrderList(caller.id),
  ]);
  const signedIn = params.signedIn;
  const listQuery = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (key === "signedIn" || value === undefined) continue;
    for (const item of Array.isArray(value) ? value : [value]) {
      listQuery.append(key, item);
    }
  }
  const returnTo = listQuery.size > 0
    ? `/customer/orders?${listQuery.toString()}`
    : "/customer/orders";

  return (
    <main className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <header className="flex flex-wrap items-center justify-between gap-5 border-b pb-5">
        <div className="flex items-center gap-8">
          <Link href="/customer/orders" className="text-lg font-semibold tracking-tight">
            Mailbox Manager
          </Link>
          <nav aria-label="Main navigation">
            <Link href="/customer/orders" aria-current="page" className="text-sm font-medium">
              Orders
            </Link>
          </nav>
        </div>
        <div className="flex items-center gap-4">
          <span className="hidden text-sm text-muted-foreground sm:inline">{caller.email}</span>
          <form action={signOut}>
            <Button type="submit" variant="outline">
              Sign out
            </Button>
          </form>
        </div>
      </header>

      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-muted-foreground">Customer workspace</p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight">Your orders</h1>
            <p className="mt-2 text-sm text-muted-foreground">Track mailbox setup and readiness.</p>
          </div>
          <Link
            href="/customer/orders/new"
            className="inline-flex h-9 items-center justify-center rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/80 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            New order
          </Link>
        </div>
        <CustomerOrderList orders={orders} returnTo={returnTo} />
      </section>
      <AuthToast notice={signedIn === "1" ? "sign-in-success" : null} />
    </main>
  );
}
