import { appSchema } from "./namespace";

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
