"use client";

import Link from "next/link";
import { SlidersHorizontal } from "lucide-react";

import { Button, buttonVariants } from "@/components/ui/button";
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
  SheetTrigger,
} from "@/components/ui/sheet";

type OrderFilters = {
  status: "PENDING" | "PROVISIONING" | "ACTIVE" | "FAILED" | undefined;
  provider: "GOOGLE" | "MICROSOFT" | undefined;
};

type AdminOrderFiltersProps = { filters: OrderFilters };

const statusOptions = ["PENDING", "PROVISIONING", "ACTIVE", "FAILED"] as const;
const providerOptions = ["GOOGLE", "MICROSOFT"] as const;

function FilterFields({ filters, idSuffix }: { filters: OrderFilters; idSuffix: string }) {
  const statusId = `status-filter-${idSuffix}`;
  const providerId = `provider-filter-${idSuffix}`;

  return (
    <>
      <div className="grid gap-2 text-sm font-medium">
        <Label htmlFor={statusId}>Status</Label>
        <Select name="status" defaultValue={filters.status}>
          <SelectTrigger id={statusId} className="h-10 w-full min-w-44 sm:w-48">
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
        <Label htmlFor={providerId}>Provider</Label>
        <Select name="provider" defaultValue={filters.provider}>
          <SelectTrigger id={providerId} className="h-10 w-full min-w-44 sm:w-48">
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
    </>
  );
}

export function AdminOrderFilters({ filters }: AdminOrderFiltersProps) {
  const hasActiveFilters = Boolean(filters.status || filters.provider);
  const activeFilterCount = Number(Boolean(filters.status)) + Number(Boolean(filters.provider));

  return (
    <section aria-labelledby="order-filters-title" className="space-y-3">
      <h2 id="order-filters-title" className="hidden text-sm font-semibold md:block">
        Filter orders
      </h2>

      <form
        key={`desktop:${filters.status ?? "all"}:${filters.provider ?? "all"}`}
        action="/admin/orders"
        method="get"
        className="hidden flex-col gap-4 md:flex md:flex-row md:flex-wrap md:items-end"
      >
        <FilterFields filters={filters} idSuffix="desktop" />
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

      <Sheet>
        <SheetTrigger
          render={
            <Button variant="outline" className="md:hidden">
              <SlidersHorizontal aria-hidden="true" />
              Filters
              {activeFilterCount > 0 && (
                <span
                  aria-label={`${activeFilterCount} active filters`}
                  className="ml-1 rounded-full bg-primary px-1.5 py-0.5 text-xs text-primary-foreground"
                >
                  {activeFilterCount}
                </span>
              )}
            </Button>
          }
        />
        <SheetContent side="bottom" className="max-h-[90dvh] w-full overflow-y-auto p-5 sm:max-w-none">
          <SheetHeader className="p-0 pr-10">
            <SheetTitle>Filter orders</SheetTitle>
            <SheetDescription>Choose a status or provider to narrow the list.</SheetDescription>
          </SheetHeader>
          <form
            key={`mobile:${filters.status ?? "all"}:${filters.provider ?? "all"}`}
            action="/admin/orders"
            method="get"
            className="flex flex-col gap-4 pt-2"
          >
            <FilterFields filters={filters} idSuffix="mobile" />
            <Button type="submit" className="h-10">Apply filters</Button>
            {hasActiveFilters && (
              <Link className={buttonVariants({ variant: "link" })} href="/admin/orders">
                Clear filters
              </Link>
            )}
          </form>
        </SheetContent>
      </Sheet>
    </section>
  );
}
