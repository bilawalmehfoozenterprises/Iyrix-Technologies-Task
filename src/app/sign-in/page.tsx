import { redirect } from "next/navigation";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AuthToast } from "@/features/auth/components/auth-toast";
import { SignInForm } from "@/features/auth/components/sign-in-form";
import { getCurrentCaller, orderListPath } from "@/server/auth/session";

type SignInPageProps = {
  searchParams: Promise<{ error?: string }>;
};

export default async function SignInPage({ searchParams }: SignInPageProps) {
  const caller = await getCurrentCaller();
  if (caller) redirect(orderListPath(caller.role));

  const { error } = await searchParams;
  return (
    <main className="flex min-h-svh items-center justify-center bg-muted/40 px-4 py-10">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-2xl">Sign in</CardTitle>
          <CardDescription>Use the credentials provided by your administrator.</CardDescription>
        </CardHeader>
        <CardContent>
          <SignInForm />
        </CardContent>
      </Card>
      <AuthToast
        notice={error === "credentials" || error === "invalid" ? "sign-in-error" : null}
      />
    </main>
  );
}
