import { useEffect, useState } from "react";
import { ArrowRight, Check } from "lucide-react";

export type FeatureSlug =
  | "forms-pages"
  | "spam-security"
  | "ai-automation"
  | "inbox-analytics"
  | "email-integrations"
  | "developers-mcp"
  | "teams-agency";

interface FeatureDetail {
  title: string;
  desc: string;
  benefit: string;
}

interface FeaturePageData {
  slug: FeatureSlug;
  label: string;
  dot: string;
  hl: "butter" | "mint" | "sky" | "lav";
  headline: string;
  accent: string;
  summary: string;
  snippetLabel: string;
  snippet: string;
  items: FeatureDetail[];
}

export const FEATURE_PAGES: FeaturePageData[] = [
  {
    slug: "forms-pages",
    label: "Forms & Pages",
    dot: "bg-[#fef08a]",
    hl: "butter",
    headline: "Collect submissions",
    accent: "from anywhere.",
    summary:
      "Use a plain HTML form, a JSON API call, or a no-code hosted link. Every submission arrives cleanly formatted—with zero backend server to maintain.",
    snippetLabel: "Plain HTML or Hosted Link",
    snippet: `<form action="https://api.getformkit.com/submit" method="POST">
  <input type="hidden" name="access_key" value="YOUR_KEY" />
  <input type="text" name="name" placeholder="Your name" required />
  <input type="email" name="email" placeholder="you@site.com" required />
  <textarea name="message" placeholder="How can we help?"></textarea>
  <button type="submit">Send message</button>
</form>`,
    items: [
      { title: "Universal Submit Endpoint", desc: "Accepts JSON, URL-encoded HTML forms, and multipart file uploads at /submit.", benefit: "Works with any stack" },
      { title: "No-Code Form Builder", desc: "Create forms visually with text, email, phone, dropdown, textarea, and checkbox fields.", benefit: "Zero coding required" },
      { title: "Hosted Shareable Links", desc: "Share /?form=<accessKey> directly on WhatsApp, Instagram, or email when you have no site.", benefit: "Live in 30 seconds" },
      { title: "Built-in Thank-You Page", desc: "Automatic dark-mode-aware confirmation page with custom title, message, brand color, and back link.", benefit: "No extra page needed" },
      { title: "Custom Redirect URL", desc: "Send submitters to your own thank-you page after submission, protected against open redirects.", benefit: "Full brand control" },
      { title: "File Uploads (R2 Storage)", desc: "Receive attachments up to 10 MB per file (20 MB cap) with dangerous extensions blocked.", benefit: "Authenticated downloads" },
    ],
  },
  {
    slug: "spam-security",
    label: "Spam & Security",
    dot: "bg-[#bbf7d0]",
    hl: "mint",
    headline: "Stop bots quietly,",
    accent: "zero puzzles.",
    summary:
      "Multi-layered defense blocks automated spam, burner emails, and repeat abusers without forcing real customers to click traffic lights.",
    snippetLabel: "Security Layers Active by Default",
    snippet: `Layer 1: Invisible honeypot (botcheck / _gotcha) + custom field
Layer 2: Submission timing check (flags instant bot fills)
Layer 3: Disposable email & blocked keyword filter
Layer 4: Cross-site SHA-256 spam reputation (zero raw PII)
Layer 5: Turnstile / hCaptcha / reCAPTCHA v3 server verify
Layer 6: Rate limits, SSRF guard, CRLF & header hardening`,
    items: [
      { title: "Invisible Honeypot + Timing", desc: "Hidden fields and speed checks catch automated bots silently with zero friction.", benefit: "Higher conversions" },
      { title: "Cross-Site Spam Reputation", desc: "One-way SHA-256 hashes block repeat spammers across workspaces without sharing raw emails.", benefit: "Privacy-safe network" },
      { title: "Turnstile, hCaptcha & reCAPTCHA", desc: "Verify any of the three major CAPTCHAs server-side whenever you want extra protection.", benefit: "Your choice of shield" },
      { title: "Disposable Email Blocking", desc: "Flags throwaway burner email domains before junk reaches your inbox or chat.", benefit: "Cleaner lead list" },
      { title: "Blocked Keywords & Domain Lock", desc: "Block custom spam words and restrict submissions to your approved website hostnames.", benefit: "No forged submits" },
      { title: "API & Transport Hardening", desc: "Per-IP rate limiting, SSRF webhook protection, CRLF email sanitization, and HSTS headers.", benefit: "Production hardened" },
    ],
  },
  {
    slug: "ai-automation",
    label: "AI & Automation",
    dot: "bg-[#bae6fd]",
    hl: "sky",
    headline: "Sort real leads",
    accent: "automatically.",
    summary:
      "Turn raw form messages into prioritized, routed, duplicate-free leads using optional Gemini Flash triage and deterministic if/then rules.",
    snippetLabel: "Example Routing Rule",
    snippet: `{
  "field": "budget",
  "operator": "contains",
  "value": "enterprise",
  "action": "tag_urgent",
  "target": "sales@yourcompany.com"
}`,
    items: [
      { title: "AI Lead Triage & Urgency", desc: "Classifies intent (lead, support, partnership, job, spam) and scores urgency from 1–10.", benefit: "Focus on hot buyers" },
      { title: "One-Click Reply Drafts", desc: "Generates a clear, context-aware reply draft you can copy straight from your inbox.", benefit: "Reply 5× faster" },
      { title: "If / Then Routing Rules", desc: "Match contains, equals, starts_with, or exists to route emails, mark spam, or alert Slack/Discord.", benefit: "No manual sorting" },
      { title: "Idempotency Deduplication", desc: "Pass an Idempotency-Key header so double-clicks on slow networks never create duplicate leads.", benefit: "Zero duplicate alerts" },
    ],
  },
  {
    slug: "inbox-analytics",
    label: "Inbox & Analytics",
    dot: "bg-[#e9d5ff]",
    hl: "lav",
    headline: "Know every lead",
    accent: "and source.",
    summary:
      "Manage submissions like a lightweight CRM inbox with stars, private team notes, 14-day trend charts, country/device/UTM attribution, and clean exports.",
    snippetLabel: "GET /v1/analytics/overview",
    snippet: `{
  "totals": { "forms": 3, "submissions": 148, "spamBlocked": 29, "starred": 12 },
  "byDay": [{ "date": "2026-12-21", "count": 14 }],
  "topCountries": [{ "label": "US", "count": 62 }, { "label": "IN", "count": 41 }],
  "topUtmSources": [{ "label": "google", "count": 53 }],
  "devices": [{ "label": "desktop", "count": 98 }, { "label": "mobile", "count": 50 }]
}`,
    items: [
      { title: "Submission Inbox + Filters", desc: "Search leads instantly, filter Inbox / Spam / Archived, and restore false positives anytime.", benefit: "Never lose a lead" },
      { title: "Star & Internal Team Notes", desc: "Highlight top prospects and save private internal notes—never shown to the submitter.", benefit: "Lightweight CRM" },
      { title: "14-Day Analytics & Attribution", desc: "Daily bar chart plus automatic country, device, and UTM source/campaign tracking.", benefit: "See what converts" },
      { title: "Delivery Audit Timeline", desc: "See received → spam_scored → rules_matched → email_sent events and SHA-256 contact hashes.", benefit: "Full transparency" },
      { title: "CSV & JSON Exports", desc: "Download submissions on any plan with formula-injection safe CSV formatting.", benefit: "Zero lock-in" },
      { title: "Data Retention Controls", desc: "Automatic scheduled cleanup using your plan limit or per-form retention override.", benefit: "Privacy ready" },
    ],
  },
  {
    slug: "email-integrations",
    label: "Email & Integrations",
    dot: "bg-[#fed7aa]",
    hl: "butter",
    headline: "Deliver alerts",
    accent: "where you work.",
    summary:
      "Multi-provider email failover keeps notifications reliable while instant Slack, Discord, Telegram, and webhook guides connect your entire tool stack.",
    snippetLabel: "Dynamic Subject & Autoresponder",
    snippet: `Subject: New quote from {{name}} ({{company}})
Body: Hi {{name}}, thanks for reaching out! We'll reply within 24 hours.`,
    items: [
      { title: "Resend → Postmark Failover", desc: "Automatically fails over to Postmark if Resend experiences an outage or error.", benefit: "Higher reliability" },
      { title: "Dynamic {{field}} Templates", desc: "Inject any submitted field directly into email subjects and autoresponder messages.", benefit: "Personalized alerts" },
      { title: "Multiple Recipients & CC", desc: "Notify your sales, support, and ops addresses at the same time from a single form.", benefit: "Team alignment" },
      { title: "Autoresponder Confirmations", desc: "Send submitters a polite confirmation email automatically as soon as they submit.", benefit: "Instant trust" },
      { title: "Custom Brand Color & White-Label", desc: "Style notification emails and thank-you pages with your color and hide GetFormKit branding.", benefit: "Agency polish" },
      { title: "Slack, Discord & Telegram", desc: "Send instant formatted notifications directly to your team chat channels.", benefit: "Faster responses" },
      { title: "Zapier, Make, Sheets & Notion", desc: "Ready-to-paste webhook guides connect your forms to thousands of apps in minutes.", benefit: "Connect anything" },
    ],
  },
  {
    slug: "developers-mcp",
    label: "Developers & MCP",
    dot: "bg-[#fecdd3]",
    hl: "sky",
    headline: "Built for code",
    accent: "and AI agents.",
    summary:
      "Migrate from Web3Forms in one line, verify HMAC-signed webhooks with replay, automate via REST API, or plug straight into Claude/Cursor with native MCP.",
    snippetLabel: "Connect Claude / Cursor / ChatGPT (POST /mcp)",
    snippet: `{
  "mcpServers": {
    "getformkit": {
      "url": "https://api.getformkit.com/mcp",
      "headers": { "Authorization": "Bearer gfk_live_YOUR_KEY" }
    }
  }
}`,
    items: [
      { title: "Drop-in Web3Forms Migration", desc: "Keep access_key, subject, from_name, redirect, and botcheck—just swap one URL.", benefit: "60-second switch" },
      { title: "HMAC-SHA256 Signed Webhooks", desc: "Includes x-getformkit-timestamp & signature headers, cron backoff retries, and manual Replay.", benefit: "Never drop events" },
      { title: "Full REST API (/v1/*)", desc: "Create forms, read submissions, pull analytics, and manage team members programmatically.", benefit: "Headless ready" },
      { title: "Built-in Remote MCP Server", desc: "Exposes list_forms, create_form, list_submissions, update_submission, and get_analytics over JSON-RPC 2.0.", benefit: "AI-agent native" },
    ],
  },
  {
    slug: "teams-agency",
    label: "Teams & Agency",
    dot: "bg-[#fef08a]",
    hl: "lav",
    headline: "Built for teams",
    accent: "and client sites.",
    summary:
      "Invite teammates with clear roles, share zero-login magic-link portals with agency clients, and keep usage predictable with transparent plans.",
    snippetLabel: "Shareable Read-Only Client Portal",
    snippet: `https://getformkit.com/?portal=ptk_your_revocable_token
-> Shows only verified, non-spam inbox leads for that single client
-> Zero client login required · Revoke instantly anytime`,
    items: [
      { title: "Email, Google & GitHub Sign-In", desc: "PBKDF2-SHA256 password hashing, password reset links, and OAuth login with CSRF protection.", benefit: "Fast onboarding" },
      { title: "Workspace Team & Roles", desc: "Invite teammates with owner, admin, editor, or viewer roles inside your workspace.", benefit: "Structured access" },
      { title: "White-Label Client Portals", desc: "Generate and revoke private read-only inbox links for every client—zero passwords shared.", benefit: "No $9/mo add-on" },
      { title: "Usage Quotas & Paddle Billing", desc: "Real-time monthly submission counters with Free, Pro, AI Lead, and Agency tiers.", benefit: "No surprise bills" },
    ],
  },
];

interface FeaturesViewProps {
  initialSlug?: FeatureSlug;
  onOpenDashboard: () => void;
  onOpenCompare: () => void;
}

export function FeaturesView({
  initialSlug = "forms-pages",
  onOpenDashboard,
  onOpenCompare,
}: FeaturesViewProps) {
  const [activeSlug, setActiveSlug] = useState<FeatureSlug>(initialSlug);

  useEffect(() => {
    setActiveSlug(initialSlug);
  }, [initialSlug]);

  const page = FEATURE_PAGES.find((p) => p.slug === activeSlug) ?? FEATURE_PAGES[0]!;

  return (
    <div className="min-h-[calc(100dvh-160px)]">
      {/* Header */}
      <div className="gk-row bg-[#faf9f6] px-6 py-12 sm:px-10">
        <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#5d5b55]">
          Feature Pages · 7 Categories
        </span>
        <h1 className="mt-2.5 text-[clamp(30px,4vw,46px)] font-bold leading-[1.06] text-[#171614]">
          {page.headline}{" "}
          <span className={`gk-serif gk-hl gk-hl-${page.hl}`}>{page.accent}</span>
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#5d5b55] sm:text-base">
          {page.summary}
        </p>
      </div>

      {/* Category Switcher + Dedicated Feature Page Content */}
      <div className="grid lg:grid-cols-[240px_1fr]">
        <aside className="border-b border-[#e7e4dc] bg-[#faf9f6] p-3 lg:border-b-0 lg:border-r lg:p-4">
          <nav className="flex gap-1.5 overflow-x-auto lg:flex-col lg:space-y-1">
            {FEATURE_PAGES.map((item) => {
              const active = item.slug === page.slug;
              return (
                <button
                  key={item.slug}
                  type="button"
                  onClick={() => setActiveSlug(item.slug)}
                  className={`inline-flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] font-semibold transition ${
                    active
                      ? "bg-[#171614] text-white"
                      : "text-[#5d5b55] hover:bg-[#f3f1ec] hover:text-[#171614]"
                  }`}
                >
                  <span className={`h-2 w-2 rounded-full ${item.dot}`} />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </aside>

        <div className="bg-white p-6 sm:p-10">
          <div className="grid gap-4 sm:grid-cols-2">
            {page.items.map((feat) => (
              <div
                key={feat.title}
                className="flex flex-col justify-between rounded-xl border border-[#e7e4dc] bg-[#faf9f6] p-5 transition hover:border-[#171614]/40 hover:bg-white"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#171614] text-white">
                      <Check className="h-3 w-3" strokeWidth={2.5} />
                    </span>
                    <h2 className="text-sm font-bold text-[#171614]">{feat.title}</h2>
                  </div>
                  <p className="mt-2.5 text-xs leading-relaxed text-[#5d5b55]">{feat.desc}</p>
                </div>
                <span className="mt-4 inline-flex w-fit rounded-full border border-[#e7e4dc] bg-white px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#36342f]">
                  {feat.benefit}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-8 overflow-hidden rounded-xl border border-[#e7e4dc]">
            <div className="border-b border-[#e7e4dc] bg-[#faf9f6] px-4 py-2.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#5d5b55]">
              {page.snippetLabel}
            </div>
            <pre className="overflow-x-auto bg-[#171614] p-5 font-mono text-xs leading-relaxed text-[#f6f4ef]">
              {page.snippet}
            </pre>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <button type="button" onClick={onOpenDashboard} className="gk-btn-dark">
              Start free with GetFormKit
              <ArrowRight className="h-4 w-4" />
            </button>
            <button type="button" onClick={onOpenCompare} className="gk-btn-line">
              Compare against 8 tools
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
