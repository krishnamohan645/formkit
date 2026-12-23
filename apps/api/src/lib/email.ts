import { formatValue } from "./integrations.js";

export interface EmailMessage {
  to: string | string[];
  cc?: string[];
  from: string;
  replyTo?: string | null;
  subject: string;
  text: string;
  html: string;
}

/**
 * Replaces `{{field_name}}` placeholders safely using submission payload fields.
 */
export function interpolateTemplate(
  template: string,
  data: Record<string, unknown>
): string {
  return template.replace(/\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g, (_match, key: string) => {
    const val = data[key];
    if (val === undefined || val === null) return "";
    return typeof val === "string" ? val : String(val);
  });
}

export interface EmailSendResult {
  status: "sent" | "skipped" | "failed";
  provider?: "resend" | "postmark";
  providerId?: string;
  error?: string;
}

/**
 * Multi-provider email delivery with automatic failover:
 * 1. Primary: Resend (`RESEND_API_KEY`)
 * 2. Failover: Postmark (`POSTMARK_SERVER_TOKEN`) if Resend fails or is down
 */
export async function sendEmail(
  env: { RESEND_API_KEY?: string; POSTMARK_SERVER_TOKEN?: string; EMAIL_FROM?: string },
  msg: Omit<EmailMessage, "from">
): Promise<EmailSendResult> {
  const from = env.EMAIL_FROM || "notifications@getformkit.com";

  if (!env.RESEND_API_KEY && !env.POSTMARK_SERVER_TOKEN) {
    console.log(JSON.stringify({ level: "info", event: "email.skipped_no_api_key", to: msg.to, subject: msg.subject }));
    return { status: "skipped" };
  }

  let lastError = "";

  const toList = Array.isArray(msg.to) ? msg.to : [msg.to];
  const ccList = msg.cc?.filter(Boolean) ?? [];

  // Provider 1: Resend
  if (env.RESEND_API_KEY) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          authorization: `Bearer ${env.RESEND_API_KEY}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: toList,
          cc: ccList.length > 0 ? ccList : undefined,
          reply_to: msg.replyTo ?? undefined,
          subject: msg.subject,
          text: msg.text,
          html: msg.html,
        }),
      });

      if (res.ok) {
        const data = (await res.json()) as { id?: string };
        return { status: "sent", provider: "resend", providerId: data.id };
      }

      lastError = (await res.text()).slice(0, 300);
      console.error(JSON.stringify({ level: "warn", event: "email.resend_failed_failover", status: res.status, body: lastError }));
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
      console.error(JSON.stringify({ level: "warn", event: "email.resend_exception_failover", error: lastError }));
    }
  }

  // Provider 2 (Automatic Failover): Postmark
  if (env.POSTMARK_SERVER_TOKEN) {
    try {
      const res = await fetch("https://api.postmarkapp.com/email", {
        method: "POST",
        headers: {
          "x-postmark-server-token": env.POSTMARK_SERVER_TOKEN,
          "content-type": "application/json",
          accept: "application/json",
        },
        body: JSON.stringify({
          From: from,
          To: toList.join(", "),
          Cc: ccList.length > 0 ? ccList.join(", ") : undefined,
          ReplyTo: msg.replyTo ?? undefined,
          Subject: msg.subject,
          TextBody: msg.text,
          HtmlBody: msg.html,
        }),
      });

      if (res.ok) {
        const data = (await res.json()) as { MessageID?: string };
        return { status: "sent", provider: "postmark", providerId: data.MessageID };
      }

      lastError = (await res.text()).slice(0, 300);
      console.error(JSON.stringify({ level: "error", event: "email.postmark_failed", status: res.status, body: lastError }));
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
      console.error(JSON.stringify({ level: "error", event: "email.postmark_exception", error: lastError }));
    }
  }

  return { status: "failed", error: lastError || "All email providers failed" };
}

export function renderSubmissionEmail(params: {
  formName: string;
  subject: string | null;
  fromName: string | null;
  replyToEmail: string | null;
  aiSummary: string | null;
  aiIntent: string | null;
  aiUrgency: number | null;
  brandColor?: string | null;
  hideBranding?: boolean;
  data: Record<string, unknown>;
}): { subject: string; text: string; html: string } {
  const emailSubject = params.subject || `New submission: ${params.formName}`;

  const lines = [
    `Form: ${params.formName}`,
    params.fromName ? `From: ${params.fromName}` : null,
    params.replyToEmail ? `Reply-To: ${params.replyToEmail}` : null,
    params.aiIntent ? `AI Intent: ${params.aiIntent}${params.aiUrgency ? ` (urgency ${params.aiUrgency}/10)` : ""}` : null,
    params.aiSummary ? `Summary: ${params.aiSummary}` : null,
    "",
    ...Object.entries(params.data).map(([k, v]) => `${k}: ${formatValue(v)}`),
  ].filter((line): line is string => line !== null);

  const escapeHtml = (value: string) =>
    value
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const rowsHtml = Object.entries(params.data)
    .map(
      ([k, v]) =>
        `<tr><td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;font-weight:600;color:#374151;vertical-align:top;width:160px;">${escapeHtml(k)}</td><td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;color:#111827;white-space:pre-wrap;">${escapeHtml(formatValue(v))}</td></tr>`
    )
    .join("");

  const aiBadge = params.aiIntent
    ? `<p style="margin:0 0 12px;padding:8px 12px;background:#f3f4f6;border-radius:6px;font-size:13px;color:#111827;"><strong>AI Triage:</strong> ${escapeHtml(params.aiIntent)}${params.aiUrgency ? ` · Urgency ${params.aiUrgency}/10` : ""}${params.aiSummary ? `<br/>${escapeHtml(params.aiSummary)}` : ""}</p>`
    : "";

  const accent =
    params.brandColor && /^#[0-9a-fA-F]{6}$/.test(params.brandColor)
      ? params.brandColor
      : "#111827";
  const footerHtml = params.hideBranding
    ? ""
    : `<p style="margin:18px 0 0;color:#9ca3af;font-size:11px;text-align:center;">Delivered securely by GetFormKit</p>`;

  const html = `<!doctype html><html><body style="font-family:system-ui,-apple-system,sans-serif;background:#f9fafb;padding:24px;"><div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e5e7eb;border-top:4px solid ${accent};border-radius:10px;padding:24px;"><h2 style="margin:0 0 4px;color:#111827;font-size:18px;">${escapeHtml(emailSubject)}</h2><p style="margin:0 0 16px;color:#6b7280;font-size:13px;">Received via ${escapeHtml(params.formName)}</p>${aiBadge}<table style="width:100%;border-collapse:collapse;font-size:14px;">${rowsHtml}</table>${footerHtml}</div></body></html>`;

  return { subject: emailSubject, text: lines.join("\n"), html };
}

export function renderAutoresponderEmail(params: {
  formName: string;
  customSubject: string | null;
  customBody: string | null;
  fromName: string | null;
  data?: Record<string, unknown>;
}): { subject: string; text: string; html: string } {
  const vars = params.data ?? {};
  const rawSubject =
    params.customSubject?.trim() || `We received your message — ${params.formName}`;
  const subject = interpolateTemplate(rawSubject, vars);
  const greeting = params.fromName ? `Hi ${params.fromName},` : "Hi there,";
  const rawBody =
    params.customBody?.trim() ||
    `Thanks for reaching out via ${params.formName}. We received your message and will get back to you soon.`;
  const body = interpolateTemplate(rawBody, vars);

  const escapeHtml = (value: string) =>
    value
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const text = `${greeting}\n\n${body}`;
  const html = `<!doctype html><html><body style="font-family:system-ui,-apple-system,sans-serif;background:#f9fafb;padding:24px;"><div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e5e7eb;border-radius:10px;padding:24px;"><p style="margin:0 0 12px;color:#111827;font-size:15px;">${escapeHtml(greeting)}</p><p style="margin:0;color:#374151;font-size:14px;line-height:1.6;white-space:pre-wrap;">${escapeHtml(body)}</p></div></body></html>`;

  return { subject, text, html };
}
