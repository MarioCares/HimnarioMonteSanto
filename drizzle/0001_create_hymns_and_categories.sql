CREATE TABLE "categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	CONSTRAINT "categories_name_not_blank" CHECK (length(btrim("categories"."name")) > 0)
);
--> statement-breakpoint
CREATE TABLE "hymns" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"original_number" integer,
	"title" text NOT NULL,
	"lyrics" text NOT NULL,
	"page" integer NOT NULL,
	"category_id" uuid NOT NULL,
	"tags" text[] DEFAULT '{}'::text[] NOT NULL,
	CONSTRAINT "hymns_original_number_positive" CHECK ("hymns"."original_number" > 0),
	CONSTRAINT "hymns_title_not_blank" CHECK (length(btrim("hymns"."title")) > 0),
	CONSTRAINT "hymns_lyrics_not_blank" CHECK (length(btrim("hymns"."lyrics")) > 0),
	CONSTRAINT "hymns_page_positive" CHECK ("hymns"."page" > 0)
);
--> statement-breakpoint
ALTER TABLE "hymns" ADD CONSTRAINT "hymns_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "categories_name_unique" ON "categories" USING btree (lower(btrim("name")));--> statement-breakpoint
CREATE INDEX "hymns_category_id_idx" ON "hymns" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX "hymns_tags_idx" ON "hymns" USING gin ("tags");