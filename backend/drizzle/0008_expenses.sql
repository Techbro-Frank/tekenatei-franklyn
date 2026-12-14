CREATE TABLE "expense_categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"color" text DEFAULT 'gray' NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "expense_categories_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "expenses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"item" text NOT NULL,
	"amount" numeric(14, 2) NOT NULL,
	"currency" text DEFAULT 'NGN' NOT NULL,
	"category_id" uuid,
	"person_id" uuid,
	"day" text NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_category_id_expense_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."expense_categories"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_person_id_people_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."people"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "expenses_day_idx" ON "expenses" USING btree ("day");--> statement-breakpoint
INSERT INTO "expense_categories" ("name", "color", "position") VALUES
  ('Food & drinks', 'orange', 0),
  ('Transport', 'blue', 1),
  ('Family', 'magenta', 2),
  ('Bills & utilities', 'yellow', 3),
  ('Data & airtime', 'aqua', 4),
  ('Shopping', 'violet', 5),
  ('Health', 'green', 6),
  ('Business', 'red', 7),
  ('Giving', 'gray', 8),
  ('Other', 'gray', 9)
ON CONFLICT ("name") DO NOTHING;
