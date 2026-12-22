CREATE TABLE `workspace_members` (
	`id` text PRIMARY KEY NOT NULL,
	`workspace_id` text NOT NULL,
	`email` text NOT NULL,
	`role` text DEFAULT 'editor' NOT NULL,
	`status` text DEFAULT 'invited' NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `workspace_members_ws_email_idx` ON `workspace_members` (`workspace_id`,`email`);--> statement-breakpoint
CREATE INDEX `workspace_members_workspace_idx` ON `workspace_members` (`workspace_id`);--> statement-breakpoint
ALTER TABLE `forms` ADD `thank_you_title` text;--> statement-breakpoint
ALTER TABLE `forms` ADD `thank_you_message` text;--> statement-breakpoint
ALTER TABLE `forms` ADD `brand_color` text;--> statement-breakpoint
ALTER TABLE `forms` ADD `hide_branding` integer DEFAULT false NOT NULL;