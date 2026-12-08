CREATE TABLE "document_activity" (
	"id" varchar(36) PRIMARY KEY NOT NULL,
	"document_id" varchar(36) NOT NULL,
	"actor_id" varchar(36),
	"actor_name" varchar(255) NOT NULL,
	"actor_image" text,
	"revision" integer NOT NULL,
	"kind" varchar(16) DEFAULT 'save' NOT NULL,
	"created_at" timestamp (3) DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "document" ADD COLUMN "last_edited_by_id" varchar(36);--> statement-breakpoint
ALTER TABLE "document" ADD COLUMN "last_edited_by_name" varchar(255);--> statement-breakpoint
ALTER TABLE "document" ADD COLUMN "last_edited_by_image" text;--> statement-breakpoint
ALTER TABLE "document_activity" ADD CONSTRAINT "document_activity_document_id_document_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."document"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "document_activity" ADD CONSTRAINT "document_activity_actor_id_user_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "documentActivity_documentId_createdAt_idx" ON "document_activity" USING btree ("document_id","created_at");--> statement-breakpoint
CREATE INDEX "documentActivity_documentId_revision_idx" ON "document_activity" USING btree ("document_id","revision");--> statement-breakpoint
ALTER TABLE "document" ADD CONSTRAINT "document_last_edited_by_id_user_id_fk" FOREIGN KEY ("last_edited_by_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;