import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { signOut } from "@/features/auth/actions/auth-actions";
import { requireRole } from "@/server/auth/session";

export default async function CustomerOrdersPage() {
  const caller = await requireRole("CUSTOMER");

  return (
    <main className="mx-auto max-w-5xl space-y-8 px-4 py-10">
      <header className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Your orders</h1>
          <p className="mt-1 text-sm text-muted-foreground">Signed in as {caller.email}</p>
        </div>
        <form action={signOut}>
          <Button type="submit" variant="outline">
            Sign out
          </Button>
        </form>
      </header>
      <Card>
        <CardContent className="py-8 text-sm text-muted-foreground">
          Your orders will appear here.
        </CardContent>
      </Card>
    </main>
  );
}
