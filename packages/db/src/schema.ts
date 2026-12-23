import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const workspaces = sqliteTable("workspaces", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  ownerEmail: text("owner_email").notNull(),
  plan: text("plan").notNull().default("free"), // free | pro | ai | agency
  suspended: integer("suspended", { mode: "boolean" }).notNull().default(false),
  suspendedReason: text("suspended_reason"),
  billingCustomerId: text("billing_customer_id"),
  billingSubscriptionId: text("billing_subscription_id"),
  createdAt: integer("created_at").notNull(),
  updatedAt: integer("updated_at").notNull(),
});

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  workspaceId: text("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  emailVerified: integer("email_verified", { mode: "boolean" }).notNull().default(false),
  createdAt: integer("created_at").notNull(),
});

export const sessions = sqliteTable(
  "sessions",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: integer("expires_at").notNull(),
    createdAt: integer("created_at").notNull(),
  },
  (table) => [index("sessions_user_idx").on(table.userId)]
);

export const verificationTokens = sqliteTable(
  "verification_tokens",
  {
    id: text("id").primaryKey(),
    type: text("type").notNull(), // email_verify | password_reset | recipient_verify
    userId: text("user_id").references(() => users.id, { onDelete: "cascade" }),
    formId: text("form_id"),
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: integer("expires_at").notNull(),
    usedAt: integer("used_at"),
    createdAt: integer("created_at").notNull(),
  },
  (table) => [index("verification_tokens_hash_idx").on(table.tokenHash)]
);

export const forms = sqliteTable(
  "forms",
  {
    id: text("id").primaryKey(),
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    accessKey: text("access_key").notNull().unique(),
    notifyEmail: text("notify_email").notNull(),
    extraRecipientsJson: text("extra_recipients_json").notNull().default("[]"),
    ccEmailsJson: text("cc_emails_json").notNull().default("[]"),
    retentionDaysOverride: integer("retention_days_override"),
    recipientVerified: integer("recipient_verified", { mode: "boolean" })
      .notNull()
      .default(false),
    maxEmailsPerHour: integer("max_emails_per_hour").notNull().default(60),
    allowedDomainsJson: text("allowed_domains_json").notNull().default("[]"),
    redirectUrl: text("redirect_url"),
    fieldsJson: text("fields_json").notNull().default("[]"),
    honeypotEnabled: integer("honeypot_enabled", { mode: "boolean" }).notNull().default(true),
    customHoneypotField: text("custom_honeypot_field"),
    blockedKeywordsJson: text("blocked_keywords_json").notNull().default("[]"),
    routingRulesJson: text("routing_rules_json").notNull().default("[]"),
    turnstileEnabled: integer("turnstile_enabled", { mode: "boolean" }).notNull().default(false),
    // Provider and secret for the CAPTCHA switched on by turnstileEnabled
    captchaProvider: text("captcha_provider").notNull().default("turnstile"), // turnstile | hcaptcha | recaptcha
    turnstileSecretEncrypted: text("turnstile_secret_encrypted"),
    autoresponderEnabled: integer("autoresponder_enabled", { mode: "boolean" })
      .notNull()
      .default(false),
    autoresponderSubject: text("autoresponder_subject"),
    autoresponderBody: text("autoresponder_body"),
    slackWebhookUrl: text("slack_webhook_url"),
    discordWebhookUrl: text("discord_webhook_url"),
    telegramBotToken: text("telegram_bot_token"),
    telegramChatId: text("telegram_chat_id"),
    notionApiKey: text("notion_api_key"),
    notionDatabaseId: text("notion_database_id"),
    aiTriageEnabled: integer("ai_triage_enabled", { mode: "boolean" }).notNull().default(false),
    thankYouTitle: text("thank_you_title"),
    thankYouMessage: text("thank_you_message"),
    brandColor: text("brand_color"),
    hideBranding: integer("hide_branding", { mode: "boolean" }).notNull().default(false),
    portalTokenHash: text("portal_token_hash"),
    createdAt: integer("created_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
  },
  (table) => [
    index("forms_workspace_idx").on(table.workspaceId),
    uniqueIndex("forms_access_key_idx").on(table.accessKey),
  ]
);

export const submissions = sqliteTable(
  "submissions",
  {
    id: text("id").primaryKey(),
    formId: text("form_id")
      .notNull()
      .references(() => forms.id, { onDelete: "cascade" }),
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    status: text("status").notNull().default("inbox"), // inbox | spam | archived
    starred: integer("starred", { mode: "boolean" }).notNull().default(false),
    internalNote: text("internal_note"),
    subject: text("subject"),
    fromName: text("from_name"),
    replyToEmail: text("reply_to_email"),
    payloadJson: text("payload_json").notNull(),
    spamScore: integer("spam_score").notNull().default(0), // 0..100
    spamReason: text("spam_reason"),
    aiIntent: text("ai_intent"), // lead | support | partnership | job | spam | other
    aiUrgency: integer("ai_urgency"), // 1..10
    aiSummary: text("ai_summary"),
    aiReplyDraft: text("ai_reply_draft"),
    ipAddress: text("ip_address"),
    ipHash: text("ip_hash"),
    emailHash: text("email_hash"),
    contentHash: text("content_hash"),
    idempotencyKey: text("idempotency_key"),
    utmSource: text("utm_source"),
    utmMedium: text("utm_medium"),
    utmCampaign: text("utm_campaign"),
    country: text("country"),
    device: text("device"), // mobile | tablet | desktop
    userAgent: text("user_agent"),
    origin: text("origin"),
    emailStatus: text("email_status").notNull().default("pending"), // pending | sent | skipped | failed | skipped_unverified | rate_limited
    createdAt: integer("created_at").notNull(),
  },
  (table) => [
    index("submissions_form_created_idx").on(table.formId, table.createdAt),
    index("submissions_workspace_status_idx").on(table.workspaceId, table.status),
    index("submissions_form_idempotency_idx").on(table.formId, table.idempotencyKey),
    index("submissions_email_hash_idx").on(table.emailHash),
  ]
);

/**
 * Privacy-safe cross-site spam reputation table.
 * Stores ONLY one-way SHA-256 hashes (ip, normalized content, or email domain) — NEVER raw contact PII.
 */
export const spamReputation = sqliteTable(
  "spam_reputation",
  {
    fingerprintHash: text("fingerprint_hash").primaryKey(),
    kind: text("kind").notNull(), // ip | content | domain
    hitCount: integer("hit_count").notNull().default(1),
    blockedCount: integer("blocked_count").notNull().default(0),
    lastSeenAt: integer("last_seen_at").notNull(),
    createdAt: integer("created_at").notNull(),
  },
  (table) => [index("spam_reputation_kind_idx").on(table.kind, table.lastSeenAt)]
);

/**
 * Per-submission immutable lifecycle audit timeline (received -> scored -> stored -> email -> webhook).
 */
export const submissionEvents = sqliteTable(
  "submission_events",
  {
    id: text("id").primaryKey(),
    submissionId: text("submission_id")
      .notNull()
      .references(() => submissions.id, { onDelete: "cascade" }),
    stage: text("stage").notNull(),
    status: text("status").notNull().default("ok"), // ok | warn | error
    detail: text("detail"),
    createdAt: integer("created_at").notNull(),
  },
  (table) => [index("submission_events_sub_idx").on(table.submissionId, table.createdAt)]
);

export const webhookEndpoints = sqliteTable(
  "webhook_endpoints",
  {
    id: text("id").primaryKey(),
    formId: text("form_id")
      .notNull()
      .references(() => forms.id, { onDelete: "cascade" }),
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    secretHash: text("secret_hash").notNull(),
    signingSecret: text("signing_secret").notNull(),
    eventsJson: text("events_json").notNull().default('["submission.created"]'),
    active: integer("active", { mode: "boolean" }).notNull().default(true),
    createdAt: integer("created_at").notNull(),
  },
  (table) => [index("webhooks_form_idx").on(table.formId)]
);

export const webhookDeliveries = sqliteTable(
  "webhook_deliveries",
  {
    id: text("id").primaryKey(),
    webhookEndpointId: text("webhook_endpoint_id")
      .notNull()
      .references(() => webhookEndpoints.id, { onDelete: "cascade" }),
    submissionId: text("submission_id")
      .notNull()
      .references(() => submissions.id, { onDelete: "cascade" }),
    event: text("event").notNull(),
    status: text("status").notNull().default("pending"), // pending | success | failed
    httpStatus: integer("http_status"),
    responseBody: text("response_body"),
    attemptCount: integer("attempt_count").notNull().default(0),
    nextRetryAt: integer("next_retry_at"),
    lastAttemptAt: integer("last_attempt_at"),
    createdAt: integer("created_at").notNull(),
  },
  (table) => [
    index("webhook_deliveries_retry_idx").on(table.status, table.nextRetryAt),
    index("webhook_deliveries_submission_idx").on(table.submissionId),
  ]
);

export const apiKeys = sqliteTable(
  "api_keys",
  {
    id: text("id").primaryKey(),
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    keyPrefix: text("key_prefix").notNull(),
    keyHash: text("key_hash").notNull().unique(),
    lastUsedAt: integer("last_used_at"),
    createdAt: integer("created_at").notNull(),
  },
  (table) => [index("api_keys_workspace_idx").on(table.workspaceId)]
);

export const usageCounters = sqliteTable(
  "usage_counters",
  {
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    periodKey: text("period_key").notNull(), // YYYY-MM
    submissionCount: integer("submission_count").notNull().default(0),
    spamBlockedCount: integer("spam_blocked_count").notNull().default(0),
    updatedAt: integer("updated_at").notNull(),
  },
  (table) => [
    uniqueIndex("usage_counters_workspace_period_idx").on(table.workspaceId, table.periodKey),
  ]
);

export const workspaceMembers = sqliteTable(
  "workspace_members",
  {
    id: text("id").primaryKey(),
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    role: text("role").notNull().default("editor"), // owner | admin | editor | viewer
    status: text("status").notNull().default("invited"), // active | invited
    inviteTokenHash: text("invite_token_hash"),
    expiresAt: integer("expires_at"),
    createdAt: integer("created_at").notNull(),
  },
  (table) => [
    uniqueIndex("workspace_members_ws_email_idx").on(table.workspaceId, table.email),
    index("workspace_members_workspace_idx").on(table.workspaceId),
  ]
);
