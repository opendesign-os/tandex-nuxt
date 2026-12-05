ALTER TABLE "keys" DROP CONSTRAINT "keys_subject";--> statement-breakpoint
DROP INDEX "keys_roles_active";--> statement-breakpoint
CREATE UNIQUE INDEX "keys_roles_active" ON "keys" USING btree ("tenant_id","roles") WHERE "keys"."revoked_at" is null and "keys"."user_id" is null;--> statement-breakpoint
ALTER TABLE "keys" ADD CONSTRAINT "keys_subject" CHECK ("keys"."user_id" is not null or "keys"."roles" is not null);