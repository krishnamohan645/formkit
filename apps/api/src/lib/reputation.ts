import { eq, inArray, sql } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import * as schema from "@getformkit/db/schema";
import { sha256Hex } from "./crypto.js";

/**
 * Common throwaway / disposable email domains frequently used for form spam.
 */
const DISPOSABLE_DOMAINS = new Set([
  "mailinator.com",
  "guerrillamail.com",
  "10minutemail.com",
  "tempmail.com",
  "temp-mail.org",
  "yopmail.com",
  "throwawaymail.com",
  "trashmail.com",
  "sharklasers.com",
  "getnada.com",
  "fakeinbox.com",
  "dispostable.com",
  "maildrop.cc",
]);

export function extractEmailDomain(email: string | null): string | null {
  if (!email) return null;
  const idx = email.lastIndexOf("@");
  if (idx === -1 || idx === email.length - 1) return null;
  return email.slice(idx + 1).trim().toLowerCase();
}

export function isDisposableEmail(email: string | null): boolean {
  const domain = extractEmailDomain(email);
  return domain ? DISPOSABLE_DOMAINS.has(domain) : false;
}

/**
 * One-way SHA-256 hash of a normalized contact email.
 * Used ONLY for deduplication and privacy-safe reputation — raw emails are never shared cross-tenant.
 */
export async function hashContactEmail(email: string | null): Promise<string | null> {
  if (!email) return null;
  const normalized = email.trim().toLowerCase();
  if (!normalized) return null;
  return sha256Hex(`email:${normalized}`);
}

export async function hashClientIp(ip: string | null): Promise<string | null> {
  if (!ip) return null;
  const normalized = ip.trim().toLowerCase();
  if (!normalized || normalized === "unknown") return null;
  return sha256Hex(`ip:${normalized}`);
}

/**
 * One-way hash of normalized message content to detect repeated spam blasts across sites.
 */
export async function hashSubmissionContent(
  subject: string | null,
  data: Record<string, unknown>
): Promise<string> {
  const raw = `${subject ?? ""} ${JSON.stringify(data)}`
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
  return sha256Hex(`content:${raw}`);
}

export async function checkSharedSpamReputation(params: {
  db: DrizzleD1Database<typeof schema>;
  ipHash: string | null;
  contentHash: string;
  domainHash: string | null;
}): Promise<{ bonusScore: number; reason: string | null }> {
  const hashes = [params.ipHash, params.contentHash, params.domainHash].filter(
    (h): h is string => Boolean(h)
  );
  if (hashes.length === 0) return { bonusScore: 0, reason: null };

  const rows = await params.db
    .select()
    .from(schema.spamReputation)
    .where(inArray(schema.spamReputation.fingerprintHash, hashes));

  let bonusScore = 0;
  const reasons: string[] = [];

  for (const row of rows) {
    if (row.kind === "content" && row.hitCount >= 2) {
      bonusScore += 60;
      reasons.push(`Repeat spam fingerprint seen ${row.hitCount}x across network`);
    } else if (row.kind === "ip" && row.hitCount >= 3) {
      bonusScore += 45;
      reasons.push(`IP hash flagged ${row.hitCount}x for spam`);
    } else if (row.kind === "domain" && row.hitCount >= 3) {
      bonusScore += 35;
      reasons.push(`Sender domain flagged ${row.hitCount}x for spam`);
    }
  }

  return {
    bonusScore: Math.min(100, bonusScore),
    reason: reasons.length > 0 ? reasons.join("; ") : null,
  };
}

export async function recordSpamFingerprints(params: {
  db: DrizzleD1Database<typeof schema>;
  ipHash: string | null;
  contentHash: string;
  domainHash: string | null;
  nowMs?: number;
}) {
  const nowMs = params.nowMs ?? Date.now();
  const entries: Array<{ fingerprintHash: string; kind: "ip" | "content" | "domain" }> = [
    { fingerprintHash: params.contentHash, kind: "content" },
  ];
  if (params.ipHash) entries.push({ fingerprintHash: params.ipHash, kind: "ip" });
  if (params.domainHash) entries.push({ fingerprintHash: params.domainHash, kind: "domain" });

  for (const entry of entries) {
    await params.db
      .insert(schema.spamReputation)
      .values({
        fingerprintHash: entry.fingerprintHash,
        kind: entry.kind,
        hitCount: 1,
        blockedCount: 1,
        lastSeenAt: nowMs,
        createdAt: nowMs,
      })
      .onConflictDoUpdate({
        target: schema.spamReputation.fingerprintHash,
        set: {
          hitCount: sql`${schema.spamReputation.hitCount} + 1`,
          blockedCount: sql`${schema.spamReputation.blockedCount} + 1`,
          lastSeenAt: nowMs,
        },
      });
  }
}

export async function logSubmissionEvent(params: {
  db: DrizzleD1Database<typeof schema>;
  submissionId: string;
  stage: string;
  status?: "ok" | "warn" | "error";
  detail?: string | null;
}) {
  try {
    await params.db.insert(schema.submissionEvents).values({
      id: crypto.randomUUID(),
      submissionId: params.submissionId,
      stage: params.stage,
      status: params.status ?? "ok",
      detail: params.detail ?? null,
      createdAt: Date.now(),
    });
  } catch (err) {
    console.error(JSON.stringify({ level: "error", event: "timeline.log_failed", error: String(err) }));
  }
}

export async function getSubmissionTimeline(
  db: DrizzleD1Database<typeof schema>,
  submissionId: string
) {
  return db.query.submissionEvents.findMany({
    where: eq(schema.submissionEvents.submissionId, submissionId),
    orderBy: (events, { asc }) => [asc(events.createdAt)],
  });
}
