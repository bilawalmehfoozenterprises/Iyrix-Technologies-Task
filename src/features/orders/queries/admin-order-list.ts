import "server-only";

import { z } from "zod";

import { listAdminOrders } from "@/dal/orders";
import { requireRole } from "@/server/auth/session";

export const ADMIN_ORDERS_PER_PAGE = 20;
const statuses = ["PENDING", "PROVISIONING", "ACTIVE", "FAILED"] as const;
const providers = ["GOOGLE", "MICROSOFT"] as const;

const statusSchema = z.enum(statuses);
const providerSchema = z.enum(providers);
const pageSchema = z.coerce.number().int().min(1).catch(1);

export type AdminOrderSearchParams = {
  status?: string | string[];
  provider?: string | string[];
  page?: string | string[];
};

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * Loads one admin list page after confirming the caller's role on the server.
 * URL filters are untrusted, so unsupported values are ignored and page numbers restart at one.
 */
export async function getAdminOrderList(searchParams: AdminOrderSearchParams) {
  const caller = await requireRole("ADMIN");

  const statusValue = statusSchema.safeParse(firstValue(searchParams.status));
  const providerValue = providerSchema.safeParse(firstValue(searchParams.provider));
  const requestedPage = pageSchema.parse(firstValue(searchParams.page));
  const status = statusValue.success ? statusValue.data : undefined;
  const provider = providerValue.success ? providerValue.data : undefined;

  const listInput = {
    ...(status ? { status } : {}),
    ...(provider ? { provider } : {}),
    limit: ADMIN_ORDERS_PER_PAGE,
  };
  let page = requestedPage;
  let result = await listAdminOrders({
    ...listInput,
    offset: (page - 1) * ADMIN_ORDERS_PER_PAGE,
  });
  const pageCount = Math.max(1, Math.ceil(result.total / ADMIN_ORDERS_PER_PAGE));
  if (page > pageCount) {
    page = pageCount;
    result = await listAdminOrders({
      ...listInput,
      offset: (page - 1) * ADMIN_ORDERS_PER_PAGE,
    });
  }

  return {
    caller,
    items: result.items,
    filters: { status, provider },
    page,
    pageCount,
    total: result.total,
  };
}
