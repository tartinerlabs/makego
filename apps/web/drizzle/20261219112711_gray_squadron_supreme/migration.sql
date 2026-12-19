CREATE TABLE "customer_cart_lines" (
	"user_id" text,
	"model_id" text,
	"name" text NOT NULL,
	"source" text NOT NULL,
	"url" text,
	"hex" text NOT NULL,
	"size_mm" integer[],
	"file_count" integer,
	"material" text NOT NULL,
	"colour_id" text NOT NULL,
	"quantity" integer NOT NULL,
	"note" text,
	"added_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "customer_cart_lines_pkey" PRIMARY KEY("user_id","model_id")
);
--> statement-breakpoint
CREATE TABLE "customer_saved_models" (
	"user_id" text,
	"model_id" text,
	"name" text NOT NULL,
	"source" text NOT NULL,
	"url" text,
	"hex" text NOT NULL,
	"image_key" text,
	"size_mm" integer[],
	"file_count" integer,
	"saved_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "customer_saved_models_pkey" PRIMARY KEY("user_id","model_id")
);
--> statement-breakpoint
ALTER TABLE "customer_cart_lines" ADD CONSTRAINT "customer_cart_lines_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "customer_saved_models" ADD CONSTRAINT "customer_saved_models_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;