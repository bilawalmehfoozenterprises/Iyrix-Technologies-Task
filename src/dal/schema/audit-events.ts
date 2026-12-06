import { sql } from "drizzle-orm";
import {
  check,
  foreignKey,
  index,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

import { auditActorType, auditEntityType, orderStatus } from "./enums";
import { appSchema } from "./namespace";
import { mailboxItems } from "./mailbox-items";
import { orders } from "./orders";
import { users } from "./users";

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
