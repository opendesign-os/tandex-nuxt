CREATE TABLE "keys" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" text NOT NULL,
	"user_id" text,
	"roles" text[],
	"name" text NOT NULL,
	"secret" text NOT NULL,
	"issued_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"revoked_at" timestamp with time zone,
	CONSTRAINT "keys_subject" CHECK (("keys"."user_id" is null) <> ("keys"."roles" is null))
);
--> statement-breakpoint
CREATE UNIQUE INDEX "keys_user_active" ON "keys" USING btree ("tenant_id","user_id") WHERE "keys"."revoked_at" is null and "keys"."user_id" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "keys_roles_active" ON "keys" USING btree ("tenant_id","roles") WHERE "keys"."revoked_at" is null and "keys"."roles" is not null;