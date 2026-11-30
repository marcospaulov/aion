CREATE TYPE "public"."material_type" AS ENUM('MARKDOWN', 'YOUTUBE', 'EXTERNAL_LINK');--> statement-breakpoint
CREATE TABLE "materials" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"institution_id" uuid NOT NULL,
	"lesson_id" uuid NOT NULL,
	"type" "material_type" NOT NULL,
	"title" varchar(255) NOT NULL,
	"content_markdown" text,
	"external_url" text,
	"youtube_video_id" text,
	"position" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "materials" ADD CONSTRAINT "materials_institution_id_institutions_id_fk" FOREIGN KEY ("institution_id") REFERENCES "public"."institutions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "materials" ADD CONSTRAINT "materials_lesson_id_lessons_id_fk" FOREIGN KEY ("lesson_id") REFERENCES "public"."lessons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "materials_institution_id_idx" ON "materials" USING btree ("institution_id");--> statement-breakpoint
CREATE INDEX "materials_lesson_id_idx" ON "materials" USING btree ("lesson_id");--> statement-breakpoint
CREATE INDEX "materials_institution_lesson_position_idx" ON "materials" USING btree ("institution_id","lesson_id","position");