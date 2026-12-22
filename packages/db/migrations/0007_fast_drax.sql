ALTER TABLE `forms` ADD `custom_honeypot_field` text;--> statement-breakpoint
ALTER TABLE `forms` ADD `blocked_keywords_json` text DEFAULT '[]' NOT NULL;--> statement-breakpoint
ALTER TABLE `forms` ADD `routing_rules_json` text DEFAULT '[]' NOT NULL;