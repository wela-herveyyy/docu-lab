CREATE TABLE "document" (
	"id" varchar(36) PRIMARY KEY NOT NULL,
	"owner_id" varchar(36) NOT NULL,
	"title" varchar(255) NOT NULL,
	"content" "bytea" NOT NULL,
	"revision" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp (3) DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "document_share" (
	"id" varchar(36) PRIMARY KEY NOT NULL,
	"document_id" varchar(36) NOT NULL,
	"user_id" varchar(36) NOT NULL,
	"permission" varchar(16) DEFAULT 'editor' NOT NULL,
	"created_at" timestamp (3) DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "document" ADD CONSTRAINT "document_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "document_share" ADD CONSTRAINT "document_share_document_id_document_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."document"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "document_share" ADD CONSTRAINT "document_share_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "document_ownerId_idx" ON "document" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "document_updatedAt_idx" ON "document" USING btree ("updated_at");--> statement-breakpoint
CREATE INDEX "documentShare_documentId_idx" ON "document_share" USING btree ("document_id");--> statement-breakpoint
CREATE INDEX "documentShare_userId_idx" ON "document_share" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "documentShare_documentId_userId_uidx" ON "document_share" USING btree ("document_id","user_id");