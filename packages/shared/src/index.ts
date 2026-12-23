import { z } from "zod";

/** Set to false to stop new account creation (email signup and OAuth). */
export const SIGNUPS_OPEN: boolean = true;

export const PLAN_LIMITS = {
  free: {
    name: "Free",
    priceMonthlyUsd: 0,
    submissionsPerMonth: 500,
    retentionDays: 90,
    maxForms: 10,
    maxWebhooks: 1,
    maxRecipients: 1,
    fileUploads: false,
    autoresponder: false,
    aiTriage: false,
    whiteLabelPortal: false,
  },
  pro: {
    name: "Pro",
    priceMonthlyUsd: 15,
    submissionsPerMonth: 15_000,
    retentionDays: 730,
    maxForms: 100,
    maxWebhooks: 10,
    maxRecipients: 5,
    fileUploads: true,
    autoresponder: true,
    aiTriage: false,
    whiteLabelPortal: false,
  },
  ai: {
    name: "AI Lead",
    priceMonthlyUsd: 29,
    submissionsPerMonth: 25_000,
    retentionDays: 730,
    maxForms: 250,
    maxWebhooks: 25,
    maxRecipients: 10,
    fileUploads: true,
    autoresponder: true,
    aiTriage: true,
    whiteLabelPortal: false,
  },
  agency: {
    name: "Agency",
    priceMonthlyUsd: 59,
    submissionsPerMonth: 50_000,
    retentionDays: 1095,
    maxForms: 1000,
    maxWebhooks: 100,
    maxRecipients: 20,
    fileUploads: true,
    autoresponder: true,
    aiTriage: true,
    whiteLabelPortal: true,
  },
} as const;

export type PlanId = keyof typeof PLAN_LIMITS;

export const SUBMISSION_STATUSES = ["inbox", "spam", "archived"] as const;
export type SubmissionStatus = (typeof SUBMISSION_STATUSES)[number];

export const AI_INTENTS = ["lead", "support", "partnership", "job", "spam", "other"] as const;
export type AiIntent = (typeof AI_INTENTS)[number];

/**
 * Reserved fields matching Web3Forms conventions so users can migrate with a 1-line endpoint swap.
 */
export const RESERVED_FIELDS = new Set([
  "access_key",
  "subject",
  "from_name",
  "redirect",
  "botcheck",
  "_gotcha",
  "replyto",
  "cf-turnstile-response",
  "h-captcha-response",
  "g-recaptcha-response",
  "_form_loaded_at",
]);

export const createFormSchema = z.object({
  name: z.string().trim().min(1).max(120),
  notifyEmail: z.string().trim().email(),
  allowedDomains: z.array(z.string().trim().min(1).max(255)).max(20).optional().default([]),
  redirectUrl: z.string().trim().url().optional().or(z.literal("")),
  turnstileEnabled: z.boolean().optional().default(true),
  honeypotEnabled: z.boolean().optional().default(true),
  aiTriageEnabled: z.boolean().optional().default(false),
});

export const formFieldSchema = z.object({
  id: z.string().min(1).max(64),
  type: z.enum(["text", "email", "tel", "textarea", "select", "checkbox"]),
  label: z.string().trim().min(1).max(120),
  name: z.string().trim().min(1).max(64),
  placeholder: z.string().max(200).optional().default(""),
  required: z.boolean().optional().default(false),
  options: z.array(z.string().trim().min(1).max(100)).optional().default([]),
});

export type FormField = z.infer<typeof formFieldSchema>;

export const routingRuleSchema = z.object({
  id: z.string().min(1).max(64),
  field: z.string().trim().min(1).max(64),
  operator: z.enum(["contains", "equals", "starts_with", "exists"]),
  value: z.string().max(200).optional().default(""),
  action: z.enum(["route_email", "mark_spam", "send_slack", "send_discord", "tag_urgent"]),
  target: z.string().trim().max(255).optional().default(""),
});

export type RoutingRule = z.infer<typeof routingRuleSchema>;

export const updateFormSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  notifyEmail: z.string().trim().email().optional(),
  extraRecipients: z.array(z.string().trim().email()).max(20).optional(),
  ccEmails: z.array(z.string().trim().email()).max(20).optional(),
  retentionDaysOverride: z.number().int().min(1).max(3650).nullable().optional(),
  allowedDomains: z.array(z.string().trim().min(1).max(255)).max(20).optional(),
  redirectUrl: z.string().trim().url().optional().or(z.literal("")),
  fields: z.array(formFieldSchema).max(50).optional(),
  customHoneypotField: z.string().trim().max(64).nullable().optional(),
  blockedKeywords: z.array(z.string().trim().min(1).max(100)).max(100).optional(),
  routingRules: z.array(routingRuleSchema).max(25).optional(),
  turnstileEnabled: z.boolean().optional(),
  captchaProvider: z.enum(["turnstile", "hcaptcha", "recaptcha"]).optional(),
  turnstileSecret: z.string().trim().max(200).optional().or(z.literal("")).nullable(),
  honeypotEnabled: z.boolean().optional(),
  aiTriageEnabled: z.boolean().optional(),
  autoresponderEnabled: z.boolean().optional(),
  autoresponderSubject: z.string().trim().max(200).optional().nullable(),
  autoresponderBody: z.string().trim().max(5000).optional().nullable(),
  slackWebhookUrl: z.string().trim().url().optional().or(z.literal("")).nullable(),
  discordWebhookUrl: z.string().trim().url().optional().or(z.literal("")).nullable(),
  telegramBotToken: z.string().trim().max(200).optional().or(z.literal("")).nullable(),
  telegramChatId: z.string().trim().max(100).optional().or(z.literal("")).nullable(),
  notionApiKey: z.string().trim().max(250).optional().or(z.literal("")).nullable(),
  notionDatabaseId: z.string().trim().max(120).optional().or(z.literal("")).nullable(),
  thankYouTitle: z.string().trim().max(120).optional().nullable(),
  thankYouMessage: z.string().trim().max(500).optional().nullable(),
  brandColor: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, "Must be a 6-digit hex color")
    .optional()
    .nullable(),
  hideBranding: z.boolean().optional(),
});

export const inviteTeamMemberSchema = z.object({
  email: z.string().trim().email(),
  role: z.enum(["admin", "editor", "viewer"]).default("editor"),
});

export const createWebhookSchema = z.object({
  url: z.string().trim().url(),
  events: z
    .array(z.enum(["submission.created", "submission.spam"]))
    .min(1)
    .default(["submission.created"]),
});

export const billingPlanSchema = z.object({
  plan: z.enum(["pro", "ai", "agency"]),
  interval: z.enum(["monthly", "yearly"]).default("monthly"),
});

export const createApiKeySchema = z.object({
  name: z.string().trim().min(1).max(80),
});

export const signupSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email(),
  password: z.string().min(8).max(128),
  workspaceName: z.string().trim().min(1).max(120).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1).max(128),
});

export const updateSubmissionStatusSchema = z.object({
  status: z.enum(SUBMISSION_STATUSES).optional(),
  starred: z.boolean().optional(),
  internalNote: z.string().max(4000).nullable().optional(),
});

export interface ParsedSubmission {
  accessKey: string;
  subject: string | null;
  fromName: string | null;
  replyToEmail: string | null;
  redirectUrl: string | null;
  honeypotTriggered: boolean;
  turnstileToken: string | null;
  hcaptchaToken: string | null;
  recaptchaToken: string | null;
  formLoadedAtMs: number | null;
  data: Record<string, unknown>;
}

/**
 * Normalizes HTML form data, multipart payloads, or JSON bodies into a uniform shape
 * compatible with Web3Forms field names (`access_key`, `botcheck`, `from_name`, `redirect`, etc.).
 */
export function parseSubmissionPayload(
  raw: Record<string, unknown>,
  accessKeyOverride?: string
): ParsedSubmission {
  const getString = (key: string): string | null => {
    const val = raw[key];
    if (typeof val === "string" && val.trim().length > 0) return val.trim();
    return null;
  };

  const accessKey = accessKeyOverride?.trim() || getString("access_key") || "";
  const subject = getString("subject");
  const fromName = getString("from_name");
  const redirectUrl = getString("redirect");
  const replyToEmail =
    getString("replyto") || getString("email") || getString("Email") || null;

  const botcheckRaw = raw["botcheck"] ?? raw["_gotcha"];
  const honeypotTriggered =
    typeof botcheckRaw === "boolean"
      ? botcheckRaw
      : typeof botcheckRaw === "string" && botcheckRaw.trim().length > 0;

  const turnstileToken = getString("cf-turnstile-response");
  const hcaptchaToken = getString("h-captcha-response");
  const recaptchaToken = getString("g-recaptcha-response");
  const loadedAtStr = getString("_form_loaded_at");
  const formLoadedAtMs = loadedAtStr && /^\d+$/.test(loadedAtStr) ? Number(loadedAtStr) : null;

  const DANGEROUS_KEYS = new Set(["__proto__", "constructor", "prototype"]);
  const data: Record<string, unknown> = {};
  let fieldCount = 0;
  for (const [key, value] of Object.entries(raw)) {
    if (RESERVED_FIELDS.has(key) || DANGEROUS_KEYS.has(key)) continue;
    if (fieldCount >= 100) break;
    data[key] = typeof value === "string" ? value.slice(0, 10_000) : value;
    fieldCount += 1;
  }

  return {
    accessKey,
    subject,
    fromName,
    replyToEmail,
    redirectUrl,
    honeypotTriggered,
    turnstileToken,
    hcaptchaToken,
    recaptchaToken,
    formLoadedAtMs,
    data,
  };
}
