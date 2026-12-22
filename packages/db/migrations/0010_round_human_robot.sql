ALTER TABLE `forms` ADD `notion_api_key` text;--> statement-breakpoint
ALTER TABLE `forms` ADD `notion_database_id` text;--> statement-breakpoint
ALTER TABLE `workspace_members` ADD `invite_token_hash` text;--> statement-breakpoint
ALTER TABLE `workspace_members` ADD `expires_at` integer;