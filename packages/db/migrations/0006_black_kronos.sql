ALTER TABLE `forms` ADD `extra_recipients_json` text DEFAULT '[]' NOT NULL;--> statement-breakpoint
ALTER TABLE `forms` ADD `cc_emails_json` text DEFAULT '[]' NOT NULL;--> statement-breakpoint
ALTER TABLE `forms` ADD `retention_days_override` integer;