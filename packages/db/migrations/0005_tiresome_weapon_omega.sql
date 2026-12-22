CREATE TABLE `spam_reputation` (
	`fingerprint_hash` text PRIMARY KEY NOT NULL,
	`kind` text NOT NULL,
	`hit_count` integer DEFAULT 1 NOT NULL,
	`blocked_count` integer DEFAULT 0 NOT NULL,
	`last_seen_at` integer NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `spam_reputation_kind_idx` ON `spam_reputation` (`kind`,`last_seen_at`);--> statement-breakpoint
CREATE TABLE `submission_events` (
	`id` text PRIMARY KEY NOT NULL,
	`submission_id` text NOT NULL,
	`stage` text NOT NULL,
	`status` text DEFAULT 'ok' NOT NULL,
	`detail` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`submission_id`) REFERENCES `submissions`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `submission_events_sub_idx` ON `submission_events` (`submission_id`,`created_at`);--> statement-breakpoint
ALTER TABLE `submissions` ADD `ip_hash` text;--> statement-breakpoint
ALTER TABLE `submissions` ADD `email_hash` text;--> statement-breakpoint
ALTER TABLE `submissions` ADD `content_hash` text;--> statement-breakpoint
ALTER TABLE `submissions` ADD `idempotency_key` text;--> statement-breakpoint
CREATE INDEX `submissions_form_idempotency_idx` ON `submissions` (`form_id`,`idempotency_key`);--> statement-breakpoint
CREATE INDEX `submissions_email_hash_idx` ON `submissions` (`email_hash`);