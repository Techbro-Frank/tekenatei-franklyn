CREATE TABLE "resources" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"space_id" uuid,
	"folder_id" uuid,
	"kind" text DEFAULT 'link' NOT NULL,
	"title" text NOT NULL,
	"url" text,
	"file_path" text,
	"file_name" text,
	"file_size" integer,
	"description" text,
	"image" text,
	"site_name" text,
	"author" text,
	"status" text DEFAULT 'want' NOT NULL,
	"progress" integer DEFAULT 0 NOT NULL,
	"notes" text,
	"finished_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "shopping_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"category" text DEFAULT 'Other' NOT NULL,
	"quantity" integer DEFAULT 1 NOT NULL,
	"bought" integer DEFAULT 0 NOT NULL,
	"price" numeric(14, 2),
	"currency" text DEFAULT 'NGN' NOT NULL,
	"size" text,
	"url" text,
	"image_path" text,
	"image_url" text,
	"notes" text,
	"priority" text DEFAULT 'medium' NOT NULL,
	"bought_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "resources" ADD CONSTRAINT "resources_space_id_spaces_id_fk" FOREIGN KEY ("space_id") REFERENCES "public"."spaces"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "resources" ADD CONSTRAINT "resources_folder_id_folders_id_fk" FOREIGN KEY ("folder_id") REFERENCES "public"."folders"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "resources_space_id_idx" ON "resources" USING btree ("space_id");--> statement-breakpoint
CREATE INDEX "resources_folder_id_idx" ON "resources" USING btree ("folder_id");