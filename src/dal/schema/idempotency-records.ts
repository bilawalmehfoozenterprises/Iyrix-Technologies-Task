import { index, timestamp, uniqueIndex, uuid, varchar } from "drizzle-orm/pg-core";

import { appSchema } from "./namespace";
import { orders } from "./orders";
import { users } from "./users";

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
