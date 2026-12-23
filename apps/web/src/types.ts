import type { AiIntent, FormField, RoutingRule, SubmissionStatus } from "@getformkit/shared";

export interface FormItem {
  id: string;
  name: string;
  accessKey: string;
  notifyEmail: string;
  recipientVerified?: boolean;
  maxEmailsPerHour?: number;
  allowedDomains: string[];
  redirectUrl: string;
  fields?: FormField[];
  honeypotEnabled: boolean;
  turnstileEnabled: boolean;
  captchaProvider?: "turnstile" | "hcaptcha" | "recaptcha";
  turnstileSecret?: string;
  hasTurnstileSecret?: boolean;
  aiTriageEnabled: boolean;
  thankYouTitle?: string;
  thankYouMessage?: string;
  brandColor?: string;
  hideBranding?: boolean;
  autoresponderEnabled?: boolean;
  autoresponderSubject?: string;
  autoresponderBody?: string;
  slackWebhookUrl?: string;
  discordWebhookUrl?: string;
  telegramChatId?: string;
  telegramBotToken?: string;
  hasTelegramToken?: boolean;
  notionDatabaseId?: string;
  notionApiKey?: string;
  hasNotionKey?: boolean;
  extraRecipients?: string[];
  ccEmails?: string[];
  blockedKeywords?: string[];
  customHoneypotField?: string;
  retentionDaysOverride?: number | null;
  routingRules?: RoutingRule[];
  submissionCount: number;
  spamBlockedCount: number;
  createdAt: string;
}

export interface BillingStatus {
  workspaceId?: string;
  plan: "free" | "pro" | "ai" | "agency";
  limits: {
    name: string;
    priceMonthlyUsd: number;
    submissionsPerMonth: number;
    retentionDays: number;
    maxForms: number;
    maxWebhooks: number;
    maxRecipients: number;
    fileUploads: boolean;
    autoresponder: boolean;
    aiTriage: boolean;
    whiteLabelPortal: boolean;
  };
  periodKey: string;
  usage: {
    submissions: number;
    spamBlocked: number;
  };
  billingEnabled: boolean;
  hasSubscription: boolean;
  /** The subscription is on hold or paused */
  paymentIssue: boolean;
}

export interface ApiKeyItem {
  id: string;
  name: string;
  keyPrefix: string;
  lastUsedAt: string | null;
  createdAt: string;
}

export interface WebhookEndpointItem {
  id: string;
  formId: string;
  url: string;
  events: string[];
  active: boolean;
  createdAt: string;
}

export interface AnalyticsOverview {
  totals: {
    forms: number;
    submissions: number;
    inbox: number;
    spamBlocked: number;
    starred: number;
  };
  byDay: Array<{ date: string; count: number }>;
  topCountries: Array<{ label: string; count: number }>;
  topUtmSources: Array<{ label: string; count: number }>;
  devices: Array<{ label: string; count: number }>;
}

export interface TeamMemberItem {
  id: string;
  email: string;
  role: "admin" | "editor" | "viewer" | "owner";
  status: "active" | "invited";
  inviteUrl?: string;
  createdAt: string;
}

export interface SubmissionItem {
  id: string;
  formId: string;
  formName: string;
  status: SubmissionStatus;
  starred?: boolean;
  internalNote?: string | null;
  subject: string;
  fromName: string;
  replyToEmail: string;
  data: Record<string, unknown>;
  spamScore: number;
  spamReason: string | null;
  emailHash?: string | null;
  contentHash?: string | null;
  aiIntent: AiIntent | null;
  aiUrgency: number | null;
  aiSummary: string | null;
  aiReplyDraft: string | null;
  utmSource?: string | null;
  utmMedium?: string | null;
  utmCampaign?: string | null;
  country?: string | null;
  device?: string | null;
  emailStatus: "pending" | "sent" | "skipped" | "failed";
  createdAt: string;
}

export interface WebhookDeliveryItem {
  id: string;
  endpointUrl: string;
  event: string;
  submissionId: string;
  status: "pending" | "success" | "failed";
  httpStatus: number | null;
  attemptCount: number;
  lastAttemptAt: string;
  responsePreview: string;
}

export const INITIAL_FORMS: FormItem[] = [
  {
    id: "form_1",
    name: "Marketing Site Contact",
    accessKey: "7f4e9b12-8d3a-4c6f-a1b2-5e9d3f7c2a11",
    notifyEmail: "sales@acme.dev",
    allowedDomains: ["acme.dev", "localhost"],
    redirectUrl: "https://acme.dev/thanks",
    honeypotEnabled: true,
    turnstileEnabled: true,
    aiTriageEnabled: true,
    submissionCount: 342,
    spamBlockedCount: 89,
    createdAt: "2026-11-04",
  },
  {
    id: "form_2",
    name: "Agency Client — Studio Nova",
    accessKey: "2c9a1d55-4b8e-4f10-9e3c-8a7b6d5e4f33",
    notifyEmail: "hello@studionova.co",
    allowedDomains: ["studionova.co"],
    redirectUrl: "",
    honeypotEnabled: true,
    turnstileEnabled: true,
    aiTriageEnabled: true,
    submissionCount: 118,
    spamBlockedCount: 24,
    createdAt: "2026-11-21",
  },
  {
    id: "form_3",
    name: "Docs Feedback Widget",
    accessKey: "9e1b3c77-2a4d-4e88-8b5f-1d2c3b4a5f66",
    notifyEmail: "support@acme.dev",
    allowedDomains: ["docs.acme.dev"],
    redirectUrl: "",
    honeypotEnabled: true,
    turnstileEnabled: false,
    aiTriageEnabled: false,
    submissionCount: 64,
    spamBlockedCount: 11,
    createdAt: "2026-12-03",
  },
];

export const INITIAL_SUBMISSIONS: SubmissionItem[] = [
  {
    id: "sub_901",
    formId: "form_1",
    formName: "Marketing Site Contact",
    status: "inbox",
    subject: "Migration from Web3Forms — 18 client sites",
    fromName: "Rohan Mehta",
    replyToEmail: "rohan@pixelcraft.in",
    data: {
      company: "PixelCraft Agency",
      sites: "18 active Astro & Next.js sites",
      budget: "$59/mo Agency plan",
      message:
        "We want white-label client inbox links and AI spam filtering without making visitors solve hCaptcha puzzles. Do you support custom DKIM domains for autoresponders?",
    },
    spamScore: 4,
    spamReason: null,
    aiIntent: "lead",
    aiUrgency: 9,
    aiSummary: "Agency looking to migrate 18 sites onto the $59/mo Agency plan; asking about custom DKIM.",
    aiReplyDraft:
      "Hi Rohan,\n\nThanks for reaching out! Yes — GetFormKit is built specifically for agencies migrating from Web3Forms. You can switch your 18 sites with a 1-line endpoint change (all field names like access_key, subject, and botcheck stay compatible).\n\nCustom sending domains (SPF/DKIM) and white-label client magic-link portals are both included on the Agency plan. Happy to set up a migration checklist or hop on a quick call this week!\n\nBest,\nGetFormKit Team",
    emailStatus: "sent",
    createdAt: "2026-12-19T05:54:00Z",
  },
  {
    id: "sub_902",
    formId: "form_1",
    formName: "Marketing Site Contact",
    status: "inbox",
    subject: "Webhook signature verification question",
    fromName: "Elena Park",
    replyToEmail: "elena@northstar.io",
    data: {
      company: "Northstar Labs",
      message:
        "Quick question: which header contains the HMAC timestamp and signature so we can verify webhooks in our Cloudflare Worker?",
    },
    spamScore: 2,
    spamReason: null,
    aiIntent: "support",
    aiUrgency: 6,
    aiSummary: "Developer asking which HTTP headers carry the HMAC timestamp and signature.",
    aiReplyDraft:
      "Hi Elena,\n\nEvery webhook includes:\n- x-getformkit-timestamp (Unix seconds)\n- x-getformkit-signature (v1=<hmac_sha256_hex>)\n\nCompute HMAC-SHA256 over `${timestamp}.${rawBody}` using your whsec_ signing secret. Let me know if you'd like a Workers snippet!\n\nBest,\nGetFormKit Team",
    emailStatus: "sent",
    createdAt: "2026-12-19T04:12:00Z",
  },
  {
    id: "sub_903",
    formId: "form_2",
    formName: "Agency Client — Studio Nova",
    status: "inbox",
    subject: "Brand redesign inquiry for Q1 launch",
    fromName: "Marcus Cole",
    replyToEmail: "marcus@veloce.co",
    data: {
      timeline: "January 2027",
      budget: "$12k–$18k",
      message: "Loved your portfolio. Looking to redesign our SaaS marketing site and Webflow -> Astro migration.",
    },
    spamScore: 6,
    spamReason: null,
    aiIntent: "lead",
    aiUrgency: 8,
    aiSummary: "High-budget ($12k–$18k) SaaS redesign & Astro migration lead targeting January launch.",
    aiReplyDraft:
      "Hi Marcus,\n\nThanks for getting in touch! January is a great window for a SaaS redesign + Astro migration. Are you available Thursday for a 20-minute scoping call?\n\nBest,\nStudio Nova",
    emailStatus: "sent",
    createdAt: "2026-12-18T19:40:00Z",
  },
  {
    id: "sub_904",
    formId: "form_1",
    formName: "Marketing Site Contact",
    status: "spam",
    subject: "Rank #1 on Google with backlinks!",
    fromName: "SEO Growth Desk",
    replyToEmail: "promo@backlinkblast.biz",
    data: {
      message:
        "We offer cheap SEO services, guest post packages, and guaranteed traffic. Contact us on WhatsApp +1-555-0192. https://a.example https://b.example https://c.example",
    },
    spamScore: 96,
    spamReason: "Spam keywords: seo services, guest post, backlinks, whatsapp +, rank #1 on google, guaranteed traffic; Excessive links (3)",
    aiIntent: "spam",
    aiUrgency: 1,
    aiSummary: "Cold SEO/backlink outreach with excessive links; blocked automatically.",
    aiReplyDraft: null,
    emailStatus: "skipped",
    createdAt: "2026-12-18T17:15:00Z",
  },
];

export const INITIAL_WEBHOOK_DELIVERIES: WebhookDeliveryItem[] = [
  {
    id: "whd_1",
    endpointUrl: "https://hooks.acme.dev/leads",
    event: "submission.created",
    submissionId: "sub_901",
    status: "success",
    httpStatus: 200,
    attemptCount: 1,
    lastAttemptAt: "2026-12-19T05:54:02Z",
    responsePreview: '{"received":true}',
  },
  {
    id: "whd_2",
    endpointUrl: "https://crm.northstar-sync.io/ingest",
    event: "submission.created",
    submissionId: "sub_902",
    status: "failed",
    httpStatus: 502,
    attemptCount: 3,
    lastAttemptAt: "2026-12-19T04:42:10Z",
    responsePreview: "Bad Gateway: upstream timeout after 10000ms",
  },
  {
    id: "whd_3",
    endpointUrl: "https://hooks.studionova.co/slack",
    event: "submission.created",
    submissionId: "sub_903",
    status: "success",
    httpStatus: 200,
    attemptCount: 1,
    lastAttemptAt: "2026-12-18T19:40:01Z",
    responsePreview: "ok",
  },
];
