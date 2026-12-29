DELETE FROM "outbox" WHERE "channel" <> 'webhook';--> statement-breakpoint
UPDATE "orders" SET "source" = 'web' WHERE "source" = 'telegram';--> statement-breakpoint
ALTER TABLE "accounts" DROP COLUMN "telegram_chat_id";--> statement-breakpoint
ALTER TABLE "accounts" DROP COLUMN "telegram_link_token";--> statement-breakpoint
ALTER TABLE "merchants" DROP COLUMN "telegram_chat_id";--> statement-breakpoint
ALTER TABLE "merchants" DROP COLUMN "telegram_link_token";--> statement-breakpoint
ALTER TABLE "outbox" DROP COLUMN "channel";