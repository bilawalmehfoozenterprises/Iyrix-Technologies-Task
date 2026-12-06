import { sql } from "drizzle-orm";
import { check, index, integer, timestamp, uniqueIndex, uuid, varchar } from "drizzle-orm/pg-core";

import { mailboxProvider, orderStatus } from "./enums";
import { appSchema } from "./namespace";
import { users } from "./users";

export const orders = appSchema.table(
  "orders",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    reference: varchar("reference", { length: 32 }).notNull(),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    domain: varchar("domain", { length: 253 }).notNull(),
    provider: mailboxProvider("provider").notNull(),
    mailboxCount: integer("mailbox_count").notNull(),
    status: orderStatus("status").notNull().default("PENDING"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("orders_reference_unique").on(table.reference),
    index("orders_customer_created_idx").on(table.customerId, table.createdAt),
    index("orders_status_created_idx").on(table.status, table.createdAt),
    check("orders_mailbox_count_range", sql`${table.mailboxCount} between 1 and 50`),
  ],
);
