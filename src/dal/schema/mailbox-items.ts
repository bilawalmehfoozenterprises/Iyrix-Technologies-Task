import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  timestamp,
  uniqueIndex,
  uuid,
  text,
} from "drizzle-orm/pg-core";

import { mailboxWorkState, orderStatus } from "./enums";
import { appSchema } from "./namespace";
import { orders } from "./orders";

export const mailboxItems = appSchema.table(
  "mailbox_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    ordinal: integer("ordinal").notNull(),
    status: orderStatus("status").notNull().default("PENDING"),
    workState: mailboxWorkState("work_state").notNull().default("QUEUED"),
    attemptCount: integer("attempt_count").notNull().default(0),
    availableAt: timestamp("available_at", { withTimezone: true }).notNull().defaultNow(),
    claimToken: uuid("claim_token"),
    claimedAt: timestamp("claimed_at", { withTimezone: true }),
    leaseExpiresAt: timestamp("lease_expires_at", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    lastError: text("last_error"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("mailbox_items_order_ordinal_unique").on(table.orderId, table.ordinal),
    uniqueIndex("mailbox_items_id_order_unique").on(table.id, table.orderId),
    index("mailbox_items_order_status_idx").on(table.orderId, table.status),
    index("mailbox_items_eligible_work_idx")
      .on(table.workState, table.availableAt, table.createdAt)
      .where(sql`${table.workState} in ('QUEUED', 'RETRYABLE')`),
    index("mailbox_items_expired_claim_idx")
      .on(table.leaseExpiresAt)
      .where(sql`${table.workState} = 'CLAIMED'`),
    check("mailbox_items_ordinal_positive", sql`${table.ordinal} > 0`),
    check("mailbox_items_attempt_count_nonnegative", sql`${table.attemptCount} >= 0`),
    check(
      "mailbox_items_claim_fields_match_state",
      sql`(
        (${table.workState} = 'CLAIMED' and ${table.claimToken} is not null and ${table.claimedAt} is not null and ${table.leaseExpiresAt} is not null)
        or (${table.workState} <> 'CLAIMED' and ${table.claimToken} is null and ${table.claimedAt} is null and ${table.leaseExpiresAt} is null)
      )`,
    ),
    check(
      "mailbox_items_completion_matches_state",
      sql`(${table.workState} = 'COMPLETED') = (${table.completedAt} is not null)`,
    ),
  ],
);
