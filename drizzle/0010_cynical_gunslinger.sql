CREATE TABLE "cv_files" (
	"id" text PRIMARY KEY DEFAULT 'current' NOT NULL,
	"filename" text NOT NULL,
	"data" "bytea" NOT NULL,
	"size" integer NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "cv_files" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "story_chapters" ADD COLUMN "items" text[] DEFAULT '{}' NOT NULL;