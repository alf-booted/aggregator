ALTER TABLE "posts" RENAME COLUMN "desctiption" TO "description";--> statement-breakpoint
ALTER TABLE "posts" DROP CONSTRAINT "posts_title_unique";--> statement-breakpoint
ALTER TABLE "posts" ADD COLUMN "url" text NOT NULL;--> statement-breakpoint
ALTER TABLE "posts" ADD CONSTRAINT "posts_url_unique" UNIQUE("url");