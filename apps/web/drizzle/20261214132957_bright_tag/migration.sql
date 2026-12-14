CREATE TABLE "customer_profiles" (
	"user_id" text PRIMARY KEY,
	"postal_code" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "owner_profiles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"user_id" text NOT NULL UNIQUE,
	"area" text NOT NULL,
	"postal_code" text NOT NULL,
	"printer" text NOT NULL,
	"build_width_mm" integer NOT NULL,
	"build_depth_mm" integer NOT NULL,
	"build_height_mm" integer NOT NULL,
	"accepting_jobs" boolean DEFAULT false NOT NULL,
	"suspended_at" timestamp,
	"suspended_reason" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "owner_stock" (
	"owner_profile_id" uuid,
	"material" text,
	"colour_id" text,
	CONSTRAINT "owner_stock_pkey" PRIMARY KEY("owner_profile_id","material","colour_id")
);
--> statement-breakpoint
CREATE TABLE "waitlist_signups" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"email" text NOT NULL UNIQUE,
	"wants_prints" boolean NOT NULL,
	"is_maker" boolean NOT NULL,
	"printer" text,
	"area" text,
	"interests" text[] DEFAULT '{}'::text[] NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "customer_profiles" ADD CONSTRAINT "customer_profiles_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "owner_profiles" ADD CONSTRAINT "owner_profiles_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "owner_stock" ADD CONSTRAINT "owner_stock_owner_profile_id_owner_profiles_id_fkey" FOREIGN KEY ("owner_profile_id") REFERENCES "owner_profiles"("id") ON DELETE CASCADE;