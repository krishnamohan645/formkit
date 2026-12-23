import type { AiIntent } from "@getformkit/shared";

export interface SpamAndTriageResult {
  spamScore: number; // 0..100
  isSpam: boolean;
  spamReason: string | null;
  aiIntent: AiIntent | null;
  aiUrgency: number | null;
  aiSummary: string | null;
  aiReplyDraft: string | null;
}

const SPAM_PHRASES = [
  "seo services",
  "guest post",
  "backlinks",
  "crypto recovery",
  "telegram @",
  "whatsapp +",
  "rank #1 on google",
  "casino",
  "viagra",
  "guaranteed traffic",
];

export async function verifyTurnstile(
  secret: string,
  token: string,
  ipAddress: string | null
): Promise<boolean> {
  const body = new FormData();
  body.append("secret", secret);
  body.append("response", token);
  if (ipAddress) body.append("remoteip", ipAddress);

  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body,
  });

  if (!res.ok) return false;
  const json = (await res.json()) as { success?: boolean };
  return json.success === true;
}

export async function verifyHCaptcha(
  secret: string,
  token: string,
  ipAddress: string | null
): Promise<boolean> {
  const body = new URLSearchParams();
  body.set("secret", secret);
  body.set("response", token);
  if (ipAddress) body.set("remoteip", ipAddress);

  const res = await fetch("https://api.hcaptcha.com/siteverify", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body,
  });

  if (!res.ok) return false;
  const json = (await res.json()) as { success?: boolean };
  return json.success === true;
}

export async function verifyRecaptchaV3(
  secret: string,
  token: string,
  ipAddress: string | null,
  minScore = 0.5
): Promise<{ ok: boolean; score: number }> {
  const body = new URLSearchParams();
  body.set("secret", secret);
  body.set("response", token);
  if (ipAddress) body.set("remoteip", ipAddress);

  const res = await fetch("https://www.google.com/recaptcha/api/siteverify", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body,
  });

  if (!res.ok) return { ok: false, score: 0 };
  const json = (await res.json()) as { success?: boolean; score?: number };
  const score = typeof json.score === "number" ? json.score : json.success ? 1 : 0;
  return { ok: json.success === true && score >= minScore, score };
}

export function evaluateHeuristicSpam(input: {
  honeypotTriggered: boolean;
  formLoadedAtMs: number | null;
  subject: string | null;
  data: Record<string, unknown>;
  nowMs?: number;
}): SpamAndTriageResult {
  const nowMs = input.nowMs ?? Date.now();

  if (input.honeypotTriggered) {
    return {
      spamScore: 100,
      isSpam: true,
      spamReason: "Honeypot field triggered",
      aiIntent: "spam",
      aiUrgency: 1,
      aiSummary: "Blocked automatically by honeypot.",
      aiReplyDraft: null,
    };
  }

  let score = 0;
  const reasons: string[] = [];

  if (input.formLoadedAtMs && nowMs - input.formLoadedAtMs >= 0 && nowMs - input.formLoadedAtMs < 1500) {
    score += 45;
    reasons.push("Submitted too quickly (<1.5s)");
  }

  const combinedText = `${input.subject ?? ""} ${JSON.stringify(input.data)}`.toLowerCase();
  const matchedPhrases = SPAM_PHRASES.filter((p) => combinedText.includes(p));
  if (matchedPhrases.length > 0) {
    score += Math.min(60, matchedPhrases.length * 30);
    reasons.push(`Spam keywords: ${matchedPhrases.join(", ")}`);
  }

  const urlCount = (combinedText.match(/https?:\/\//g) ?? []).length;
  if (urlCount >= 3) {
    score += 35;
    reasons.push(`Excessive links (${urlCount})`);
  }

  const spamScore = Math.min(100, score);
  const isSpam = spamScore >= 70;

  return {
    spamScore,
    isSpam,
    spamReason: reasons.length > 0 ? reasons.join("; ") : null,
    aiIntent: isSpam ? "spam" : null,
    aiUrgency: null,
    aiSummary: null,
    aiReplyDraft: null,
  };
}

const GEMINI_MODEL = "gemini-3.5-flash-lite";

export async function runAiTriage(params: {
  apiKey: string;
  subject: string | null;
  fromName: string | null;
  replyToEmail: string | null;
  data: Record<string, unknown>;
}): Promise<Partial<SpamAndTriageResult> | null> {
  const prompt = [
    "You are a lead-triage and spam-scoring classifier for website contact form submissions.",
    "Respond ONLY with valid JSON matching:",
    '{"spamScore": number (0-100), "spamReason": string|null, "aiIntent": "lead"|"support"|"partnership"|"job"|"spam"|"other", "aiUrgency": number (1-10), "aiSummary": string (max 140 chars), "aiReplyDraft": string|null}',
    "",
    `Subject: ${params.subject ?? "(none)"}`,
    `From: ${params.fromName ?? "(none)"} <${params.replyToEmail ?? "unknown"}>`,
    `Payload: ${JSON.stringify(params.data).slice(0, 3000)}`,
  ].join("\n");

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(params.apiKey)}`;

  // AI triage is optional: any failure here must never block the submission itself
  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: "application/json", temperature: 0.1 },
      }),
    });

    if (!res.ok) {
      console.error(JSON.stringify({ level: "error", event: "ai_triage.failed", status: res.status }));
      return null;
    }
    const json = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = json.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) return null;

    const parsed = JSON.parse(text) as Partial<SpamAndTriageResult>;
    if (typeof parsed.spamScore === "number") {
      return {
        spamScore: Math.max(0, Math.min(100, Math.round(parsed.spamScore))),
        spamReason: parsed.spamReason ?? null,
        aiIntent: parsed.aiIntent ?? "other",
        aiUrgency: typeof parsed.aiUrgency === "number" ? Math.max(1, Math.min(10, Math.round(parsed.aiUrgency))) : 5,
        aiSummary: parsed.aiSummary ?? null,
        aiReplyDraft: parsed.aiReplyDraft ?? null,
      };
    }
    return null;
  } catch {
    return null;
  }
}
