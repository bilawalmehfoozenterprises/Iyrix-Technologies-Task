import {
  check,
  foreignKey,
  index,
  integer,
  pgSchema,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

const appSchema = pgSchema("app");

export const userRole = appSchema.enum("user_role", ["CUSTOMER", "ADMIN"]);
export const mailboxProvider = appSchema.enum("mailbox_provider", ["GOOGLE", "MICROSOFT"]);
export const orderStatus = appSchema.enum("order_status", [
  "PENDING",
  "PROVISIONING",
  "ACTIVE",
  "FAILED",
]);
export const auditEntityType = appSchema.enum("audit_entity_type", ["ORDER", "MAILBOX"]);
export const auditActorType = appSchema.enum("audit_actor_type", [
  "CUSTOMER",
  "ADMIN",
  "WORKER",
  "SYSTEM",
]);
export const mailboxWorkState = appSchema.enum("mailbox_work_state", [
  "QUEUED",
  "CLAIMED",
  "RETRYABLE",
  "COMPLETED",
]);

export const users = appSchema.table(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    email: varchar("email", { length: 320 }).notNull(),
    role: userRole("role").notNull().default("CUSTOMER"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("users_email_unique").on(table.email)],
);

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

export const idempotencyRecords = appSchema.table(
  "idempotency_records",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    key: varchar("key", { length: 255 }).notNull(),
    requestHash: varchar("request_hash", { length: 64 }).notNull(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("idempotency_records_user_key_unique").on(table.userId, table.key),
    uniqueIndex("idempotency_records_order_unique").on(table.orderId),
    index("idempotency_records_created_idx").on(table.createdAt),
  ],
);

export const auditEvents = appSchema.table(
  "audit_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    mailboxItemId: uuid("mailbox_item_id"),
    entityType: auditEntityType("entity_type").notNull(),
    fromStatus: orderStatus("from_status"),
    toStatus: orderStatus("to_status").notNull(),
    actorType: auditActorType("actor_type").notNull(),
    actorUserId: uuid("actor_user_id").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("audit_events_order_created_idx").on(table.orderId, table.createdAt),
    index("audit_events_mailbox_created_idx").on(table.mailboxItemId, table.createdAt),
    foreignKey({
      name: "audit_events_mailbox_order_fk",
      columns: [table.mailboxItemId, table.orderId],
      foreignColumns: [mailboxItems.id, mailboxItems.orderId],
    }).onDelete("cascade"),
    check(
      "audit_events_entity_target_match",
      sql`(${table.entityType} = 'ORDER' and ${table.mailboxItemId} is null) or (${table.entityType} = 'MAILBOX' and ${table.mailboxItemId} is not null)`,
    ),
  ],
);
