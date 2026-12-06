import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { signIn } from "@/features/auth/actions/auth-actions";

export function SignInForm({ hasError }: { hasError: boolean }) {
  return (
    <form action={signIn} className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input autoComplete="username" id="email" name="email" required type="email" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="password">Password</Label>
        <Input
          autoComplete="current-password"
          id="password"
          name="password"
          required
          type="password"
        />
      </div>
      {hasError ? (
        <Alert aria-live="polite" variant="destructive">
          <AlertTitle>Sign-in failed</AlertTitle>
          <AlertDescription>Email or password is incorrect.</AlertDescription>
        </Alert>
      ) : null}
      <Button className="w-full" type="submit">
        Sign in
      </Button>
    </form>
  );
}
