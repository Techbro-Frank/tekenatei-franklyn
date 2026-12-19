CREATE TABLE "opportunities" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text,
	"category" text DEFAULT 'Other' NOT NULL,
	"name" text NOT NULL,
	"type" text,
	"organiser" text,
	"location" text,
	"start_date" text,
	"end_date" text,
	"deadline" text,
	"date_status" text DEFAULT 'expected' NOT NULL,
	"description" text,
	"benefit" text,
	"cost" text,
	"eligibility" text,
	"students" text,
	"graduates" text,
	"region" text,
	"fit" text DEFAULT 'medium' NOT NULL,
	"fit_note" text,
	"project_ideas" text,
	"next_action" text,
	"link" text,
	"status" text DEFAULT 'not_started' NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "opportunities_start_idx" ON "opportunities" USING btree ("start_date");--> statement-breakpoint
CREATE INDEX "opportunities_deadline_idx" ON "opportunities" USING btree ("deadline");