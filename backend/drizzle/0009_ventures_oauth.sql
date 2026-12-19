CREATE TABLE "oauth_clients" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"redirect_uris" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "oauth_codes" (
	"code_hash" text PRIMARY KEY NOT NULL,
	"client_id" text NOT NULL,
	"user_id" uuid NOT NULL,
	"redirect_uri" text NOT NULL,
	"code_challenge" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "oauth_tokens" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"client_id" text NOT NULL,
	"user_id" uuid NOT NULL,
	"access_hash" text NOT NULL,
	"refresh_hash" text NOT NULL,
	"access_expires_at" timestamp with time zone NOT NULL,
	"refresh_expires_at" timestamp with time zone NOT NULL,
	"last_used_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "oauth_tokens_access_hash_unique" UNIQUE("access_hash"),
	CONSTRAINT "oauth_tokens_refresh_hash_unique" UNIQUE("refresh_hash")
);
--> statement-breakpoint
CREATE TABLE "ventures" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"parent_id" uuid,
	"name" text NOT NULL,
	"name_tbd" boolean DEFAULT false NOT NULL,
	"kind" text DEFAULT 'company' NOT NULL,
	"tagline" text,
	"description" text,
	"status" text DEFAULT 'idea' NOT NULL,
	"color" text DEFAULT 'blue' NOT NULL,
	"icon" text DEFAULT 'building' NOT NULL,
	"services" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"space_id" uuid,
	"position" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "oauth_codes" ADD CONSTRAINT "oauth_codes_client_id_oauth_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."oauth_clients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "oauth_codes" ADD CONSTRAINT "oauth_codes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "oauth_tokens" ADD CONSTRAINT "oauth_tokens_client_id_oauth_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."oauth_clients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "oauth_tokens" ADD CONSTRAINT "oauth_tokens_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ventures" ADD CONSTRAINT "ventures_parent_id_ventures_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."ventures"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ventures" ADD CONSTRAINT "ventures_space_id_spaces_id_fk" FOREIGN KEY ("space_id") REFERENCES "public"."spaces"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "oauth_tokens_client_idx" ON "oauth_tokens" USING btree ("client_id");--> statement-breakpoint
WITH g AS (
  INSERT INTO "ventures" ("name", "kind", "tagline", "description", "status", "color", "icon", "services", "space_id", "position")
  VALUES (
    'Franklyn Group', 'group',
    'The group that holds my companies and products.',
    'A holding group for technology, learning and lifestyle businesses across Nigeria, the UAE and China.',
    'planning', 'amber', 'landmark',
    '["Strategy and direction for every company", "Shared brand, finance and operations", "Investment and partnerships"]'::jsonb,
    (SELECT "id" FROM "spaces" WHERE "name" = 'Franklyn Group' LIMIT 1), 0
  )
  RETURNING "id"
)
INSERT INTO "ventures" ("parent_id", "name", "name_tbd", "kind", "tagline", "description", "status", "color", "icon", "services", "position")
SELECT g."id", v.name, v.tbd, v.kind, v.tagline, v.description, v.status, v.color, v.icon, v.services::jsonb, v.pos
FROM g, (VALUES
  ('Tekena Advisory Limited', false, 'company', 'IT consulting: software built for clients.',
   'Builds software, websites and apps for businesses, and takes on IT contracts.', 'planning', 'blue', 'code',
   '["Custom software", "Websites", "Mobile apps", "IT contracts and support"]', 0),
  ('Digital literacy platform', true, 'product', 'A learning platform (SaaS) for digital skills and direction.',
   'Software as a service that teaches digital literacy and gives people guidance, including career direction for graduates.', 'idea', 'emerald', 'graduation',
   '["Digital literacy courses", "Career guidance and counselling sessions", "Mentorship and learning paths"]', 1),
  ('AI Co-Learner', true, 'product', 'An AI study companion that learns alongside you.',
   'An AI-powered co-learner that helps people study, practise and stay on track.', 'idea', 'violet', 'sparkles',
   '["AI tutoring and explanations", "Practice and quizzes", "Study plans and progress"]', 2),
  ('Shoe brand', true, 'brand', 'A footwear brand.',
   'A shoe brand: design, make and sell quality footwear.', 'idea', 'rose', 'footprints',
   '["Shoe design", "Production and sourcing", "Retail and online sales"]', 3)
) AS v(name, tbd, kind, tagline, description, status, color, icon, services, pos);
