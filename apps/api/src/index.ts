import { Hono } from "hono";
import { cors } from "hono/cors";
import { and, desc, eq, gte, lte, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import * as schema from "@getformkit/db/schema";
import {
  PLAN_LIMITS,
  type PlanId,
  type RoutingRule,
  createFormSchema,
  createWebhookSchema,
  inviteTeamMemberSchema,
  loginSchema,
  parseSubmissionPayload,
  signupSchema,
  SIGNUPS_OPEN,
  updateFormSchema,
  updateSubmissionStatusSchema,
} from "@getformkit/shared";
import type { Env } from "./env.js";
import {
  currentPeriodKey,
  generateId,
  generatePrefixedToken,
  hashPassword,
  sha256Hex,
  verifyPassword,
} from "./lib/crypto.js";
import {
  interpolateTemplate,
  renderAutoresponderEmail,
  renderSubmissionEmail,
  sendEmail,
} from "./lib/email.js";
import {
  evaluateHeuristicSpam,
  runAiTriage,
  verifyHCaptcha,
  verifyRecaptchaV3,
  verifyTurnstile,
} from "./lib/spam.js";
import { deliverWebhookAttempt, type WebhookPayload } from "./lib/webhooks.js";
import { mapPaddlePriceToPlan, verifyPaddleSignature } from "./lib/billing.js";
import {
  sendDiscordAlert,
  sendNotionPage,
  sendSlackAlert,
  sendTelegramAlert,
  submissionsToCsv,
} from "./lib/integrations.js";
import {
  checkRateLimit,
  getClientIp,
  isAllowedUploadFilename,
  isSafeExternalUrl,
  isSafeRedirectUrl,
  sanitizeHeaderValue,
} from "./lib/security.js";
import {
  checkSharedSpamReputation,
  extractEmailDomain,
  getSubmissionTimeline,
  hashClientIp,
  hashContactEmail,
  hashSubmissionContent,
  isDisposableEmail,
  logSubmissionEvent,
  recordSpamFingerprints,
} from "./lib/reputation.js";
import { evaluateRoutingRules, findBlockedKeyword } from "./lib/rules.js";
import {
  buildAnalyticsOverview,
  extractAttribution,
  handleMcpRequest,
  renderThankYouHtml,
  type JsonRpcRequest,
} from "./lib/mcp.js";

const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB per file
const MAX_REQUEST_BYTES = 20 * 1024 * 1024; // 20 MB total request cap

const app = new Hono<{ Bindings: Env }>();

// Baseline security headers on every response
app.use("*", async (c, next) => {
  await next();
  c.header("X-Content-Type-Options", "nosniff");
  c.header("X-Frame-Options", "DENY");
  c.header("Referrer-Policy", "strict-origin-when-cross-origin");
  c.header("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  c.header("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  c.header("Cross-Origin-Resource-Policy", "cross-origin");
});

// Per-IP rate limiting (defense-in-depth alongside Cloudflare WAF rules)
function rateLimit(prefix: string, maxRequests: number, windowMs: number) {
  return async (
    c: import("hono").Context<{ Bindings: Env }>,
    next: import("hono").Next
  ) => {
    const ip = getClientIp(c.req.raw);
    const result = checkRateLimit(`${prefix}:${ip}`, maxRequests, windowMs);
    c.header("X-RateLimit-Remaining", String(result.remaining));
    if (!result.allowed) {
      c.header("Retry-After", String(result.retryAfterSeconds));
      return c.json(
        {
          success: false,
          error: "Too many requests. Please slow down and try again shortly.",
        },
        429
      );
    }
    await next();
  };
}

app.use("/submit*", rateLimit("submit", 20, 60_000));
app.use("/auth/signup", rateLimit("auth", 10, 15 * 60_000));
app.use("/auth/login", rateLimit("auth", 10, 15 * 60_000));
app.use("/auth/request-reset", rateLimit("auth", 10, 15 * 60_000));
app.use("/auth/reset-password", rateLimit("auth", 10, 15 * 60_000));
app.use("/portal/*", rateLimit("portal", 60, 60_000));
app.use("/public/*", rateLimit("public", 60, 60_000));

app.use(
  "/health",
  cors({
    origin: "*",
    allowMethods: ["GET", "OPTIONS"],
  })
);

app.use(
  "/auth/*",
  cors({
    origin: "*",
    allowMethods: ["GET", "POST", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(
  "/submit*",
  cors({
    origin: "*",
    allowMethods: ["POST", "OPTIONS"],
    allowHeaders: ["Content-Type", "Accept"],
  })
);

app.use(
  "/portal/*",
  cors({
    origin: "*",
    allowMethods: ["GET", "OPTIONS"],
  })
);

app.use(
  "/public/*",
  cors({
    origin: "*",
    allowMethods: ["GET", "OPTIONS"],
  })
);

app.use(
  "/v1/*",
  cors({
    origin: "*",
    allowMethods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization"],
  })
);

app.use("/mcp", rateLimit("mcp", 60, 60_000));
app.use(
  "/mcp",
  cors({
    origin: "*",
    allowMethods: ["POST", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization"],
  })
);

app.get("/health", (c) =>
  c.json({ ok: true, service: "getformkit-api", timestamp: new Date().toISOString() })
);

// ---------------------------------------------------------------------------
// Auth (<60s onboarding: signup creates User + Workspace + API Key + Session)
// ---------------------------------------------------------------------------

app.post("/auth/signup", async (c) => {
  if (!SIGNUPS_OPEN) {
    return c.json({ error: "Signups are coming soon." }, 403);
  }

  const parsed = signupSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ error: "Invalid signup details", details: parsed.error.flatten() }, 400);
  }

  const db = drizzle(c.env.DB, { schema });
  const email = parsed.data.email.toLowerCase();
  const existing = await db.query.users.findFirst({ where: eq(schema.users.email, email) });
  if (existing) {
    return c.json({ error: "An account with that email already exists." }, 409);
  }

  const nowMs = Date.now();
  const workspaceId = generateId();
  const userId = generateId();
  const slugBase = email.split("@")[0]?.replace(/[^a-z0-9]/gi, "-").toLowerCase() || "ws";
  const slug = `${slugBase}-${workspaceId.slice(0, 6)}`;
  const passwordHash = await hashPassword(parsed.data.password);

  await db.insert(schema.workspaces).values({
    id: workspaceId,
    name: parsed.data.workspaceName || `${parsed.data.name}'s Workspace`,
    slug,
    ownerEmail: email,
    plan: "free",
    suspended: false,
    createdAt: nowMs,
    updatedAt: nowMs,
  });

  await db.insert(schema.users).values({
    id: userId,
    email,
    name: parsed.data.name,
    passwordHash,
    workspaceId,
    emailVerified: false,
    createdAt: nowMs,
  });

  // Auto-provision an API key so developers can start calling /v1 immediately
  const rawApiKey = generatePrefixedToken("gfk_live", 20);
  await db.insert(schema.apiKeys).values({
    id: generateId(),
    workspaceId,
    name: "Default Key",
    keyPrefix: rawApiKey.slice(0, 12),
    keyHash: await sha256Hex(rawApiKey),
    createdAt: nowMs,
  });

  const sessionToken = generatePrefixedToken("gfs", 24);
  await db.insert(schema.sessions).values({
    id: generateId(),
    userId,
    workspaceId,
    tokenHash: await sha256Hex(sessionToken),
    expiresAt: nowMs + SESSION_TTL_MS,
    createdAt: nowMs,
  });

  return c.json(
    {
      token: sessionToken,
      apiKey: rawApiKey,
      user: { id: userId, email, name: parsed.data.name, emailVerified: false },
      workspace: { id: workspaceId, name: parsed.data.workspaceName || `${parsed.data.name}'s Workspace`, plan: "free" },
    },
    201
  );
});

app.post("/auth/login", async (c) => {
  const parsed = loginSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ error: "Invalid email or password" }, 400);
  }

  const db = drizzle(c.env.DB, { schema });
  const email = parsed.data.email.toLowerCase();
  const user = await db.query.users.findFirst({ where: eq(schema.users.email, email) });
  if (!user) {
    return c.json({ error: "Invalid email or password" }, 401);
  }

  const valid = await verifyPassword(parsed.data.password, user.passwordHash);
  if (!valid) {
    return c.json({ error: "Invalid email or password" }, 401);
  }

  const workspace = await db.query.workspaces.findFirst({
    where: eq(schema.workspaces.id, user.workspaceId),
  });
  if (!workspace || workspace.suspended) {
    return c.json({ error: "Workspace is suspended. Contact abuse@getformkit.com." }, 403);
  }

  const nowMs = Date.now();
  const sessionToken = generatePrefixedToken("gfs", 24);
  await db.insert(schema.sessions).values({
    id: generateId(),
    userId: user.id,
    workspaceId: workspace.id,
    tokenHash: await sha256Hex(sessionToken),
    expiresAt: nowMs + SESSION_TTL_MS,
    createdAt: nowMs,
  });

  return c.json({
    token: sessionToken,
    user: { id: user.id, email: user.email, name: user.name, emailVerified: user.emailVerified },
    workspace: { id: workspace.id, name: workspace.name, plan: workspace.plan },
  });
});

app.post("/auth/logout", async (c) => {
  const authHeader = c.req.header("authorization") || "";
  if (authHeader.startsWith("Bearer gfs_")) {
    const token = authHeader.slice(7).trim();
    const db = drizzle(c.env.DB, { schema });
    await db.delete(schema.sessions).where(eq(schema.sessions.tokenHash, await sha256Hex(token)));
  }
  return c.json({ ok: true });
});

app.get("/auth/me", async (c) => {
  const auth = await requireAuth(c);
  if (!auth) return c.json({ error: "Unauthorized" }, 401);

  const db = drizzle(c.env.DB, { schema });
  const workspace = await db.query.workspaces.findFirst({
    where: eq(schema.workspaces.id, auth.workspaceId),
  });
  if (!workspace) return c.json({ error: "Workspace not found" }, 404);

  const user = auth.userId
    ? await db.query.users.findFirst({ where: eq(schema.users.id, auth.userId) })
    : null;

  return c.json({
    authType: auth.type,
    user: user
      ? { id: user.id, email: user.email, name: user.name, emailVerified: user.emailVerified }
      : null,
    workspace: {
      id: workspace.id,
      name: workspace.name,
      plan: workspace.plan,
      suspended: workspace.suspended,
    },
  });
});

// ---------------------------------------------------------------------------
// Unified Auth Helper (accepts either Session token `gfs_...` or API Key)
// ---------------------------------------------------------------------------

async function requireAuth(
  c: import("hono").Context<{ Bindings: Env }>
): Promise<{ type: "session" | "api_key"; workspaceId: string; userId: string | null } | null> {
  const authHeader = c.req.header("authorization") || "";
  if (!authHeader.startsWith("Bearer ")) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;

  const db = drizzle(c.env.DB, { schema });
  const tokenHash = await sha256Hex(token);

  if (token.startsWith("gfs_")) {
    const session = await db.query.sessions.findFirst({
      where: eq(schema.sessions.tokenHash, tokenHash),
    });
    if (!session || session.expiresAt < Date.now()) return null;
    return { type: "session", workspaceId: session.workspaceId, userId: session.userId };
  }

  const keyRecord = await db.query.apiKeys.findFirst({
    where: eq(schema.apiKeys.keyHash, tokenHash),
  });
  if (!keyRecord) return null;

  c.executionCtx.waitUntil(
    db
      .update(schema.apiKeys)
      .set({ lastUsedAt: Date.now() })
      .where(eq(schema.apiKeys.id, keyRecord.id))
  );

  return { type: "api_key", workspaceId: keyRecord.workspaceId, userId: null };
}

// ---------------------------------------------------------------------------
// Public Form Ingest Endpoint (Web3Forms drop-in compatible)
// ---------------------------------------------------------------------------

async function handleSubmit(
  c: import("hono").Context<{ Bindings: Env }>,
  accessKeyOverride?: string
) {
  const contentLength = Number(c.req.header("content-length") || "0");
  if (contentLength > MAX_REQUEST_BYTES) {
    return c.json({ success: false, message: "Request payload too large (max 20 MB)." }, 413);
  }

  const db = drizzle(c.env.DB, { schema });
  const contentType = (c.req.header("content-type") || "").toLowerCase();
  const acceptHeader = (c.req.header("accept") || "").toLowerCase();
  const wantsJson =
    acceptHeader.includes("application/json") || contentType.includes("application/json");

  let raw: Record<string, unknown> = {};
  const pendingFiles: Array<{ field: string; file: File; safeName: string }> = [];
  try {
    if (contentType.includes("application/json")) {
      const json = await c.req.json();
      if (!json || typeof json !== "object" || Array.isArray(json)) {
        return c.json({ success: false, message: "JSON body must be an object." }, 400);
      }
      raw = json as Record<string, unknown>;
    } else if (
      contentType.includes("application/x-www-form-urlencoded") ||
      contentType.includes("multipart/form-data")
    ) {
      const formData = await c.req.formData();
      for (const [key, value] of formData.entries()) {
        if (typeof value === "string") {
          raw[key] = value;
        } else {
          if (value.size > MAX_UPLOAD_BYTES) {
            return c.json({ success: false, message: `File ${value.name} exceeds 10 MB limit.` }, 413);
          }
          const safeName = value.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120) || "upload.bin";
          if (!isAllowedUploadFilename(safeName)) {
            return c.json(
              { success: false, message: `File type not allowed for security reasons: ${safeName}` },
              400
            );
          }
          pendingFiles.push({ field: key, file: value, safeName });
          raw[key] = { filename: safeName, size: value.size, type: value.type };
        }
      }
    } else {
      return c.json({ success: false, message: "Unsupported Content-Type." }, 415);
    }
  } catch {
    return c.json({ success: false, message: "Invalid request payload." }, 400);
  }

  const parsed = parseSubmissionPayload(raw, accessKeyOverride);
  if (!parsed.accessKey) {
    return c.json({ success: false, message: "Missing required access_key." }, 400);
  }

  const form = await db.query.forms.findFirst({
    where: eq(schema.forms.accessKey, parsed.accessKey),
  });
  if (!form) {
    return c.json({ success: false, message: "Invalid access_key." }, 404);
  }

  const workspace = await db.query.workspaces.findFirst({
    where: eq(schema.workspaces.id, form.workspaceId),
  });
  if (!workspace) {
    return c.json({ success: false, message: "Workspace not found." }, 404);
  }

  // Anti-abuse: block suspended workspaces immediately
  if (workspace.suspended) {
    return c.json({ success: false, message: "Form endpoint is suspended." }, 403);
  }

  // Idempotency key deduplication (prevents duplicate leads on double-click / network retry)
  const rawIdempotencyKey =
    c.req.header("idempotency-key")?.trim() ||
    (typeof raw["idempotency_key"] === "string" ? raw["idempotency_key"].trim() : "") ||
    null;
  const idempotencyKey = rawIdempotencyKey ? rawIdempotencyKey.slice(0, 128) : null;
  if (idempotencyKey) {
    const duplicate = await db.query.submissions.findFirst({
      where: and(
        eq(schema.submissions.formId, form.id),
        eq(schema.submissions.idempotencyKey, idempotencyKey)
      ),
    });
    if (duplicate) {
      c.executionCtx.waitUntil(
        logSubmissionEvent({
          db,
          submissionId: duplicate.id,
          stage: "idempotency_hit",
          status: "ok",
          detail: "Duplicate request deduplicated safely.",
        })
      );
      return c.json(
        {
          success: true,
          deduplicated: true,
          id: duplicate.id,
          message: "Submission already received (idempotent replay).",
        },
        200
      );
    }
  }

  // Domain allowlist check
  const origin = c.req.header("origin") || c.req.header("referer") || null;
  const allowedDomains = JSON.parse(form.allowedDomainsJson || "[]") as string[];
  if (allowedDomains.length > 0 && origin) {
    try {
      const hostname = new URL(origin).hostname.toLowerCase();
      const allowed = allowedDomains.some(
        (d) => hostname === d.toLowerCase() || hostname.endsWith(`.${d.toLowerCase()}`)
      );
      if (!allowed) {
        return c.json({ success: false, message: "Origin domain is not allowed for this form." }, 403);
      }
    } catch {
      return c.json({ success: false, message: "Invalid Origin header." }, 403);
    }
  }

  // Monthly submission quota check
  const planId = (workspace.plan in PLAN_LIMITS ? workspace.plan : "free") as PlanId;
  const limits = PLAN_LIMITS[planId];
  const periodKey = currentPeriodKey();
  const usage = await db.query.usageCounters.findFirst({
    where: and(
      eq(schema.usageCounters.workspaceId, workspace.id),
      eq(schema.usageCounters.periodKey, periodKey)
    ),
  });

  if ((usage?.submissionCount ?? 0) >= limits.submissionsPerMonth) {
    return c.json(
      { success: false, message: "Monthly submission quota reached. Please upgrade your plan." },
      429
    );
  }

  const ipAddress = c.req.header("cf-connecting-ip") || null;
  const userAgent = c.req.header("user-agent") || null;

  // Turnstile / hCaptcha / Google reCAPTCHA v3 verification
  const turnstileSecret = form.turnstileSecretEncrypted || c.env.TURNSTILE_SECRET_KEY;
  if (form.turnstileEnabled && turnstileSecret) {
    if (!parsed.turnstileToken) {
      return c.json({ success: false, message: "Missing Turnstile verification token." }, 400);
    }
    const ok = await verifyTurnstile(turnstileSecret, parsed.turnstileToken, ipAddress);
    if (!ok) {
      return c.json({ success: false, message: "Spam verification failed." }, 403);
    }
  } else if (parsed.hcaptchaToken && c.env.HCAPTCHA_SECRET_KEY) {
    const ok = await verifyHCaptcha(c.env.HCAPTCHA_SECRET_KEY, parsed.hcaptchaToken, ipAddress);
    if (!ok) {
      return c.json({ success: false, message: "hCaptcha verification failed." }, 403);
    }
  } else if (parsed.recaptchaToken && c.env.RECAPTCHA_SECRET_KEY) {
    const result = await verifyRecaptchaV3(c.env.RECAPTCHA_SECRET_KEY, parsed.recaptchaToken, ipAddress);
    if (!result.ok) {
      return c.json({ success: false, message: "reCAPTCHA verification failed." }, 403);
    }
  }

  // Custom per-form honeypot field support
  const customHpVal = form.customHoneypotField ? raw[form.customHoneypotField] : undefined;
  const customHpTriggered =
    typeof customHpVal === "boolean"
      ? customHpVal
      : typeof customHpVal === "string" && customHpVal.trim().length > 0;

  // Heuristic spam defense (zero-cost, runs on every tier)
  let triage = evaluateHeuristicSpam({
    honeypotTriggered: form.honeypotEnabled && (parsed.honeypotTriggered || customHpTriggered),
    formLoadedAtMs: parsed.formLoadedAtMs,
    subject: parsed.subject,
    data: parsed.data,
  });

  // Custom per-form blocked keywords
  const blockedKeywords = JSON.parse(form.blockedKeywordsJson || "[]") as string[];
  const matchedKeyword = findBlockedKeyword(blockedKeywords, parsed.subject, parsed.data);
  if (matchedKeyword) {
    triage = {
      ...triage,
      spamScore: 100,
      isSpam: true,
      spamReason: [triage.spamReason, `Blocked keyword: "${matchedKeyword}"`].filter(Boolean).join("; "),
      aiIntent: "spam",
    };
  }

  // Per-form Rules Engine (if/then routing, urgent tagging, spam blocking)
  const routingRules = JSON.parse(form.routingRulesJson || "[]") as RoutingRule[];
  const ruleResult = evaluateRoutingRules(routingRules, {
    subject: parsed.subject,
    email: parsed.replyToEmail,
    fromName: parsed.fromName,
    data: parsed.data,
  });
  if (ruleResult.forceSpam) {
    triage = {
      ...triage,
      spamScore: 100,
      isSpam: true,
      spamReason: [triage.spamReason, ruleResult.spamReason].filter(Boolean).join("; "),
      aiIntent: "spam",
    };
  }
  if (ruleResult.forceUrgent) {
    triage = { ...triage, aiUrgency: 10 };
  }

  // Privacy-safe SHA-256 hashes (one-way; zero raw PII shared across tenants)
  const ipHash = await hashClientIp(ipAddress);
  const emailHash = await hashContactEmail(parsed.replyToEmail);
  const contentHash = await hashSubmissionContent(parsed.subject, parsed.data);
  const emailDomain = extractEmailDomain(parsed.replyToEmail);
  const domainHash = emailDomain ? await sha256Hex(`domain:${emailDomain}`) : null;

  // Disposable / burner email check
  if (isDisposableEmail(parsed.replyToEmail)) {
    triage = {
      ...triage,
      spamScore: Math.min(100, triage.spamScore + 50),
      spamReason: [triage.spamReason, "Disposable email domain"].filter(Boolean).join("; "),
      isSpam: triage.spamScore + 50 >= 70,
    };
  }

  // Cross-site shared spam reputation lookup (hashes only)
  const rep = await checkSharedSpamReputation({ db, ipHash, contentHash, domainHash });
  if (rep.bonusScore > 0) {
    const combined = Math.min(100, triage.spamScore + rep.bonusScore);
    triage = {
      ...triage,
      spamScore: combined,
      spamReason: [triage.spamReason, rep.reason].filter(Boolean).join("; "),
      isSpam: combined >= 70,
    };
  }

  // Optional AI semantic spam + lead triage
  if (!triage.isSpam && form.aiTriageEnabled && limits.aiTriage && c.env.GEMINI_API_KEY) {
    const aiResult = await runAiTriage({
      apiKey: c.env.GEMINI_API_KEY,
      subject: parsed.subject,
      fromName: parsed.fromName,
      replyToEmail: parsed.replyToEmail,
      data: parsed.data,
    });
    if (aiResult) {
      const mergedScore = Math.max(triage.spamScore, aiResult.spamScore ?? 0);
      triage = {
        ...triage,
        ...aiResult,
        spamScore: mergedScore,
        isSpam: mergedScore >= 70 || aiResult.aiIntent === "spam",
      };
    }
  }

  const submissionId = generateId();
  const nowMs = Date.now();
  const status = triage.isSpam ? "spam" : "inbox";

  // Store uploaded files in Cloudflare R2 when bucket is bound & plan allows uploads
  if (pendingFiles.length > 0 && c.env.UPLOADS && limits.fileUploads && status === "inbox") {
    for (const item of pendingFiles) {
      const objectKey = `submissions/${workspace.id}/${submissionId}/${item.safeName}`;
      await c.env.UPLOADS.put(objectKey, await item.file.arrayBuffer(), {
        httpMetadata: { contentType: item.file.type || "application/octet-stream" },
      });
      parsed.data[item.field] = {
        filename: item.safeName,
        size: item.file.size,
        type: item.file.type,
        url: `/v1/files/${submissionId}/${item.safeName}`,
      };
    }
  }

  // Anti-abuse: check per-form hourly email cap & recipient verification before sending email
  let emailStatus: string = status === "spam" ? "skipped" : "pending";
  let shouldSendEmail = status === "inbox";

  if (shouldSendEmail && !form.recipientVerified) {
    emailStatus = "skipped_unverified";
    shouldSendEmail = false;
  }

  if (shouldSendEmail) {
    const recentSent = await db
      .select({ count: sql<number>`count(*)` })
      .from(schema.submissions)
      .where(
        and(
          eq(schema.submissions.formId, form.id),
          eq(schema.submissions.emailStatus, "sent"),
          gte(schema.submissions.createdAt, nowMs - HOUR_MS)
        )
      );
    const sentThisHour = Number(recentSent[0]?.count ?? 0);
    if (sentThisHour >= form.maxEmailsPerHour) {
      emailStatus = "rate_limited";
      shouldSendEmail = false;
    }
  }

  const safeSubject = sanitizeHeaderValue(parsed.subject);
  const safeFromName = sanitizeHeaderValue(parsed.fromName);
  const safeReplyTo = sanitizeHeaderValue(parsed.replyToEmail);
  const attribution = extractAttribution({
    rawPayload: raw,
    refererOrOrigin: c.req.header("referer") || origin,
    userAgent,
    countryHeader: c.req.header("cf-ipcountry") || null,
  });

  await db.insert(schema.submissions).values({
    id: submissionId,
    formId: form.id,
    workspaceId: workspace.id,
    status,
    starred: false,
    internalNote: null,
    subject: safeSubject,
    fromName: safeFromName,
    replyToEmail: safeReplyTo,
    payloadJson: JSON.stringify(parsed.data),
    spamScore: triage.spamScore,
    spamReason: triage.spamReason,
    aiIntent: triage.aiIntent,
    aiUrgency: triage.aiUrgency,
    aiSummary: triage.aiSummary,
    aiReplyDraft: triage.aiReplyDraft,
    ipAddress,
    ipHash,
    emailHash,
    contentHash,
    idempotencyKey,
    userAgent,
    origin,
    utmSource: attribution.utmSource,
    utmMedium: attribution.utmMedium,
    utmCampaign: attribution.utmCampaign,
    country: attribution.country,
    device: attribution.device,
    emailStatus,
    createdAt: nowMs,
  });

  // Update monthly usage counter
  await db
    .insert(schema.usageCounters)
    .values({
      workspaceId: workspace.id,
      periodKey,
      submissionCount: status === "inbox" ? 1 : 0,
      spamBlockedCount: status === "spam" ? 1 : 0,
      updatedAt: nowMs,
    })
    .onConflictDoUpdate({
      target: [schema.usageCounters.workspaceId, schema.usageCounters.periodKey],
      set: {
        submissionCount: sql`${schema.usageCounters.submissionCount} + ${status === "inbox" ? 1 : 0}`,
        spamBlockedCount: sql`${schema.usageCounters.spamBlockedCount} + ${status === "spam" ? 1 : 0}`,
        updatedAt: nowMs,
      },
    });

  const backgroundTasks: Promise<unknown>[] = [];

  // Record immutable lifecycle audit events
  backgroundTasks.push(
    logSubmissionEvent({
      db,
      submissionId,
      stage: "received",
      status: "ok",
      detail: `Accepted via ${contentType.split(";")[0] || "POST"}`,
    }).then(() =>
      logSubmissionEvent({
        db,
        submissionId,
        stage: "spam_scored",
        status: triage.isSpam ? "warn" : "ok",
        detail: `Score ${triage.spamScore}/100${triage.spamReason ? ` (${triage.spamReason})` : ""}`,
      })
    )
  );

  if (ruleResult.matchedRuleIds.length > 0) {
    backgroundTasks.push(
      logSubmissionEvent({
        db,
        submissionId,
        stage: "rules_matched",
        status: ruleResult.forceSpam ? "warn" : "ok",
        detail: `Matched rules: ${ruleResult.matchedRuleIds.join(", ")}`,
      })
    );
  }

  // Feed hashed fingerprints (never raw PII) back into cross-site spam reputation
  if (triage.isSpam) {
    backgroundTasks.push(
      recordSpamFingerprints({ db, ipHash, contentHash, domainHash, nowMs })
    );
  }

  if (shouldSendEmail) {
    const dynamicSubject = safeSubject
      ? interpolateTemplate(safeSubject, parsed.data)
      : null;
    const extraRecipients = JSON.parse(form.extraRecipientsJson || "[]") as string[];
    const ccEmails = JSON.parse(form.ccEmailsJson || "[]") as string[];
    const allRecipients = Array.from(
      new Set([form.notifyEmail, ...extraRecipients, ...ruleResult.extraEmails])
    ).slice(0, limits.maxRecipients);

    const emailContent = renderSubmissionEmail({
      formName: form.name,
      subject: sanitizeHeaderValue(dynamicSubject),
      fromName: safeFromName,
      replyToEmail: safeReplyTo,
      aiSummary: triage.aiSummary,
      aiIntent: triage.aiIntent,
      aiUrgency: triage.aiUrgency,
      brandColor: form.brandColor,
      hideBranding: form.hideBranding && limits.whiteLabelPortal,
      data: parsed.data,
    });

    backgroundTasks.push(
      sendEmail(c.env, {
        to: allRecipients,
        cc: ccEmails,
        replyTo: safeReplyTo,
        ...emailContent,
      }).then(async (result) => {
        await db
          .update(schema.submissions)
          .set({ emailStatus: result.status })
          .where(eq(schema.submissions.id, submissionId));
        await logSubmissionEvent({
          db,
          submissionId,
          stage: result.status === "sent" ? "email_sent" : result.status === "failed" ? "email_failed" : "email_skipped",
          status: result.status === "failed" ? "error" : result.status === "sent" ? "ok" : "warn",
          detail: result.provider ? `Delivered via ${result.provider}` : result.error || result.status,
        });
      })
    );

    // Optional Autoresponder confirmation email to the submitter (supports {{field}} variables)
    if (form.autoresponderEnabled && limits.autoresponder && parsed.replyToEmail) {
      const autoEmail = renderAutoresponderEmail({
        formName: form.name,
        customSubject: form.autoresponderSubject,
        customBody: form.autoresponderBody,
        fromName: safeFromName,
        data: parsed.data,
      });
      backgroundTasks.push(
        sendEmail(c.env, {
          to: safeReplyTo || parsed.replyToEmail,
          replyTo: form.notifyEmail,
          ...autoEmail,
        })
      );
    }
  }

  // Optional instant Slack / Discord / Telegram alerts for non-spam submissions
  if (status === "inbox") {
    const alertMsg = {
      formName: form.name,
      subject: parsed.subject,
      fromName: parsed.fromName,
      replyToEmail: parsed.replyToEmail,
      aiIntent: triage.aiIntent,
      aiUrgency: triage.aiUrgency,
      aiSummary: triage.aiSummary,
      data: parsed.data,
    };
    if (form.slackWebhookUrl) {
      backgroundTasks.push(sendSlackAlert(form.slackWebhookUrl, alertMsg));
    }
    if (form.discordWebhookUrl) {
      backgroundTasks.push(sendDiscordAlert(form.discordWebhookUrl, alertMsg));
    }
    if (form.telegramBotToken && form.telegramChatId) {
      backgroundTasks.push(
        sendTelegramAlert(form.telegramBotToken, form.telegramChatId, alertMsg)
      );
    }
    if (form.notionApiKey && form.notionDatabaseId) {
      backgroundTasks.push(
        sendNotionPage(form.notionApiKey, form.notionDatabaseId, alertMsg)
      );
    }
  }

  const eventName = status === "spam" ? "submission.spam" : "submission.created";
  const endpoints = await db.query.webhookEndpoints.findMany({
    where: and(
      eq(schema.webhookEndpoints.formId, form.id),
      eq(schema.webhookEndpoints.active, true)
    ),
  });

  for (const endpoint of endpoints) {
    const subscribedEvents = JSON.parse(endpoint.eventsJson || "[]") as string[];
    if (!subscribedEvents.includes(eventName)) continue;

    const deliveryId = generateId();
    await db.insert(schema.webhookDeliveries).values({
      id: deliveryId,
      webhookEndpointId: endpoint.id,
      submissionId,
      event: eventName,
      status: "pending",
      attemptCount: 0,
      createdAt: nowMs,
    });

    const payload: WebhookPayload = {
      id: submissionId,
      event: eventName,
      createdAt: new Date(nowMs).toISOString(),
      formId: form.id,
      data: {
        subject: parsed.subject,
        fromName: parsed.fromName,
        email: parsed.replyToEmail,
        spamScore: triage.spamScore,
        aiIntent: triage.aiIntent,
        aiUrgency: triage.aiUrgency,
        aiSummary: triage.aiSummary,
        fields: parsed.data,
      },
    };

    backgroundTasks.push(
      deliverWebhookAttempt({
        db,
        deliveryId,
        endpointUrl: endpoint.url,
        signingSecret: endpoint.signingSecret,
        payload,
        attemptCount: 0,
      })
    );
  }

  if (backgroundTasks.length > 0) {
    c.executionCtx.waitUntil(Promise.allSettled(backgroundTasks));
  }

  const redirectTarget = parsed.redirectUrl || form.redirectUrl;
  if (!wantsJson && redirectTarget && isSafeRedirectUrl(redirectTarget)) {
    return c.redirect(redirectTarget, 303);
  }
  if (!wantsJson) {
    return c.html(
      renderThankYouHtml({
        title: form.thankYouTitle,
        message: form.thankYouMessage,
        brandColor: form.brandColor,
        hideBranding: form.hideBranding && limits.whiteLabelPortal,
        backUrl: c.req.header("referer") || origin,
      }),
      200
    );
  }

  return c.json(
    {
      success: true,
      id: submissionId,
      message: "Submission received successfully.",
    },
    200
  );
}

app.post("/submit", (c) => handleSubmit(c));
app.post("/submit/:accessKey", (c) => handleSubmit(c, c.req.param("accessKey")));

// ---------------------------------------------------------------------------
// Authenticated REST API (`/v1/*`)
// ---------------------------------------------------------------------------

app.get("/v1/forms", async (c) => {
  const auth = await requireAuth(c);
  if (!auth) return c.json({ error: "Unauthorized" }, 401);

  const db = drizzle(c.env.DB, { schema });
  const formRows = await db.query.forms.findMany({
    where: eq(schema.forms.workspaceId, auth.workspaceId),
    orderBy: [desc(schema.forms.createdAt)],
  });

  const subRows = await db
    .select({
      formId: schema.submissions.formId,
      status: schema.submissions.status,
      count: sql<number>`count(*)`,
    })
    .from(schema.submissions)
    .where(eq(schema.submissions.workspaceId, auth.workspaceId))
    .groupBy(schema.submissions.formId, schema.submissions.status);

  const counts = new Map<string, { inbox: number; spam: number }>();
  for (const row of subRows) {
    const entry = counts.get(row.formId) ?? { inbox: 0, spam: 0 };
    if (row.status === "spam") entry.spam += Number(row.count);
    else entry.inbox += Number(row.count);
    counts.set(row.formId, entry);
  }

  return c.json({
    data: formRows.map((f) => ({
      id: f.id,
      name: f.name,
      accessKey: f.accessKey,
      notifyEmail: f.notifyEmail,
      extraRecipients: JSON.parse(f.extraRecipientsJson || "[]"),
      ccEmails: JSON.parse(f.ccEmailsJson || "[]"),
      retentionDaysOverride: f.retentionDaysOverride,
      recipientVerified: f.recipientVerified,
      maxEmailsPerHour: f.maxEmailsPerHour,
      allowedDomains: JSON.parse(f.allowedDomainsJson || "[]"),
      redirectUrl: f.redirectUrl || "",
      fields: JSON.parse(f.fieldsJson || "[]"),
      honeypotEnabled: f.honeypotEnabled,
      customHoneypotField: f.customHoneypotField || "",
      blockedKeywords: JSON.parse(f.blockedKeywordsJson || "[]"),
      routingRules: JSON.parse(f.routingRulesJson || "[]"),
      turnstileEnabled: f.turnstileEnabled,
      aiTriageEnabled: f.aiTriageEnabled,
      thankYouTitle: f.thankYouTitle || "",
      thankYouMessage: f.thankYouMessage || "",
      brandColor: f.brandColor || "",
      hideBranding: f.hideBranding,
      autoresponderEnabled: f.autoresponderEnabled,
      autoresponderSubject: f.autoresponderSubject || "",
      autoresponderBody: f.autoresponderBody || "",
      slackWebhookUrl: f.slackWebhookUrl || "",
      discordWebhookUrl: f.discordWebhookUrl || "",
      telegramChatId: f.telegramChatId || "",
      hasTelegramToken: Boolean(f.telegramBotToken),
      notionDatabaseId: f.notionDatabaseId || "",
      hasNotionKey: Boolean(f.notionApiKey),
      submissionCount: counts.get(f.id)?.inbox ?? 0,
      spamBlockedCount: counts.get(f.id)?.spam ?? 0,
      createdAt: new Date(f.createdAt).toISOString().slice(0, 10),
    })),
  });
});

app.post("/v1/forms", async (c) => {
  const auth = await requireAuth(c);
  if (!auth) return c.json({ error: "Unauthorized" }, 401);

  const parsed = createFormSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ error: "Invalid request", details: parsed.error.flatten() }, 400);
  }

  const db = drizzle(c.env.DB, { schema });
  const nowMs = Date.now();
  const id = generateId();
  const accessKey = generateId();

  await db.insert(schema.forms).values({
    id,
    workspaceId: auth.workspaceId,
    name: parsed.data.name,
    accessKey,
    notifyEmail: parsed.data.notifyEmail,
    recipientVerified: false,
    maxEmailsPerHour: 60,
    allowedDomainsJson: JSON.stringify(parsed.data.allowedDomains),
    redirectUrl: parsed.data.redirectUrl || null,
    honeypotEnabled: parsed.data.honeypotEnabled,
    turnstileEnabled: parsed.data.turnstileEnabled,
    aiTriageEnabled: parsed.data.aiTriageEnabled,
    createdAt: nowMs,
    updatedAt: nowMs,
  });

  return c.json(
    { id, accessKey, name: parsed.data.name, recipientVerified: false },
    201
  );
});

app.post("/v1/forms/:formId/verify-recipient", async (c) => {
  if (c.env.ENVIRONMENT === "production") {
    return c.json(
      { error: "Direct verification is disabled in production. Use /send-recipient-verify." },
      403
    );
  }
  const auth = await requireAuth(c);
  if (!auth) return c.json({ error: "Unauthorized" }, 401);

  const db = drizzle(c.env.DB, { schema });
  const formId = c.req.param("formId");
  const form = await db.query.forms.findFirst({
    where: and(eq(schema.forms.id, formId), eq(schema.forms.workspaceId, auth.workspaceId)),
  });
  if (!form) return c.json({ error: "Form not found" }, 404);

  await db
    .update(schema.forms)
    .set({ recipientVerified: true, updatedAt: Date.now() })
    .where(eq(schema.forms.id, form.id));

  return c.json({ id: form.id, recipientVerified: true });
});

app.post("/v1/forms/:formId/send-recipient-verify", async (c) => {
  const auth = await requireAuth(c);
  if (!auth) return c.json({ error: "Unauthorized" }, 401);

  const db = drizzle(c.env.DB, { schema });
  const formId = c.req.param("formId");
  const form = await db.query.forms.findFirst({
    where: and(eq(schema.forms.id, formId), eq(schema.forms.workspaceId, auth.workspaceId)),
  });
  if (!form) return c.json({ error: "Form not found" }, 404);

  const rawToken = generatePrefixedToken("vrf", 20);
  const nowMs = Date.now();
  await db.insert(schema.verificationTokens).values({
    id: generateId(),
    type: "recipient_verify",
    formId: form.id,
    tokenHash: await sha256Hex(rawToken),
    expiresAt: nowMs + 24 * HOUR_MS,
    createdAt: nowMs,
  });

  const origin = new URL(c.req.url).origin;
  const verifyUrl = `${origin}/auth/verify-recipient/${rawToken}`;

  c.executionCtx.waitUntil(
    sendEmail(c.env, {
      to: form.notifyEmail,
      subject: `Verify notification email for "${form.name}"`,
      text: `Click to verify your form notification email:\n\n${verifyUrl}\n\nThis link expires in 24 hours.`,
      html: `<p>Click below to verify <strong>${form.notifyEmail}</strong> for form <strong>${form.name}</strong>:</p><p><a href="${verifyUrl}">Verify Email Address</a></p><p>This link expires in 24 hours.</p>`,
    })
  );

  return c.json({ sent: true, to: form.notifyEmail });
});

app.get("/auth/verify-recipient/:token", async (c) => {
  const rawToken = c.req.param("token");
  const db = drizzle(c.env.DB, { schema });
  const tokenRow = await db.query.verificationTokens.findFirst({
    where: and(
      eq(schema.verificationTokens.tokenHash, await sha256Hex(rawToken)),
      eq(schema.verificationTokens.type, "recipient_verify")
    ),
  });

  if (!tokenRow || tokenRow.usedAt || tokenRow.expiresAt < Date.now() || !tokenRow.formId) {
    return c.html("<h2>Verification link is invalid or expired.</h2>", 400);
  }

  await db
    .update(schema.forms)
    .set({ recipientVerified: true, updatedAt: Date.now() })
    .where(eq(schema.forms.id, tokenRow.formId));
  await db
    .update(schema.verificationTokens)
    .set({ usedAt: Date.now() })
    .where(eq(schema.verificationTokens.id, tokenRow.id));

  return c.html(
    `<!doctype html><html><body style="font-family:system-ui,sans-serif;padding:48px;text-align:center;"><h1>Email Verified</h1><p>Form notifications are now active. You can close this tab.</p></body></html>`
  );
});

app.post("/auth/request-reset", async (c) => {
  const body = (await c.req.json().catch(() => null)) as { email?: string } | null;
  const email = body?.email?.trim().toLowerCase();
  if (!email) return c.json({ error: "Email is required" }, 400);

  const db = drizzle(c.env.DB, { schema });
  const user = await db.query.users.findFirst({ where: eq(schema.users.email, email) });
  // Always return ok to avoid email enumeration
  if (!user) return c.json({ ok: true });

  const rawToken = generatePrefixedToken("rst", 20);
  const nowMs = Date.now();
  await db.insert(schema.verificationTokens).values({
    id: generateId(),
    type: "password_reset",
    userId: user.id,
    tokenHash: await sha256Hex(rawToken),
    expiresAt: nowMs + HOUR_MS,
    createdAt: nowMs,
  });

  const appUrl = c.env.APP_URL || "http://localhost:5173";
  const resetLink = `${appUrl}/?reset=${rawToken}`;
  c.executionCtx.waitUntil(
    sendEmail(c.env, {
      to: user.email,
      subject: "Reset your GetFormKit password",
      text: `Use this link to reset your password (valid for 1 hour):\n\n${resetLink}`,
      html: `<p>Click below to reset your GetFormKit password (valid for 1 hour):</p><p><a href="${resetLink}">Reset Password</a></p>`,
    })
  );

  return c.json({ ok: true });
});

app.post("/auth/reset-password", async (c) => {
  const body = (await c.req.json().catch(() => null)) as {
    token?: string;
    password?: string;
  } | null;
  if (!body?.token || !body?.password || body.password.length < 8) {
    return c.json({ error: "Valid token and password (min 8 chars) required." }, 400);
  }

  const db = drizzle(c.env.DB, { schema });
  const tokenRow = await db.query.verificationTokens.findFirst({
    where: and(
      eq(schema.verificationTokens.tokenHash, await sha256Hex(body.token)),
      eq(schema.verificationTokens.type, "password_reset")
    ),
  });
  if (!tokenRow || tokenRow.usedAt || tokenRow.expiresAt < Date.now() || !tokenRow.userId) {
    return c.json({ error: "Reset token is invalid or expired." }, 400);
  }

  const newHash = await hashPassword(body.password);
  await db.update(schema.users).set({ passwordHash: newHash }).where(eq(schema.users.id, tokenRow.userId));
  await db
    .update(schema.verificationTokens)
    .set({ usedAt: Date.now() })
    .where(eq(schema.verificationTokens.id, tokenRow.id));
  await db.delete(schema.sessions).where(eq(schema.sessions.userId, tokenRow.userId));

  return c.json({ ok: true, message: "Password updated. Please sign in." });
});

// ---------------------------------------------------------------------------
// Agency White-Label Magic-Link Client Portals
// ---------------------------------------------------------------------------

app.post("/v1/forms/:formId/portal", async (c) => {
  const auth = await requireAuth(c);
  if (!auth) return c.json({ error: "Unauthorized" }, 401);

  const db = drizzle(c.env.DB, { schema });
  const formId = c.req.param("formId");
  const form = await db.query.forms.findFirst({
    where: and(eq(schema.forms.id, formId), eq(schema.forms.workspaceId, auth.workspaceId)),
  });
  if (!form) return c.json({ error: "Form not found" }, 404);

  const portalToken = generatePrefixedToken("ptk", 24);
  await db
    .update(schema.forms)
    .set({ portalTokenHash: await sha256Hex(portalToken), updatedAt: Date.now() })
    .where(eq(schema.forms.id, form.id));

  const appUrl = c.env.APP_URL || "http://localhost:5173";
  return c.json({
    formId: form.id,
    portalToken,
    portalUrl: `${appUrl}/?portal=${portalToken}`,
  });
});

app.delete("/v1/forms/:formId/portal", async (c) => {
  const auth = await requireAuth(c);
  if (!auth) return c.json({ error: "Unauthorized" }, 401);

  const db = drizzle(c.env.DB, { schema });
  const formId = c.req.param("formId");
  const form = await db.query.forms.findFirst({
    where: and(eq(schema.forms.id, formId), eq(schema.forms.workspaceId, auth.workspaceId)),
  });
  if (!form) return c.json({ error: "Form not found" }, 404);

  await db
    .update(schema.forms)
    .set({ portalTokenHash: null, updatedAt: Date.now() })
    .where(eq(schema.forms.id, form.id));

  return c.json({ formId: form.id, revoked: true });
});

app.get("/portal/:token", async (c) => {
  const rawToken = c.req.param("token");
  const db = drizzle(c.env.DB, { schema });
  const form = await db.query.forms.findFirst({
    where: eq(schema.forms.portalTokenHash, await sha256Hex(rawToken)),
  });
  if (!form) return c.json({ error: "Portal link is invalid or revoked." }, 404);

  const rows = await db.query.submissions.findMany({
    where: and(eq(schema.submissions.formId, form.id), eq(schema.submissions.status, "inbox")),
    orderBy: [desc(schema.submissions.createdAt)],
    limit: 100,
  });

  return c.json({
    formName: form.name,
    submissions: rows.map((row) => ({
      id: row.id,
      subject: row.subject || "(No subject)",
      fromName: row.fromName || "Anonymous",
      replyToEmail: row.replyToEmail || "",
      aiIntent: row.aiIntent,
      aiUrgency: row.aiUrgency,
      aiSummary: row.aiSummary,
      data: JSON.parse(row.payloadJson || "{}"),
      createdAt: new Date(row.createdAt).toISOString(),
    })),
  });
});

// Public safe schema endpoint for Hosted Forms (`/?form=<accessKey>`) & iframe embeds
app.get("/public/form/:accessKey", async (c) => {
  const accessKey = c.req.param("accessKey");
  const db = drizzle(c.env.DB, { schema });
  const form = await db.query.forms.findFirst({
    where: eq(schema.forms.accessKey, accessKey),
  });
  if (!form) return c.json({ error: "Form not found." }, 404);

  const workspace = await db.query.workspaces.findFirst({
    where: eq(schema.workspaces.id, form.workspaceId),
  });
  if (!workspace || workspace.suspended) {
    return c.json({ error: "This form is currently unavailable." }, 403);
  }

  return c.json({
    name: form.name,
    accessKey: form.accessKey,
    redirectUrl: form.redirectUrl || null,
    honeypotEnabled: form.honeypotEnabled,
    turnstileEnabled: form.turnstileEnabled,
    fields: JSON.parse(form.fieldsJson || "[]"),
  });
});

// ---------------------------------------------------------------------------
// OAuth Entry Endpoints (Google / GitHub — configure client IDs in env)
// ---------------------------------------------------------------------------

function readCookie(cookieHeader: string | undefined, name: string): string | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    if (k === name) return decodeURIComponent(part.slice(idx + 1).trim());
  }
  return null;
}

function setOAuthStateCookie(c: import("hono").Context<{ Bindings: Env }>, state: string) {
  const isHttps = new URL(c.req.url).protocol === "https:";
  c.header(
    "Set-Cookie",
    `gfk_oauth_state=${encodeURIComponent(state)}; HttpOnly; SameSite=Lax; Path=/auth/oauth; Max-Age=600${isHttps ? "; Secure" : ""}`
  );
}

app.get("/auth/oauth/google", (c) => {
  if (!c.env.GOOGLE_CLIENT_ID) {
    return c.json({ error: "Google OAuth not configured. Set GOOGLE_CLIENT_ID in secrets." }, 503);
  }
  const state = generatePrefixedToken("st", 16);
  setOAuthStateCookie(c, state);
  const redirectUri = `${new URL(c.req.url).origin}/auth/oauth/google/callback`;
  const params = new URLSearchParams({
    client_id: c.env.GOOGLE_CLIENT_ID,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    state,
  });
  return c.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`, 302);
});

async function issueOAuthSession(
  c: import("hono").Context<{ Bindings: Env }>,
  profile: { email: string; name: string }
) {
  const db = drizzle(c.env.DB, { schema });
  const email = profile.email.toLowerCase();
  const nowMs = Date.now();

  let user = await db.query.users.findFirst({ where: eq(schema.users.email, email) });
  let workspaceId: string;

  // Existing users can still sign in with OAuth; new accounts wait until signups open.
  if (!user && !SIGNUPS_OPEN) {
    const appUrl = (c.env.APP_URL || "http://localhost:5173").replace(/\/$/, "");
    return c.redirect(`${appUrl}/dashboard`, 302);
  }

  if (!user) {
    workspaceId = generateId();
    const userId = generateId();
    const slugBase = email.split("@")[0]?.replace(/[^a-z0-9]/gi, "-").toLowerCase() || "ws";
    const slug = `${slugBase}-${workspaceId.slice(0, 6)}`;
    const randomPwHash = await hashPassword(generatePrefixedToken("oauth", 24));

    await db.insert(schema.workspaces).values({
      id: workspaceId,
      name: `${profile.name}'s Workspace`,
      slug,
      ownerEmail: email,
      plan: "free",
      suspended: false,
      createdAt: nowMs,
      updatedAt: nowMs,
    });
    await db.insert(schema.users).values({
      id: userId,
      email,
      name: profile.name,
      passwordHash: randomPwHash,
      workspaceId,
      emailVerified: true,
      createdAt: nowMs,
    });
    const rawApiKey = generatePrefixedToken("gfk_live", 20);
    await db.insert(schema.apiKeys).values({
      id: generateId(),
      workspaceId,
      name: "Default Key",
      keyPrefix: rawApiKey.slice(0, 12),
      keyHash: await sha256Hex(rawApiKey),
      createdAt: nowMs,
    });
    user = await db.query.users.findFirst({ where: eq(schema.users.id, userId) });
  } else {
    workspaceId = user.workspaceId;
  }

  const sessionToken = generatePrefixedToken("gfs", 24);
  await db.insert(schema.sessions).values({
    id: generateId(),
    userId: user!.id,
    workspaceId,
    tokenHash: await sha256Hex(sessionToken),
    expiresAt: nowMs + SESSION_TTL_MS,
    createdAt: nowMs,
  });

  const appUrl = (c.env.APP_URL || "http://localhost:5173").replace(/\/$/, "");
  return c.redirect(
    `${appUrl}/?session=${encodeURIComponent(sessionToken)}&email=${encodeURIComponent(email)}`,
    302
  );
}

app.get("/auth/oauth/google/callback", async (c) => {
  const code = c.req.query("code");
  const state = c.req.query("state");
  const expectedState = readCookie(c.req.header("cookie"), "gfk_oauth_state");
  if (!state || !expectedState || state !== expectedState) {
    return c.json({ error: "Invalid or missing OAuth state parameter (CSRF check failed)." }, 403);
  }
  if (!code || !c.env.GOOGLE_CLIENT_ID || !c.env.GOOGLE_CLIENT_SECRET) {
    return c.json({ error: "Google OAuth callback missing code or credentials." }, 400);
  }
  const redirectUri = `${new URL(c.req.url).origin}/auth/oauth/google/callback`;
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: c.env.GOOGLE_CLIENT_ID,
      client_secret: c.env.GOOGLE_CLIENT_SECRET,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }),
  });
  if (!tokenRes.ok) return c.json({ error: "Failed to exchange Google OAuth code." }, 401);
  const tokenData = (await tokenRes.json()) as { access_token?: string };
  if (!tokenData.access_token) return c.json({ error: "Missing Google access token." }, 401);

  const userRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
    headers: { authorization: `Bearer ${tokenData.access_token}` },
  });
  if (!userRes.ok) return c.json({ error: "Failed to fetch Google profile." }, 401);
  const profile = (await userRes.json()) as { email?: string; name?: string };
  if (!profile.email) return c.json({ error: "Google account has no email." }, 400);

  return issueOAuthSession(c, { email: profile.email, name: profile.name || "User" });
});

app.get("/auth/oauth/github", (c) => {
  if (!c.env.GITHUB_CLIENT_ID) {
    return c.json({ error: "GitHub OAuth not configured. Set GITHUB_CLIENT_ID in secrets." }, 503);
  }
  const state = generatePrefixedToken("st", 16);
  setOAuthStateCookie(c, state);
  const redirectUri = `${new URL(c.req.url).origin}/auth/oauth/github/callback`;
  const params = new URLSearchParams({
    client_id: c.env.GITHUB_CLIENT_ID,
    redirect_uri: redirectUri,
    scope: "read:user user:email",
    state,
  });
  return c.redirect(`https://github.com/login/oauth/authorize?${params.toString()}`, 302);
});

app.get("/auth/oauth/github/callback", async (c) => {
  const code = c.req.query("code");
  const state = c.req.query("state");
  const expectedState = readCookie(c.req.header("cookie"), "gfk_oauth_state");
  if (!state || !expectedState || state !== expectedState) {
    return c.json({ error: "Invalid or missing OAuth state parameter (CSRF check failed)." }, 403);
  }
  if (!code || !c.env.GITHUB_CLIENT_ID || !c.env.GITHUB_CLIENT_SECRET) {
    return c.json({ error: "GitHub OAuth callback missing code or credentials." }, 400);
  }
  const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      client_id: c.env.GITHUB_CLIENT_ID,
      client_secret: c.env.GITHUB_CLIENT_SECRET,
      code,
    }),
  });
  if (!tokenRes.ok) return c.json({ error: "Failed to exchange GitHub OAuth code." }, 401);
  const tokenData = (await tokenRes.json()) as { access_token?: string };
  if (!tokenData.access_token) return c.json({ error: "Missing GitHub access token." }, 401);

  const headers = {
    authorization: `Bearer ${tokenData.access_token}`,
    "user-agent": "getformkit-api",
    accept: "application/vnd.github+json",
  };
  const [userRes, emailsRes] = await Promise.all([
    fetch("https://api.github.com/user", { headers }),
    fetch("https://api.github.com/user/emails", { headers }),
  ]);
  if (!userRes.ok) return c.json({ error: "Failed to fetch GitHub profile." }, 401);
  const userProfile = (await userRes.json()) as { name?: string; login?: string; email?: string | null };
  let email = userProfile.email || null;
  if (!email && emailsRes.ok) {
    const emails = (await emailsRes.json()) as Array<{ email: string; primary: boolean; verified: boolean }>;
    email = emails.find((e) => e.primary && e.verified)?.email || emails[0]?.email || null;
  }
  if (!email) return c.json({ error: "GitHub account has no accessible email." }, 400);

  return issueOAuthSession(c, { email, name: userProfile.name || userProfile.login || "User" });
});

app.patch("/v1/forms/:formId", async (c) => {
  const auth = await requireAuth(c);
  if (!auth) return c.json({ error: "Unauthorized" }, 401);

  const parsed = updateFormSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ error: "Invalid form update", details: parsed.error.flatten() }, 400);
  }

  const db = drizzle(c.env.DB, { schema });
  const formId = c.req.param("formId");
  const existing = await db.query.forms.findFirst({
    where: and(eq(schema.forms.id, formId), eq(schema.forms.workspaceId, auth.workspaceId)),
  });
  if (!existing) return c.json({ error: "Form not found" }, 404);

  const updates: Record<string, unknown> = { updatedAt: Date.now() };
  if (parsed.data.name !== undefined) updates.name = parsed.data.name;
  if (parsed.data.notifyEmail !== undefined) {
    updates.notifyEmail = parsed.data.notifyEmail;
    if (parsed.data.notifyEmail !== existing.notifyEmail) updates.recipientVerified = false;
  }
  if (parsed.data.extraRecipients !== undefined) {
    updates.extraRecipientsJson = JSON.stringify(parsed.data.extraRecipients);
  }
  if (parsed.data.ccEmails !== undefined) {
    updates.ccEmailsJson = JSON.stringify(parsed.data.ccEmails);
  }
  if (parsed.data.retentionDaysOverride !== undefined) {
    updates.retentionDaysOverride = parsed.data.retentionDaysOverride;
  }
  if (parsed.data.allowedDomains !== undefined) {
    updates.allowedDomainsJson = JSON.stringify(parsed.data.allowedDomains);
  }
  if (parsed.data.redirectUrl !== undefined) updates.redirectUrl = parsed.data.redirectUrl || null;
  if (parsed.data.fields !== undefined) updates.fieldsJson = JSON.stringify(parsed.data.fields);
  if (parsed.data.honeypotEnabled !== undefined) updates.honeypotEnabled = parsed.data.honeypotEnabled;
  if (parsed.data.customHoneypotField !== undefined) {
    updates.customHoneypotField = parsed.data.customHoneypotField || null;
  }
  if (parsed.data.blockedKeywords !== undefined) {
    updates.blockedKeywordsJson = JSON.stringify(parsed.data.blockedKeywords);
  }
  if (parsed.data.routingRules !== undefined) {
    updates.routingRulesJson = JSON.stringify(parsed.data.routingRules);
  }
  if (parsed.data.turnstileEnabled !== undefined) updates.turnstileEnabled = parsed.data.turnstileEnabled;
  if (parsed.data.aiTriageEnabled !== undefined) updates.aiTriageEnabled = parsed.data.aiTriageEnabled;
  if (parsed.data.autoresponderEnabled !== undefined) {
    updates.autoresponderEnabled = parsed.data.autoresponderEnabled;
  }
  if (parsed.data.autoresponderSubject !== undefined) {
    updates.autoresponderSubject = parsed.data.autoresponderSubject || null;
  }
  if (parsed.data.autoresponderBody !== undefined) {
    updates.autoresponderBody = parsed.data.autoresponderBody || null;
  }
  if (parsed.data.slackWebhookUrl !== undefined) {
    if (parsed.data.slackWebhookUrl && !isSafeExternalUrl(parsed.data.slackWebhookUrl, true)) {
      return c.json({ error: "Invalid or unsafe Slack webhook URL (must be public HTTPS)." }, 400);
    }
    updates.slackWebhookUrl = parsed.data.slackWebhookUrl || null;
  }
  if (parsed.data.discordWebhookUrl !== undefined) {
    if (parsed.data.discordWebhookUrl && !isSafeExternalUrl(parsed.data.discordWebhookUrl, true)) {
      return c.json({ error: "Invalid or unsafe Discord webhook URL (must be public HTTPS)." }, 400);
    }
    updates.discordWebhookUrl = parsed.data.discordWebhookUrl || null;
  }
  if (parsed.data.telegramBotToken !== undefined) {
    updates.telegramBotToken = parsed.data.telegramBotToken || null;
  }
  if (parsed.data.telegramChatId !== undefined) {
    updates.telegramChatId = parsed.data.telegramChatId || null;
  }
  if (parsed.data.notionApiKey !== undefined) {
    updates.notionApiKey = parsed.data.notionApiKey || null;
  }
  if (parsed.data.notionDatabaseId !== undefined) {
    updates.notionDatabaseId = parsed.data.notionDatabaseId || null;
  }
  if (parsed.data.thankYouTitle !== undefined) {
    updates.thankYouTitle = parsed.data.thankYouTitle || null;
  }
  if (parsed.data.thankYouMessage !== undefined) {
    updates.thankYouMessage = parsed.data.thankYouMessage || null;
  }
  if (parsed.data.brandColor !== undefined) {
    updates.brandColor = parsed.data.brandColor || null;
  }
  if (parsed.data.hideBranding !== undefined) {
    if (parsed.data.hideBranding) {
      const ws = await db.query.workspaces.findFirst({
        where: eq(schema.workspaces.id, auth.workspaceId),
      });
      const planId = (ws?.plan && ws.plan in PLAN_LIMITS ? ws.plan : "free") as PlanId;
      if (!PLAN_LIMITS[planId].whiteLabelPortal) {
        return c.json(
          {
            error:
              "Removing 'Powered by GetFormKit' requires the Agency plan ($59/mo).",
          },
          403
        );
      }
    }
    updates.hideBranding = parsed.data.hideBranding;
  }

  await db.update(schema.forms).set(updates).where(eq(schema.forms.id, existing.id));
  return c.json({ id: existing.id, updated: true });
});

app.delete("/v1/forms/:formId", async (c) => {
  const auth = await requireAuth(c);
  if (!auth) return c.json({ error: "Unauthorized" }, 401);

  const db = drizzle(c.env.DB, { schema });
  const formId = c.req.param("formId");
  const existing = await db.query.forms.findFirst({
    where: and(eq(schema.forms.id, formId), eq(schema.forms.workspaceId, auth.workspaceId)),
  });
  if (!existing) return c.json({ error: "Form not found" }, 404);

  await db.delete(schema.forms).where(eq(schema.forms.id, existing.id));
  return c.json({ deleted: true, id: existing.id });
});

app.get("/v1/submissions/export", async (c) => {
  const auth = await requireAuth(c);
  if (!auth) return c.json({ error: "Unauthorized" }, 401);

  const format = (c.req.query("format") || "csv").toLowerCase();
  const db = drizzle(c.env.DB, { schema });

  const [rows, formRows] = await Promise.all([
    db.query.submissions.findMany({
      where: eq(schema.submissions.workspaceId, auth.workspaceId),
      orderBy: [desc(schema.submissions.createdAt)],
      limit: 1000,
    }),
    db.query.forms.findMany({ where: eq(schema.forms.workspaceId, auth.workspaceId) }),
  ]);
  const formNames = new Map(formRows.map((f) => [f.id, f.name]));

  const normalized = rows.map((row) => ({
    id: row.id,
    formName: formNames.get(row.formId) ?? "Unknown Form",
    status: row.status,
    subject: row.subject || "",
    fromName: row.fromName || "",
    replyToEmail: row.replyToEmail || "",
    spamScore: row.spamScore,
    aiIntent: row.aiIntent,
    aiUrgency: row.aiUrgency,
    createdAt: new Date(row.createdAt).toISOString(),
    data: JSON.parse(row.payloadJson || "{}") as Record<string, unknown>,
  }));

  if (format === "json") {
    return new Response(JSON.stringify(normalized, null, 2), {
      headers: {
        "content-type": "application/json",
        "content-disposition": 'attachment; filename="getformkit-submissions.json"',
      },
    });
  }

  return new Response(submissionsToCsv(normalized), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="getformkit-submissions.csv"',
    },
  });
});

app.get("/v1/forms/:formId/webhooks", async (c) => {
  const auth = await requireAuth(c);
  if (!auth) return c.json({ error: "Unauthorized" }, 401);

  const db = drizzle(c.env.DB, { schema });
  const formId = c.req.param("formId");
  const rows = await db.query.webhookEndpoints.findMany({
    where: and(
      eq(schema.webhookEndpoints.formId, formId),
      eq(schema.webhookEndpoints.workspaceId, auth.workspaceId)
    ),
  });

  return c.json({
    data: rows.map((w) => ({
      id: w.id,
      formId: w.formId,
      url: w.url,
      events: JSON.parse(w.eventsJson || "[]"),
      active: w.active,
      createdAt: new Date(w.createdAt).toISOString(),
    })),
  });
});

app.delete("/v1/webhooks/endpoints/:id", async (c) => {
  const auth = await requireAuth(c);
  if (!auth) return c.json({ error: "Unauthorized" }, 401);

  const db = drizzle(c.env.DB, { schema });
  const id = c.req.param("id");
  const existing = await db.query.webhookEndpoints.findFirst({
    where: and(
      eq(schema.webhookEndpoints.id, id),
      eq(schema.webhookEndpoints.workspaceId, auth.workspaceId)
    ),
  });
  if (!existing) return c.json({ error: "Webhook endpoint not found" }, 404);

  await db.delete(schema.webhookEndpoints).where(eq(schema.webhookEndpoints.id, existing.id));
  return c.json({ deleted: true, id: existing.id });
});

app.get("/v1/submissions", async (c) => {
  const auth = await requireAuth(c);
  if (!auth) return c.json({ error: "Unauthorized" }, 401);

  const db = drizzle(c.env.DB, { schema });
  const formId = c.req.query("formId");
  const statusFilter = c.req.query("status");
  const limit = Math.min(100, Math.max(1, Number(c.req.query("limit") || 50)));

  const conditions = [eq(schema.submissions.workspaceId, auth.workspaceId)];
  if (formId) conditions.push(eq(schema.submissions.formId, formId));
  if (statusFilter) conditions.push(eq(schema.submissions.status, statusFilter));

  const [rows, formRows] = await Promise.all([
    db.query.submissions.findMany({
      where: and(...conditions),
      orderBy: [desc(schema.submissions.createdAt)],
      limit,
    }),
    db.query.forms.findMany({
      where: eq(schema.forms.workspaceId, auth.workspaceId),
    }),
  ]);

  const formNames = new Map(formRows.map((f) => [f.id, f.name]));

  return c.json({
    data: rows.map((row) => ({
      id: row.id,
      formId: row.formId,
      formName: formNames.get(row.formId) ?? "Unknown Form",
      status: row.status,
      starred: row.starred,
      internalNote: row.internalNote,
      subject: row.subject || "(No subject)",
      fromName: row.fromName || "Anonymous",
      replyToEmail: row.replyToEmail || "",
      data: JSON.parse(row.payloadJson || "{}"),
      spamScore: row.spamScore,
      spamReason: row.spamReason,
      emailHash: row.emailHash,
      contentHash: row.contentHash,
      aiIntent: row.aiIntent,
      aiUrgency: row.aiUrgency,
      aiSummary: row.aiSummary,
      aiReplyDraft: row.aiReplyDraft,
      utmSource: row.utmSource,
      utmMedium: row.utmMedium,
      utmCampaign: row.utmCampaign,
      country: row.country,
      device: row.device,
      emailStatus: row.emailStatus,
      createdAt: new Date(row.createdAt).toISOString(),
    })),
  });
});

app.patch("/v1/submissions/:id", async (c) => {
  const auth = await requireAuth(c);
  if (!auth) return c.json({ error: "Unauthorized" }, 401);

  const parsed = updateSubmissionStatusSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Invalid submission update" }, 400);

  const updates: Partial<typeof schema.submissions.$inferInsert> = {};
  if (parsed.data.status !== undefined) updates.status = parsed.data.status;
  if (parsed.data.starred !== undefined) updates.starred = parsed.data.starred;
  if (parsed.data.internalNote !== undefined) updates.internalNote = parsed.data.internalNote;
  if (Object.keys(updates).length === 0) {
    return c.json({ error: "Provide at least one field to update (status, starred, internalNote)." }, 400);
  }

  const db = drizzle(c.env.DB, { schema });
  const id = c.req.param("id");
  const existing = await db.query.submissions.findFirst({
    where: and(eq(schema.submissions.id, id), eq(schema.submissions.workspaceId, auth.workspaceId)),
  });
  if (!existing) return c.json({ error: "Submission not found" }, 404);

  await db
    .update(schema.submissions)
    .set(updates)
    .where(eq(schema.submissions.id, id));

  return c.json({
    id,
    status: updates.status ?? existing.status,
    starred: updates.starred ?? existing.starred,
    internalNote: updates.internalNote !== undefined ? updates.internalNote : existing.internalNote,
  });
});

app.get("/v1/analytics/overview", async (c) => {
  const auth = await requireAuth(c);
  if (!auth) return c.json({ error: "Unauthorized" }, 401);

  const db = drizzle(c.env.DB, { schema });
  const overview = await buildAnalyticsOverview(db, auth.workspaceId);
  return c.json(overview);
});

// ---------------------------------------------------------------------------
// Workspace Team & Roles (`/v1/team`)
// ---------------------------------------------------------------------------

app.get("/v1/team", async (c) => {
  const auth = await requireAuth(c);
  if (!auth) return c.json({ error: "Unauthorized" }, 401);

  const db = drizzle(c.env.DB, { schema });
  const [workspace, members] = await Promise.all([
    db.query.workspaces.findFirst({ where: eq(schema.workspaces.id, auth.workspaceId) }),
    db.query.workspaceMembers.findMany({
      where: eq(schema.workspaceMembers.workspaceId, auth.workspaceId),
      orderBy: [desc(schema.workspaceMembers.createdAt)],
    }),
  ]);

  return c.json({
    ownerEmail: workspace?.ownerEmail ?? "",
    data: members.map((m) => ({
      id: m.id,
      email: m.email,
      role: m.role,
      status: m.status,
      createdAt: new Date(m.createdAt).toISOString(),
    })),
  });
});

app.post("/v1/team/invite", async (c) => {
  const auth = await requireAuth(c);
  if (!auth) return c.json({ error: "Unauthorized" }, 401);

  const parsed = inviteTeamMemberSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ error: "Invalid team invite", details: parsed.error.flatten() }, 400);
  }

  const db = drizzle(c.env.DB, { schema });
  const email = parsed.data.email.toLowerCase();
  const existing = await db.query.workspaceMembers.findFirst({
    where: and(
      eq(schema.workspaceMembers.workspaceId, auth.workspaceId),
      eq(schema.workspaceMembers.email, email)
    ),
  });
  if (existing) {
    return c.json({ error: "That email is already in this workspace." }, 409);
  }

  const id = generateId();
  const nowMs = Date.now();
  const rawInviteToken = generatePrefixedToken("inv", 20);
  const expiresAt = nowMs + 7 * DAY_MS;

  await db.insert(schema.workspaceMembers).values({
    id,
    workspaceId: auth.workspaceId,
    email,
    role: parsed.data.role,
    status: "invited",
    inviteTokenHash: await sha256Hex(rawInviteToken),
    expiresAt,
    createdAt: nowMs,
  });

  const workspace = await db.query.workspaces.findFirst({
    where: eq(schema.workspaces.id, auth.workspaceId),
  });
  const origin = new URL(c.req.url).origin;
  const inviteUrl = `${origin}/auth/accept-invite/${rawInviteToken}`;

  c.executionCtx.waitUntil(
    sendEmail(c.env, {
      to: email,
      subject: `You're invited to ${workspace?.name || "a GetFormKit workspace"}`,
      text: `You have been invited as ${parsed.data.role}. Accept your invite here (expires in 7 days):\n\n${inviteUrl}`,
      html: `<p>You have been invited to join <strong>${workspace?.name || "GetFormKit Workspace"}</strong> as <strong>${parsed.data.role}</strong>.</p><p><a href="${inviteUrl}">Accept Invitation</a></p><p>This link expires in 7 days.</p>`,
    })
  );

  return c.json(
    {
      id,
      email,
      role: parsed.data.role,
      status: "invited",
      inviteUrl,
      createdAt: new Date(nowMs).toISOString(),
    },
    201
  );
});

app.get("/auth/accept-invite/:token", async (c) => {
  const rawToken = c.req.param("token");
  const db = drizzle(c.env.DB, { schema });
  const member = await db.query.workspaceMembers.findFirst({
    where: eq(schema.workspaceMembers.inviteTokenHash, await sha256Hex(rawToken)),
  });
  if (!member || (member.expiresAt && member.expiresAt < Date.now())) {
    return c.html("<h2>Invite link is invalid or expired.</h2>", 400);
  }

  await db
    .update(schema.workspaceMembers)
    .set({ status: "active", inviteTokenHash: null, expiresAt: null })
    .where(eq(schema.workspaceMembers.id, member.id));

  const appUrl = (c.env.APP_URL || "http://localhost:5173").replace(/\/$/, "");
  return c.html(
    `<!doctype html><html><body style="font-family:system-ui,sans-serif;padding:48px;text-align:center;background:#faf9f6;color:#171614;"><h1>Invitation Accepted</h1><p>You now have <strong>${member.role}</strong> access. Sign in with <strong>${member.email}</strong> to switch into this workspace.</p><p><a href="${appUrl}/dashboard" style="display:inline-block;margin-top:16px;padding:10px 18px;border-radius:8px;background:#171614;color:#fff;text-decoration:none;font-weight:600;">Open Dashboard</a></p></body></html>`
  );
});

app.get("/v1/workspaces", async (c) => {
  const auth = await requireAuth(c);
  if (!auth) return c.json({ error: "Unauthorized" }, 401);

  const db = drizzle(c.env.DB, { schema });
  const user = auth.userId
    ? await db.query.users.findFirst({ where: eq(schema.users.id, auth.userId) })
    : null;

  const owned = await db.query.workspaces.findFirst({
    where: eq(schema.workspaces.id, user?.workspaceId || auth.workspaceId),
  });

  const memberships = user
    ? await db.query.workspaceMembers.findMany({
        where: and(
          eq(schema.workspaceMembers.email, user.email.toLowerCase()),
          eq(schema.workspaceMembers.status, "active")
        ),
      })
    : [];

  const list: Array<{ id: string; name: string; role: string; active: boolean }> = [];
  if (owned) {
    list.push({ id: owned.id, name: owned.name, role: "owner", active: owned.id === auth.workspaceId });
  }
  for (const m of memberships) {
    if (m.workspaceId === owned?.id) continue;
    const ws = await db.query.workspaces.findFirst({ where: eq(schema.workspaces.id, m.workspaceId) });
    if (ws) {
      list.push({ id: ws.id, name: ws.name, role: m.role, active: ws.id === auth.workspaceId });
    }
  }

  return c.json({ data: list });
});

app.post("/v1/workspaces/switch", async (c) => {
  const auth = await requireAuth(c);
  if (!auth || auth.type !== "session" || !auth.userId) {
    return c.json({ error: "Workspace switching requires a user session." }, 403);
  }
  const body = (await c.req.json().catch(() => null)) as { workspaceId?: string } | null;
  const targetId = body?.workspaceId?.trim();
  if (!targetId) return c.json({ error: "workspaceId is required" }, 400);

  const db = drizzle(c.env.DB, { schema });
  const user = await db.query.users.findFirst({ where: eq(schema.users.id, auth.userId) });
  if (!user) return c.json({ error: "User not found" }, 404);

  let allowed = user.workspaceId === targetId;
  if (!allowed) {
    const membership = await db.query.workspaceMembers.findFirst({
      where: and(
        eq(schema.workspaceMembers.workspaceId, targetId),
        eq(schema.workspaceMembers.email, user.email.toLowerCase()),
        eq(schema.workspaceMembers.status, "active")
      ),
    });
    allowed = Boolean(membership);
  }
  if (!allowed) return c.json({ error: "Access denied to target workspace" }, 403);

  const authHeader = c.req.header("authorization") || "";
  const sessionToken = authHeader.slice(7).trim();
  await db
    .update(schema.sessions)
    .set({ workspaceId: targetId })
    .where(eq(schema.sessions.tokenHash, await sha256Hex(sessionToken)));

  return c.json({ ok: true, workspaceId: targetId });
});

app.delete("/v1/team/:memberId", async (c) => {
  const auth = await requireAuth(c);
  if (!auth) return c.json({ error: "Unauthorized" }, 401);

  const db = drizzle(c.env.DB, { schema });
  const memberId = c.req.param("memberId");
  const existing = await db.query.workspaceMembers.findFirst({
    where: and(
      eq(schema.workspaceMembers.id, memberId),
      eq(schema.workspaceMembers.workspaceId, auth.workspaceId)
    ),
  });
  if (!existing) return c.json({ error: "Team member not found" }, 404);

  await db.delete(schema.workspaceMembers).where(eq(schema.workspaceMembers.id, memberId));
  return c.json({ deleted: true, id: memberId });
});

app.post("/mcp", async (c) => {
  const auth = await requireAuth(c);
  if (!auth) return c.json({ jsonrpc: "2.0", id: null, error: { code: -32001, message: "Unauthorized" } }, 401);

  const body = (await c.req.json().catch(() => null)) as JsonRpcRequest | null;
  if (!body || typeof body !== "object") {
    return c.json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, 400);
  }

  const db = drizzle(c.env.DB, { schema });
  const response = await handleMcpRequest({
    db,
    workspaceId: auth.workspaceId,
    body,
    appUrl: c.env.APP_URL || "http://localhost:5173",
  });
  return c.json(response);
});

app.get("/v1/submissions/:id/timeline", async (c) => {
  const auth = await requireAuth(c);
  if (!auth) return c.json({ error: "Unauthorized" }, 401);

  const db = drizzle(c.env.DB, { schema });
  const id = c.req.param("id");
  const existing = await db.query.submissions.findFirst({
    where: and(eq(schema.submissions.id, id), eq(schema.submissions.workspaceId, auth.workspaceId)),
  });
  if (!existing) return c.json({ error: "Submission not found" }, 404);

  const events = await getSubmissionTimeline(db, id);
  return c.json({
    submissionId: id,
    emailHash: existing.emailHash,
    contentHash: existing.contentHash,
    events: events.map((ev) => ({
      id: ev.id,
      stage: ev.stage,
      status: ev.status,
      detail: ev.detail,
      createdAt: new Date(ev.createdAt).toISOString(),
    })),
  });
});

app.get("/v1/webhooks/deliveries", async (c) => {
  const auth = await requireAuth(c);
  if (!auth) return c.json({ error: "Unauthorized" }, 401);

  const db = drizzle(c.env.DB, { schema });
  const endpoints = await db.query.webhookEndpoints.findMany({
    where: eq(schema.webhookEndpoints.workspaceId, auth.workspaceId),
  });
  const endpointMap = new Map(endpoints.map((e) => [e.id, e.url]));
  const deliveries = await db.query.webhookDeliveries.findMany({
    orderBy: [desc(schema.webhookDeliveries.createdAt)],
    limit: 50,
  });

  const filtered = deliveries
    .filter((d) => endpointMap.has(d.webhookEndpointId))
    .map((d) => ({
      id: d.id,
      endpointUrl: endpointMap.get(d.webhookEndpointId) ?? "",
      event: d.event,
      submissionId: d.submissionId,
      status: d.status,
      httpStatus: d.httpStatus,
      attemptCount: d.attemptCount,
      lastAttemptAt: d.lastAttemptAt ? new Date(d.lastAttemptAt).toISOString() : "",
      responsePreview: d.responseBody || "",
    }));

  return c.json({ data: filtered });
});

app.post("/v1/forms/:formId/webhooks", async (c) => {
  const auth = await requireAuth(c);
  if (!auth) return c.json({ error: "Unauthorized" }, 401);

  const parsed = createWebhookSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ error: "Invalid request", details: parsed.error.flatten() }, 400);
  }
  if (!isSafeExternalUrl(parsed.data.url, c.env.ENVIRONMENT === "production")) {
    return c.json(
      { error: "Webhook URL blocked for security (private/internal/metadata hosts are not allowed)." },
      400
    );
  }

  const db = drizzle(c.env.DB, { schema });
  const formId = c.req.param("formId");
  const form = await db.query.forms.findFirst({
    where: and(eq(schema.forms.id, formId), eq(schema.forms.workspaceId, auth.workspaceId)),
  });
  if (!form) return c.json({ error: "Form not found" }, 404);

  const id = generateId();
  const signingSecret = generatePrefixedToken("whsec", 24);
  const secretHash = await sha256Hex(signingSecret);

  await db.insert(schema.webhookEndpoints).values({
    id,
    formId: form.id,
    workspaceId: auth.workspaceId,
    url: parsed.data.url,
    secretHash,
    signingSecret,
    eventsJson: JSON.stringify(parsed.data.events),
    active: true,
    createdAt: Date.now(),
  });

  return c.json({ id, url: parsed.data.url, signingSecret, events: parsed.data.events }, 201);
});

app.post("/v1/webhooks/:deliveryId/replay", async (c) => {
  const auth = await requireAuth(c);
  if (!auth) return c.json({ error: "Unauthorized" }, 401);

  const db = drizzle(c.env.DB, { schema });
  const deliveryId = c.req.param("deliveryId");
  const delivery = await db.query.webhookDeliveries.findFirst({
    where: eq(schema.webhookDeliveries.id, deliveryId),
  });
  if (!delivery) return c.json({ error: "Delivery not found" }, 404);

  const endpoint = await db.query.webhookEndpoints.findFirst({
    where: and(
      eq(schema.webhookEndpoints.id, delivery.webhookEndpointId),
      eq(schema.webhookEndpoints.workspaceId, auth.workspaceId)
    ),
  });
  if (!endpoint) return c.json({ error: "Endpoint not found" }, 404);

  const submission = await db.query.submissions.findFirst({
    where: eq(schema.submissions.id, delivery.submissionId),
  });
  if (!submission) return c.json({ error: "Submission not found" }, 404);

  const result = await deliverWebhookAttempt({
    db,
    deliveryId: delivery.id,
    endpointUrl: endpoint.url,
    signingSecret: endpoint.signingSecret,
    attemptCount: delivery.attemptCount,
    payload: {
      id: submission.id,
      event: delivery.event,
      createdAt: new Date(submission.createdAt).toISOString(),
      formId: submission.formId,
      data: {
        subject: submission.subject,
        fromName: submission.fromName,
        email: submission.replyToEmail,
        spamScore: submission.spamScore,
        aiIntent: submission.aiIntent,
        aiUrgency: submission.aiUrgency,
        aiSummary: submission.aiSummary,
        fields: JSON.parse(submission.payloadJson || "{}"),
      },
    },
  });

  return c.json({ replayed: true, ok: result.ok, httpStatus: result.httpStatus });
});

// ---------------------------------------------------------------------------
// Billing Status & Paddle Webhook (Merchant of Record)
// ---------------------------------------------------------------------------

app.get("/v1/billing/status", async (c) => {
  const auth = await requireAuth(c);
  if (!auth) return c.json({ error: "Unauthorized" }, 401);

  const db = drizzle(c.env.DB, { schema });
  const workspace = await db.query.workspaces.findFirst({
    where: eq(schema.workspaces.id, auth.workspaceId),
  });
  if (!workspace) return c.json({ error: "Workspace not found" }, 404);

  const planId = (workspace.plan in PLAN_LIMITS ? workspace.plan : "free") as PlanId;
  const periodKey = currentPeriodKey();
  const usage = await db.query.usageCounters.findFirst({
    where: and(
      eq(schema.usageCounters.workspaceId, workspace.id),
      eq(schema.usageCounters.periodKey, periodKey)
    ),
  });

  return c.json({
    workspaceId: workspace.id,
    plan: planId,
    limits: PLAN_LIMITS[planId],
    periodKey,
    usage: {
      submissions: usage?.submissionCount ?? 0,
      spamBlocked: usage?.spamBlockedCount ?? 0,
    },
    paddleConfigured: Boolean(c.env.PADDLE_WEBHOOK_SECRET),
    prices: {
      pro: c.env.PADDLE_PRICE_PRO || null,
      ai: c.env.PADDLE_PRICE_AI || null,
      agency: c.env.PADDLE_PRICE_AGENCY || null,
    },
  });
});

app.post("/webhooks/paddle", async (c) => {
  const secret = c.env.PADDLE_WEBHOOK_SECRET;
  if (!secret) {
    return c.json({ error: "Paddle webhook secret not configured" }, 503);
  }

  const signature = c.req.header("paddle-signature") || "";
  const rawBody = await c.req.text();
  const valid = await verifyPaddleSignature(rawBody, signature, secret);
  if (!valid) {
    return c.json({ error: "Invalid Paddle signature" }, 401);
  }

  const event = JSON.parse(rawBody) as {
    event_type?: string;
    data?: {
      id?: string;
      customer_id?: string;
      custom_data?: { workspaceId?: string };
      items?: Array<{ price?: { id?: string } }>;
    };
  };

  const workspaceId = event.data?.custom_data?.workspaceId;
  if (!workspaceId) {
    return c.json({ received: true, ignored: "missing workspaceId" });
  }

  const db = drizzle(c.env.DB, { schema });
  const eventType = event.event_type || "";

  if (eventType === "subscription.activated" || eventType === "subscription.updated") {
    const priceId = event.data?.items?.[0]?.price?.id;
    const plan = mapPaddlePriceToPlan(priceId, c.env);
    if (plan) {
      await db
        .update(schema.workspaces)
        .set({
          plan,
          billingCustomerId: event.data?.customer_id ?? null,
          billingSubscriptionId: event.data?.id ?? null,
          updatedAt: Date.now(),
        })
        .where(eq(schema.workspaces.id, workspaceId));
    }
  } else if (eventType === "subscription.canceled") {
    await db
      .update(schema.workspaces)
      .set({ plan: "free", billingSubscriptionId: null, updatedAt: Date.now() })
      .where(eq(schema.workspaces.id, workspaceId));
  }

  return c.json({ received: true, eventType });
});

// ---------------------------------------------------------------------------
// Authenticated R2 File Download
// ---------------------------------------------------------------------------

app.get("/v1/files/:submissionId/:filename", async (c) => {
  const auth = await requireAuth(c);
  if (!auth) return c.json({ error: "Unauthorized" }, 401);
  if (!c.env.UPLOADS) return c.json({ error: "File storage not configured" }, 503);

  const submissionId = c.req.param("submissionId");
  const filename = c.req.param("filename").replace(/[^a-zA-Z0-9._-]/g, "_");
  const key = `submissions/${auth.workspaceId}/${submissionId}/${filename}`;
  const object = await c.env.UPLOADS.get(key);
  if (!object) return c.json({ error: "File not found" }, 404);

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("content-disposition", `attachment; filename="${filename}"`);
  headers.set("x-content-type-options", "nosniff");
  headers.set("content-security-policy", "default-src 'none'; sandbox");
  return new Response(object.body, { headers });
});

export default {
  fetch: app.fetch,
  async scheduled(_controller: ScheduledController, env: Env, ctx: ExecutionContext) {
    const db = drizzle(env.DB, { schema });
    const dueDeliveries = await db.query.webhookDeliveries.findMany({
      where: and(
        eq(schema.webhookDeliveries.status, "pending"),
        lte(schema.webhookDeliveries.nextRetryAt, Date.now())
      ),
      limit: 25,
    });

    const retries = dueDeliveries.map(async (delivery) => {
      const endpoint = await db.query.webhookEndpoints.findFirst({
        where: eq(schema.webhookEndpoints.id, delivery.webhookEndpointId),
      });
      const submission = await db.query.submissions.findFirst({
        where: eq(schema.submissions.id, delivery.submissionId),
      });
      if (!endpoint || !submission || !endpoint.active) return;

      await deliverWebhookAttempt({
        db,
        deliveryId: delivery.id,
        endpointUrl: endpoint.url,
        signingSecret: endpoint.signingSecret,
        attemptCount: delivery.attemptCount,
        payload: {
          id: submission.id,
          event: delivery.event,
          createdAt: new Date(submission.createdAt).toISOString(),
          formId: submission.formId,
          data: {
            subject: submission.subject,
            fromName: submission.fromName,
            email: submission.replyToEmail,
            spamScore: submission.spamScore,
            aiIntent: submission.aiIntent,
            aiUrgency: submission.aiUrgency,
            aiSummary: submission.aiSummary,
            fields: JSON.parse(submission.payloadJson || "{}"),
          },
        },
      });
    });

    ctx.waitUntil(Promise.allSettled(retries));

    // Housekeeping: purge expired sessions, verification tokens, and submissions past plan retention
    const nowMs = Date.now();
    const cleanup = (async () => {
      await db.delete(schema.sessions).where(lte(schema.sessions.expiresAt, nowMs));
      await db
        .delete(schema.verificationTokens)
        .where(lte(schema.verificationTokens.expiresAt, nowMs));

      const allWorkspaces = await db.query.workspaces.findMany();
      for (const ws of allWorkspaces) {
        const planId = (ws.plan in PLAN_LIMITS ? ws.plan : "free") as PlanId;
        const planDays = PLAN_LIMITS[planId].retentionDays;
        const wsForms = await db.query.forms.findMany({
          where: eq(schema.forms.workspaceId, ws.id),
        });
        for (const wsForm of wsForms) {
          const days = Math.min(planDays, wsForm.retentionDaysOverride ?? planDays);
          const cutoff = nowMs - days * DAY_MS;
          await db
            .delete(schema.submissions)
            .where(
              and(
                eq(schema.submissions.formId, wsForm.id),
                lte(schema.submissions.createdAt, cutoff)
              )
            );
        }
      }
    })();

    ctx.waitUntil(cleanup);
  },
};
