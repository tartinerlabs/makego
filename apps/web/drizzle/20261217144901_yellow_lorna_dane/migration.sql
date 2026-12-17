CREATE TABLE "maker_printers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"maker_user_id" text NOT NULL,
	"brand" text NOT NULL,
	"model" text NOT NULL,
	"nickname" text,
	"technology" text NOT NULL,
	"build_width_mm" integer NOT NULL,
	"build_depth_mm" integer NOT NULL,
	"build_height_mm" integer NOT NULL,
	"nozzles_mm" real[],
	"multi_colour" boolean NOT NULL,
	"colour_system" text,
	"max_colours" integer,
	"multi_material" boolean,
	"enclosed" boolean,
	"layer_height_min_mm" real,
	"layer_height_max_mm" real,
	"printer_photo_key" text NOT NULL,
	"serial_photo_key" text,
	"print_photo_key" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "maker_profiles" (
	"user_id" text PRIMARY KEY,
	"display_name" text,
	"kind" text,
	"uen" text,
	"years_experience" integer,
	"hours" text,
	"phone" text,
	"postal_code" text,
	"area" text,
	"prices" jsonb,
	"accepting_jobs" boolean DEFAULT false NOT NULL,
	"email_alerts" boolean DEFAULT true NOT NULL,
	"suspended_at" timestamp,
	"suspended_reason" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "maker_stock" (
	"maker_user_id" text,
	"material" text,
	"spools" integer DEFAULT 1 NOT NULL,
	"colour_ids" text[] NOT NULL,
	CONSTRAINT "maker_stock_pkey" PRIMARY KEY("maker_user_id","material")
);
--> statement-breakpoint
ALTER TABLE "owner_stock" DROP CONSTRAINT "owner_stock_owner_profile_id_owner_profiles_id_fkey";--> statement-breakpoint
DROP TABLE "owner_profiles";--> statement-breakpoint
DROP TABLE "owner_stock";--> statement-breakpoint
ALTER TABLE "maker_printers" ADD CONSTRAINT "maker_printers_maker_user_id_maker_profiles_user_id_fkey" FOREIGN KEY ("maker_user_id") REFERENCES "maker_profiles"("user_id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "maker_profiles" ADD CONSTRAINT "maker_profiles_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "maker_stock" ADD CONSTRAINT "maker_stock_maker_user_id_maker_profiles_user_id_fkey" FOREIGN KEY ("maker_user_id") REFERENCES "maker_profiles"("user_id") ON DELETE CASCADE;