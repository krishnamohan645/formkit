ALTER TABLE `submissions` ADD `starred` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `submissions` ADD `internal_note` text;--> statement-breakpoint
ALTER TABLE `submissions` ADD `utm_source` text;--> statement-breakpoint
ALTER TABLE `submissions` ADD `utm_medium` text;--> statement-breakpoint
ALTER TABLE `submissions` ADD `utm_campaign` text;--> statement-breakpoint
ALTER TABLE `submissions` ADD `country` text;--> statement-breakpoint
ALTER TABLE `submissions` ADD `device` text;