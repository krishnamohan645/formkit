CREATE TABLE `api_keys` (
	`id` text PRIMARY KEY NOT NULL,
	`workspace_id` text NOT NULL,
	`name` text NOT NULL,
	`key_prefix` text NOT NULL,
	`key_hash` text NOT NULL,
	`last_used_at` integer,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `api_keys_key_hash_unique` ON `api_keys` (`key_hash`);--> statement-breakpoint
CREATE INDEX `api_keys_workspace_idx` ON `api_keys` (`workspace_id`);--> statement-breakpoint
CREATE TABLE `forms` (
	`id` text PRIMARY KEY NOT NULL,
	`workspace_id` text NOT NULL,
	`name` text NOT NULL,
	`access_key` text NOT NULL,
	`notify_email` text NOT NULL,
	`allowed_domains_json` text DEFAULT '[]' NOT NULL,
	`redirect_url` text,
	`honeypot_enabled` integer DEFAULT true NOT NULL,
	`turnstile_enabled` integer DEFAULT false NOT NULL,
	`turnstile_secret_encrypted` text,
	`autoresponder_enabled` integer DEFAULT false NOT NULL,
	`autoresponder_subject` text,
	`autoresponder_body` text,
	`ai_triage_enabled` integer DEFAULT false NOT NULL,
	`portal_token_hash` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `forms_access_key_unique` ON `forms` (`access_key`);--> statement-breakpoint
CREATE INDEX `forms_workspace_idx` ON `forms` (`workspace_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `forms_access_key_idx` ON `forms` (`access_key`);--> statement-breakpoint
CREATE TABLE `submissions` (
	`id` text PRIMARY KEY NOT NULL,
	`form_id` text NOT NULL,
	`workspace_id` text NOT NULL,
	`status` text DEFAULT 'inbox' NOT NULL,
	`subject` text,
	`from_name` text,
	`reply_to_email` text,
	`payload_json` text NOT NULL,
	`spam_score` integer DEFAULT 0 NOT NULL,
	`spam_reason` text,
	`ai_intent` text,
	`ai_urgency` integer,
	`ai_summary` text,
	`ai_reply_draft` text,
	`ip_address` text,
	`user_agent` text,
	`origin` text,
	`email_status` text DEFAULT 'pending' NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`form_id`) REFERENCES `forms`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `submissions_form_created_idx` ON `submissions` (`form_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `submissions_workspace_status_idx` ON `submissions` (`workspace_id`,`status`);--> statement-breakpoint
CREATE TABLE `usage_counters` (
	`workspace_id` text NOT NULL,
	`period_key` text NOT NULL,
	`submission_count` integer DEFAULT 0 NOT NULL,
	`spam_blocked_count` integer DEFAULT 0 NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `usage_counters_workspace_period_idx` ON `usage_counters` (`workspace_id`,`period_key`);--> statement-breakpoint
CREATE TABLE `webhook_deliveries` (
	`id` text PRIMARY KEY NOT NULL,
	`webhook_endpoint_id` text NOT NULL,
	`submission_id` text NOT NULL,
	`event` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`http_status` integer,
	`response_body` text,
	`attempt_count` integer DEFAULT 0 NOT NULL,
	`next_retry_at` integer,
	`last_attempt_at` integer,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`webhook_endpoint_id`) REFERENCES `webhook_endpoints`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`submission_id`) REFERENCES `submissions`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `webhook_deliveries_retry_idx` ON `webhook_deliveries` (`status`,`next_retry_at`);--> statement-breakpoint
CREATE INDEX `webhook_deliveries_submission_idx` ON `webhook_deliveries` (`submission_id`);--> statement-breakpoint
CREATE TABLE `webhook_endpoints` (
	`id` text PRIMARY KEY NOT NULL,
	`form_id` text NOT NULL,
	`workspace_id` text NOT NULL,
	`url` text NOT NULL,
	`secret_hash` text NOT NULL,
	`signing_secret` text NOT NULL,
	`events_json` text DEFAULT '["submission.created"]' NOT NULL,
	`active` integer DEFAULT true NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`form_id`) REFERENCES `forms`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `webhooks_form_idx` ON `webhook_endpoints` (`form_id`);--> statement-breakpoint
CREATE TABLE `workspaces` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`slug` text NOT NULL,
	`owner_email` text NOT NULL,
	`plan` text DEFAULT 'free' NOT NULL,
	`billing_customer_id` text,
	`billing_subscription_id` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `workspaces_slug_unique` ON `workspaces` (`slug`);