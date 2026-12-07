"use client";

import { LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useCreateOrderForm } from "@/features/orders/hooks/use-create-order-form";

export function NewOrderSheet() {
  const router = useRouter();
  const {
    values,
    fieldErrors,
    formMessage,
    isPending,
    updateValue,
    handleSubmit,
  } = useCreateOrderForm();

  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) router.push("/customer/orders");
      }}
    >
      <SheetContent
        side="bottom"
        className="max-h-[94dvh] w-full gap-0 overflow-hidden rounded-t-2xl bg-background p-0 sm:max-w-none md:data-[side=bottom]:inset-x-auto md:data-[side=bottom]:inset-y-0 md:data-[side=bottom]:right-0 md:data-[side=bottom]:bottom-auto md:data-[side=bottom]:left-auto md:data-[side=bottom]:top-0 md:data-[side=bottom]:h-full md:max-h-none md:w-[min(100%,38rem)] md:rounded-none md:border-l md:border-t-0"
      >
        <SheetHeader className="border-b px-5 py-5 pr-14 sm:px-7">
          <p className="text-sm font-medium text-muted-foreground">Mailbox order</p>
          <SheetTitle className="text-xl font-semibold tracking-tight">
            Create a new order
          </SheetTitle>
          <SheetDescription>
            Tell us where and how many mailboxes to prepare.
          </SheetDescription>
        </SheetHeader>
          <div className="overflow-y-auto px-5 py-6 sm:px-7">
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="domain">Domain</Label>
                <Input
                  id="domain"
                  name="domain"
                  type="text"
                  autoComplete="url"
                  placeholder="example.com"
                  value={values.domain}
                  onChange={(event) => updateValue("domain", event.target.value)}
                  aria-invalid={Boolean(fieldErrors.domain)}
                  aria-describedby={fieldErrors.domain ? "domain-error" : "domain-help"}
                  disabled={isPending}
                />
                {fieldErrors.domain ? (
                  <p id="domain-error" role="alert" className="text-sm text-destructive">
                    {fieldErrors.domain}
                  </p>
                ) : (
                  <p id="domain-help" className="text-sm text-muted-foreground">
                    Enter a domain such as example.com.
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="provider">Provider</Label>
                <Select
                  name="provider"
                  value={values.provider}
                  onValueChange={(value) => updateValue("provider", value as typeof values.provider)}
                  disabled={isPending}
                  required
                >
                  <SelectTrigger
                    id="provider"
                    aria-invalid={Boolean(fieldErrors.provider)}
                    aria-describedby={fieldErrors.provider ? "provider-error" : undefined}
                    className="h-10 w-full"
                  >
                    <SelectValue placeholder="Select a provider" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="google">Google</SelectItem>
                    <SelectItem value="microsoft">Microsoft</SelectItem>
                  </SelectContent>
                </Select>
                {fieldErrors.provider && (
                  <p id="provider-error" role="alert" className="text-sm text-destructive">
                    {fieldErrors.provider}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="mailboxCount">Number of mailboxes</Label>
                <Input
                  id="mailboxCount"
                  name="mailboxCount"
                  type="text"
                  inputMode="numeric"
                  maxLength={2}
                  value={values.mailboxCount}
                  onChange={(event) => updateValue("mailboxCount", event.target.value)}
                  aria-invalid={Boolean(fieldErrors.mailboxCount)}
                  aria-describedby={fieldErrors.mailboxCount ? "mailbox-count-error" : "mailbox-count-help"}
                  disabled={isPending}
                  required
                />
                {fieldErrors.mailboxCount ? (
                  <p id="mailbox-count-error" role="alert" className="text-sm text-destructive">
                    {fieldErrors.mailboxCount}
                  </p>
                ) : (
                  <p id="mailbox-count-help" className="text-sm text-muted-foreground">
                    Choose between 1 and 50 mailboxes.
                  </p>
                )}
              </div>

              {formMessage && (
                <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
                  {formMessage}
                </p>
              )}

              <div className="flex flex-col-reverse gap-3 border-t pt-5 sm:flex-row sm:justify-end">
                <Link
                  className={buttonVariants({ variant: "outline", size: "lg" })}
                  href="/customer/orders"
                >
                  Cancel
                </Link>
                <Button type="submit" disabled={isPending} className="min-w-36">
                  {isPending && <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />}
                  {isPending ? "Creating order…" : "Create order"}
                </Button>
              </div>
            </form>
          </div>
      </SheetContent>
    </Sheet>
  );
}
