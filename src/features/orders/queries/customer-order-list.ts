import "server-only";

import { listOrders } from "@/dal/orders";

/**
 * Loads every order for the signed-in customer and no other account's orders.
 * The customer ID comes from the authenticated page caller, and the DAL applies
 * that scope in PostgreSQL before returning any rows.
 */
export async function getCustomerOrderList(customerId: string) {
  return listOrders({
    scope: { kind: "customer", customerId },
  });
}
