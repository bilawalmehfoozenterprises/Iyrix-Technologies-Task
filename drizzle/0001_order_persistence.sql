CREATE TYPE "app"."audit_actor_type" AS ENUM('CUSTOMER', 'ADMIN', 'WORKER', 'SYSTEM');--> statement-breakpoint
CREATE TYPE "app"."audit_entity_type" AS ENUM('ORDER', 'MAILBOX');--> statement-breakpoint
CREATE TYPE "app"."mailbox_provider" AS ENUM('GOOGLE', 'MICROSOFT');--> statement-breakpoint
CREATE TYPE "app"."mailbox_work_state" AS ENUM('QUEUED', 'CLAIMED', 'RETRYABLE', 'COMPLETED');--> statement-breakpoint
CREATE TYPE "app"."order_status" AS ENUM('PENDING', 'PROVISIONING', 'ACTIVE', 'FAILED');--> statement-breakpoint
CREATE TYPE "app"."user_role" AS ENUM('CUSTOMER', 'ADMIN');--> statement-breakpoint
CREATE TABLE "app"."audit_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_id" uuid NOT NULL,
	"mailbox_item_id" uuid,
	"entity_type" "app"."audit_entity_type" NOT NULL,
	"from_status" "app"."order_status",
	"to_status" "app"."order_status" NOT NULL,
	"actor_type" "app"."audit_actor_type" NOT NULL,
	"actor_user_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "audit_events_entity_target_match" CHECK (("app"."audit_events"."entity_type" = 'ORDER' and "app"."audit_events"."mailbox_item_id" is null) or ("app"."audit_events"."entity_type" = 'MAILBOX' and "app"."audit_events"."mailbox_item_id" is not null))
);
--> statement-breakpoint
CREATE TABLE "app"."idempotency_records" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"key" varchar(255) NOT NULL,
	"request_hash" varchar(64) NOT NULL,
	"order_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "app"."mailbox_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_id" uuid NOT NULL,
	"ordinal" integer NOT NULL,
	"status" "app"."order_status" DEFAULT 'PENDING' NOT NULL,
	"work_state" "app"."mailbox_work_state" DEFAULT 'QUEUED' NOT NULL,
	"attempt_count" integer DEFAULT 0 NOT NULL,
	"available_at" timestamp with time zone DEFAULT now() NOT NULL,
	"claim_token" uuid,
	"claimed_at" timestamp with time zone,
	"lease_expires_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	"last_error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "mailbox_items_ordinal_positive" CHECK ("app"."mailbox_items"."ordinal" > 0),
	CONSTRAINT "mailbox_items_attempt_count_nonnegative" CHECK ("app"."mailbox_items"."attempt_count" >= 0),
	CONSTRAINT "mailbox_items_claim_fields_match_state" CHECK ((
        ("app"."mailbox_items"."work_state" = 'CLAIMED' and "app"."mailbox_items"."claim_token" is not null and "app"."mailbox_items"."claimed_at" is not null and "app"."mailbox_items"."lease_expires_at" is not null)
        or ("app"."mailbox_items"."work_state" <> 'CLAIMED' and "app"."mailbox_items"."claim_token" is null and "app"."mailbox_items"."claimed_at" is null and "app"."mailbox_items"."lease_expires_at" is null)
      )),
	CONSTRAINT "mailbox_items_completion_matches_state" CHECK (("app"."mailbox_items"."work_state" = 'COMPLETED') = ("app"."mailbox_items"."completed_at" is not null))
);
--> statement-breakpoint
CREATE TABLE "app"."orders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reference" varchar(32) NOT NULL,
	"customer_id" uuid NOT NULL,
	"domain" varchar(253) NOT NULL,
	"provider" "app"."mailbox_provider" NOT NULL,
	"mailbox_count" integer NOT NULL,
	"status" "app"."order_status" DEFAULT 'PENDING' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "orders_mailbox_count_range" CHECK ("app"."orders"."mailbox_count" between 1 and 50)
);
--> statement-breakpoint
CREATE TABLE "app"."users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" varchar(320) NOT NULL,
	"role" "app"."user_role" DEFAULT 'CUSTOMER' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "app"."audit_events" ADD CONSTRAINT "audit_events_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "app"."orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."audit_events" ADD CONSTRAINT "audit_events_actor_user_id_users_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "app"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."idempotency_records" ADD CONSTRAINT "idempotency_records_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "app"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."idempotency_records" ADD CONSTRAINT "idempotency_records_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "app"."orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."mailbox_items" ADD CONSTRAINT "mailbox_items_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "app"."orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."orders" ADD CONSTRAINT "orders_customer_id_users_id_fk" FOREIGN KEY ("customer_id") REFERENCES "app"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "audit_events_order_created_idx" ON "app"."audit_events" USING btree ("order_id","created_at");--> statement-breakpoint
CREATE INDEX "audit_events_mailbox_created_idx" ON "app"."audit_events" USING btree ("mailbox_item_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "idempotency_records_user_key_unique" ON "app"."idempotency_records" USING btree ("user_id","key");--> statement-breakpoint
CREATE UNIQUE INDEX "idempotency_records_order_unique" ON "app"."idempotency_records" USING btree ("order_id");--> statement-breakpoint
CREATE INDEX "idempotency_records_created_idx" ON "app"."idempotency_records" USING btree ("created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "mailbox_items_order_ordinal_unique" ON "app"."mailbox_items" USING btree ("order_id","ordinal");--> statement-breakpoint
CREATE UNIQUE INDEX "mailbox_items_id_order_unique" ON "app"."mailbox_items" USING btree ("id","order_id");--> statement-breakpoint
ALTER TABLE "app"."audit_events" ADD CONSTRAINT "audit_events_mailbox_order_fk" FOREIGN KEY ("mailbox_item_id","order_id") REFERENCES "app"."mailbox_items"("id","order_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "mailbox_items_order_status_idx" ON "app"."mailbox_items" USING btree ("order_id","status");--> statement-breakpoint
CREATE INDEX "mailbox_items_eligible_work_idx" ON "app"."mailbox_items" USING btree ("work_state","available_at","created_at") WHERE "app"."mailbox_items"."work_state" in ('QUEUED', 'RETRYABLE');--> statement-breakpoint
CREATE INDEX "mailbox_items_expired_claim_idx" ON "app"."mailbox_items" USING btree ("lease_expires_at") WHERE "app"."mailbox_items"."work_state" = 'CLAIMED';--> statement-breakpoint
CREATE UNIQUE INDEX "orders_reference_unique" ON "app"."orders" USING btree ("reference");--> statement-breakpoint
CREATE INDEX "orders_customer_created_idx" ON "app"."orders" USING btree ("customer_id","created_at");--> statement-breakpoint
CREATE INDEX "orders_status_created_idx" ON "app"."orders" USING btree ("status","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "users_email_unique" ON "app"."users" USING btree ("email");
