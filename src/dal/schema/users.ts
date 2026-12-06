import { timestamp, uniqueIndex, uuid, varchar } from "drizzle-orm/pg-core";

import { appSchema } from "./namespace";
import { userRole } from "./enums";

export const users = appSchema.table(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    email: varchar("email", { length: 320 }).notNull(),
    passwordHash: varchar("password_hash", { length: 128 }),
    role: userRole("role").notNull().default("CUSTOMER"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("users_email_unique").on(table.email)],
);
