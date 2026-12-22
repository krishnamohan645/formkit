/**
 * Cybersecurity helpers for GetFormKit Edge API:
 * - Per-IP sliding-window rate limiter (defense-in-depth alongside Cloudflare WAF)
 * - SSRF guard for user-supplied webhook / Slack / Discord URLs
 * - Open-redirect & XSS protocol guard for `redirect` field
 * - Dangerous file-extension blocklist for R2 uploads
 * - CRLF email header injection sanitizer
 */

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number,
  nowMs = Date.now()
): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
  // Periodic memory bound cleanup if map grows large
  if (buckets.size > 5000) {
    for (const [k, b] of buckets.entries()) {
      if (b.resetAt <= nowMs) buckets.delete(k);
    }
  }

  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= nowMs) {
    buckets.set(key, { count: 1, resetAt: nowMs + windowMs });
    return { allowed: true, remaining: maxRequests - 1, retryAfterSeconds: 0 };
  }

  if (existing.count >= maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - nowMs) / 1000)),
    };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - existing.count),
    retryAfterSeconds: 0,
  };
}

export function resetRateLimitBucketsForTest() {
  buckets.clear();
}

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "127.0.0.1",
  "0.0.0.0",
  "::1",
  "[::1]",
  "metadata.google.internal",
  "metadata.internal",
]);

function isPrivateIpv4(hostname: string): boolean {
  const match = hostname.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!match) return false;
  const a = Number(match[1]);
  const b = Number(match[2]);
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 127) return true; // 127.0.0.0/8
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 169 && b === 254) return true; // link-local / cloud metadata 169.254.169.254
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT 100.64.0.0/10
  return false;
}

/**
 * Prevents SSRF attacks via custom webhooks, Slack, or Discord URLs.
 */
export function isSafeExternalUrl(rawUrl: string, requireHttps = true): boolean {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return false;
  }

  if (requireHttps) {
    if (parsed.protocol !== "https:") return false;
  } else if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return false;
  }

  const host = parsed.hostname.toLowerCase();
  if (BLOCKED_HOSTNAMES.has(host)) return false;
  if (host.endsWith(".local") || host.endsWith(".internal") || host.endsWith(".localhost")) {
    return false;
  }
  if (isPrivateIpv4(host)) return false;
  if (host.includes(":") && (host.startsWith("[fc") || host.startsWith("[fd") || host.startsWith("[fe80"))) {
    return false;
  }

  return true;
}

/**
 * Prevents open-redirect / javascript: XSS redirects via the form `redirect` field.
 */
export function isSafeRedirectUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

const BLOCKED_UPLOAD_EXTENSIONS = new Set([
  "html",
  "htm",
  "xhtml",
  "svg",
  "xml",
  "js",
  "mjs",
  "cjs",
  "jsx",
  "ts",
  "tsx",
  "php",
  "phtml",
  "asp",
  "aspx",
  "jsp",
  "exe",
  "msi",
  "dll",
  "bat",
  "cmd",
  "ps1",
  "sh",
  "bash",
  "vbs",
  "scr",
  "jar",
]);

export function isAllowedUploadFilename(filename: string): boolean {
  const parts = filename.toLowerCase().split(".");
  if (parts.length < 2) return true;
  const ext = parts[parts.length - 1]!;
  return !BLOCKED_UPLOAD_EXTENSIONS.has(ext);
}

/**
 * Strips CR/LF characters to prevent email header injection.
 */
export function sanitizeHeaderValue(value: string | null | undefined): string | null {
  if (!value) return null;
  const cleaned = value.replace(/[\r\n]+/g, " ").trim();
  return cleaned.length > 0 ? cleaned.slice(0, 255) : null;
}

export function getClientIp(req: Request): string {
  return (
    req.headers.get("cf-connecting-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown"
  );
}
