import { Button } from "@/components/ui/button";
import { AuthToast } from "@/features/auth/components/auth-toast";
import { signOut } from "@/features/auth/actions/auth-actions";
import { AdminOrderList } from "@/features/orders/components/admin-order-list";
import { getAdminOrderList, type AdminOrderSearchParams } from "@/features/orders/queries/admin-order-list";

type AdminOrdersPageProps = {
  searchParams: Promise<AdminOrderSearchParams & { signedIn?: string }>;
};

export default async function AdminOrdersPage({ searchParams }: AdminOrdersPageProps) {
  const params = await searchParams;
  const { caller, items, filters, page, pageCount, total } = await getAdminOrderList(params);

  return (
    <main className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">All orders</h1>
          <p className="mt-1 text-sm text-muted-foreground">Signed in as {caller.email}</p>
        </div>
        <form action={signOut}>
          <Button type="submit" variant="outline">Sign out</Button>
        </form>
      </header>
      <AdminOrderList items={items} filters={filters} page={page} pageCount={pageCount} total={total} />
      <AuthToast notice={params.signedIn === "1" ? "sign-in-success" : null} />
    </main>
  );
}
