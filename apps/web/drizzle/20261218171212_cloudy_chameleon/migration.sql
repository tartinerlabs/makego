CREATE SEQUENCE "public"."order_numbers" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1001 CACHE 1;--> statement-breakpoint
CREATE TABLE "order_candidates" (
	"order_id" text,
	"round" integer,
	"maker_user_id" text,
	"state" text NOT NULL,
	"distance_km" real NOT NULL,
	"note" text,
	"dismissed_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "order_candidates_pkey" PRIMARY KEY("order_id","round","maker_user_id")
);
--> statement-breakpoint
CREATE TABLE "order_chat_messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"order_id" text NOT NULL,
	"maker_user_id" text NOT NULL,
	"author_user_id" text,
	"text" text,
	"photo_key" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "order_chats" (
	"order_id" text,
	"maker_user_id" text,
	"customer_last_read_at" timestamp,
	"maker_last_read_at" timestamp,
	"closed_at" timestamp,
	"dispute_open" boolean DEFAULT false NOT NULL,
	"deleted_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "order_chats_pkey" PRIMARY KEY("order_id","maker_user_id")
);
--> statement-breakpoint
CREATE TABLE "order_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"order_id" text NOT NULL,
	"status" text NOT NULL,
	"at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "order_line_files" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"line_id" uuid NOT NULL,
	"name" text NOT NULL,
	"size_bytes" integer NOT NULL,
	"storage_key" text
);
--> statement-breakpoint
CREATE TABLE "order_lines" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"order_id" text NOT NULL,
	"position" integer NOT NULL,
	"name" text NOT NULL,
	"material" text NOT NULL,
	"colour_id" text NOT NULL,
	"quantity" integer NOT NULL,
	"size_mm" integer[],
	"grams_each" real,
	"minutes_each" real,
	"source_url" text,
	"note" text,
	"printed_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "order_payments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"order_id" text NOT NULL,
	"maker_user_id" text NOT NULL,
	"stripe_account_id" text NOT NULL,
	"stripe_payment_intent_id" text UNIQUE,
	"amount_cents" integer NOT NULL,
	"service_fee_cents" integer NOT NULL,
	"quote_cents" integer NOT NULL,
	"currency" text DEFAULT 'sgd' NOT NULL,
	"method" text,
	"status" text DEFAULT 'requires_payment' NOT NULL,
	"paid_at" timestamp,
	"receipt_number" text,
	"refunded_cents" integer DEFAULT 0 NOT NULL,
	"refund_status" text,
	"stripe_refund_id" text,
	"refunded_at" timestamp,
	"dispute_status" text,
	"disputed_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "order_releases" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"order_id" text NOT NULL,
	"maker_user_id" text NOT NULL,
	"reason" text NOT NULL,
	"at" timestamp DEFAULT now() NOT NULL,
	"accepted_at" timestamp,
	"printing_at" timestamp,
	"by_customer" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "orders" (
	"id" text PRIMARY KEY DEFAULT 'TK-' || nextval('order_numbers'),
	"customer_user_id" text NOT NULL,
	"maker_user_id" text,
	"title" text NOT NULL,
	"pickup_area" text NOT NULL,
	"travel" text DEFAULT 'km5' NOT NULL,
	"status" text NOT NULL,
	"round" integer DEFAULT 1 NOT NULL,
	"sent_at" timestamp,
	"expires_at" timestamp,
	"accepted_at" timestamp,
	"ready_on" date,
	"quote_total_cents" integer,
	"quote_note" text,
	"printing_at" timestamp,
	"ready_at" timestamp,
	"pickup_window" text,
	"collection_code" text,
	"handed_over_at" timestamp,
	"collected_at" timestamp,
	"cancelled_at" timestamp,
	"rating_stars" integer,
	"rating_tags" text[],
	"rating_comment" text,
	"rated_at" timestamp,
	"report_reason" text,
	"report_details" text,
	"reported_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "stripe_events" (
	"id" text PRIMARY KEY,
	"type" text NOT NULL,
	"handled_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "customer_profiles" ADD COLUMN "notifications_read_at" timestamp;--> statement-breakpoint
ALTER TABLE "maker_profiles" ADD COLUMN "stripe_account_id" text;--> statement-breakpoint
ALTER TABLE "maker_profiles" ADD COLUMN "payouts_status" text;--> statement-breakpoint
ALTER TABLE "maker_profiles" ADD COLUMN "payouts_action_needed" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "maker_profiles" ADD COLUMN "payouts_synced_at" timestamp;--> statement-breakpoint
ALTER TABLE "maker_profiles" ADD CONSTRAINT "maker_profiles_stripe_account_id_key" UNIQUE("stripe_account_id");--> statement-breakpoint
CREATE INDEX "order_candidates_maker_user_id_index" ON "order_candidates" ("maker_user_id");--> statement-breakpoint
CREATE INDEX "order_chat_messages_order_id_maker_user_id_created_at_index" ON "order_chat_messages" ("order_id","maker_user_id","created_at");--> statement-breakpoint
CREATE INDEX "order_chats_maker_user_id_index" ON "order_chats" ("maker_user_id");--> statement-breakpoint
CREATE INDEX "order_payments_order_id_index" ON "order_payments" ("order_id");--> statement-breakpoint
CREATE UNIQUE INDEX "order_payments_one_paid_index" ON "order_payments" ("order_id") WHERE "status" = 'succeeded' and "refund_status" is null;--> statement-breakpoint
CREATE INDEX "orders_customer_user_id_index" ON "orders" ("customer_user_id");--> statement-breakpoint
CREATE INDEX "orders_maker_user_id_index" ON "orders" ("maker_user_id");--> statement-breakpoint
CREATE INDEX "orders_expires_at_index" ON "orders" ("expires_at") WHERE "status" = 'requested';--> statement-breakpoint
ALTER TABLE "order_candidates" ADD CONSTRAINT "order_candidates_order_id_orders_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "order_candidates" ADD CONSTRAINT "order_candidates_maker_user_id_maker_profiles_user_id_fkey" FOREIGN KEY ("maker_user_id") REFERENCES "maker_profiles"("user_id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "order_chat_messages" ADD CONSTRAINT "order_chat_messages_author_user_id_users_id_fkey" FOREIGN KEY ("author_user_id") REFERENCES "users"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "order_chat_messages" ADD CONSTRAINT "order_chat_messages_we40og1mcarT_fkey" FOREIGN KEY ("order_id","maker_user_id") REFERENCES "order_chats"("order_id","maker_user_id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "order_chats" ADD CONSTRAINT "order_chats_order_id_orders_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "order_chats" ADD CONSTRAINT "order_chats_maker_user_id_maker_profiles_user_id_fkey" FOREIGN KEY ("maker_user_id") REFERENCES "maker_profiles"("user_id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "order_events" ADD CONSTRAINT "order_events_order_id_orders_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "order_line_files" ADD CONSTRAINT "order_line_files_line_id_order_lines_id_fkey" FOREIGN KEY ("line_id") REFERENCES "order_lines"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "order_lines" ADD CONSTRAINT "order_lines_order_id_orders_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "order_payments" ADD CONSTRAINT "order_payments_order_id_orders_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "order_payments" ADD CONSTRAINT "order_payments_maker_user_id_maker_profiles_user_id_fkey" FOREIGN KEY ("maker_user_id") REFERENCES "maker_profiles"("user_id");--> statement-breakpoint
ALTER TABLE "order_releases" ADD CONSTRAINT "order_releases_order_id_orders_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "order_releases" ADD CONSTRAINT "order_releases_maker_user_id_maker_profiles_user_id_fkey" FOREIGN KEY ("maker_user_id") REFERENCES "maker_profiles"("user_id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_customer_user_id_users_id_fkey" FOREIGN KEY ("customer_user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_maker_user_id_maker_profiles_user_id_fkey" FOREIGN KEY ("maker_user_id") REFERENCES "maker_profiles"("user_id");