"use client";

import { Dialog } from "@base-ui/react/dialog";
import { ArrowLeft, LoaderCircle, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) router.push("/customer/orders");
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-foreground/35 backdrop-blur-[2px] transition-opacity data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Popup className="fixed inset-x-0 bottom-0 z-50 flex max-h-[94dvh] w-full flex-col overflow-hidden rounded-t-2xl bg-background shadow-2xl outline-none transition-transform data-ending-style:translate-y-full data-starting-style:translate-y-full md:inset-y-0 md:left-auto md:right-0 md:h-full md:max-h-none md:w-[min(100%,38rem)] md:rounded-none md:border-l md:transition-[transform,opacity] md:data-ending-style:translate-x-full md:data-starting-style:translate-x-full">
          <header className="flex items-start justify-between gap-4 border-b px-5 py-5 sm:px-7">
            <div className="flex items-start gap-3">
              <Link
                href="/customer/orders"
                aria-label="Back to orders"
                className="mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <ArrowLeft aria-hidden="true" className="size-4" />
              </Link>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Mailbox order</p>
                <Dialog.Title className="mt-1 text-xl font-semibold tracking-tight">
                  Create a new order
                </Dialog.Title>
                <Dialog.Description className="mt-1 text-sm text-muted-foreground">
                  Tell us where and how many mailboxes to prepare.
                </Dialog.Description>
              </div>
            </div>
            <Dialog.Close
              aria-label="Close new order"
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <X aria-hidden="true" className="size-4" />
            </Dialog.Close>
          </header>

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
                <select
                  id="provider"
                  name="provider"
                  value={values.provider}
                  onChange={(event) => updateValue("provider", event.target.value as typeof values.provider)}
                  aria-invalid={Boolean(fieldErrors.provider)}
                  aria-describedby={fieldErrors.provider ? "provider-error" : undefined}
                  disabled={isPending}
                  className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 disabled:cursor-not-allowed disabled:opacity-50"
                  required
                >
                  <option value="" disabled>Select a provider</option>
                  <option value="google">Google</option>
                  <option value="microsoft">Microsoft</option>
                </select>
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
                <Dialog.Close
                  className="inline-flex h-9 items-center justify-center rounded-lg border border-border bg-background px-3 text-sm font-medium transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  Cancel
                </Dialog.Close>
                <Button type="submit" disabled={isPending} className="min-w-36">
                  {isPending && <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />}
                  {isPending ? "Creating order…" : "Create order"}
                </Button>
              </div>
            </form>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
