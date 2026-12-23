import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Copy, FileText, Search } from "lucide-react";
import { INTEGRATION_DOC_PAGES } from "./integrationDocs.js";

export interface DocBlock {
  id: string;
  heading: string;
  body: string;
  bullets?: string[];
  steps?: string[];
  table?: { headers: string[]; rows: string[][] };
  tabs?: Array<{ label: string; code: string }>;
  codeLabel?: string;
  code?: string;
}

export interface DocPage {
  id: string;
  group: string;
  title: string;
  summary: string;
  blocks: DocBlock[];
}

const DOC_PAGES: DocPage[] = [
  {
    id: "introduction",
    group: "Start Here",
    title: "Introduction",
    summary:
      "GetFormKit is an edge-native form backend, AI lead inbox, and remote MCP server built on Cloudflare Workers, D1, and R2.",
    blocks: [
      {
        id: "what-is-getformkit",
        heading: "What is GetFormKit?",
        body: "Instead of building custom SMTP servers, rate limiters, and spam filters for every website, point your HTML form or fetch() call at POST https://api.getformkit.com/submit. GetFormKit validates, filters spam, stores submissions, sends email alerts with failover, triggers HMAC-signed webhooks, and exposes your workspace over MCP.",
        bullets: [
          "Drop-in Web3Forms compatibility: keep access_key, subject, from_name, replyto, redirect, and botcheck.",
          "Zero-CAPTCHA spam defense: invisible honeypot, timing checks, disposable email detection, and SHA-256 shared reputation.",
          "Built-in Remote MCP Server (POST /mcp) for Claude, Cursor, ChatGPT, and Antigravity.",
          "Built-in dark-mode-aware Thank-You page when no redirect URL is configured.",
        ],
      },
      {
        id: "architecture",
        heading: "How a submission flows",
        body: "Every request passes through edge rate limiting, payload sanitization, idempotency deduplication, domain allowlisting, spam scoring, optional AI triage, D1 persistence, email failover (Resend → Postmark), and webhook delivery with automatic cron retries.",
      },
    ],
  },
  {
    id: "installation",
    group: "Getting Started",
    title: "Installation",
    summary: "Go from zero to your first verified form submission in under 60 seconds.",
    blocks: [
      {
        id: "step-1-access-key",
        heading: "Step 01: Get Access Key",
        body: "Open the Dashboard, click New Form, enter your form name and notification email, and copy your UUID access_key. Click Verify Email inside Forms to enable outbound email alerts.",
      },
      {
        id: "step-2-create-form",
        heading: "Step 02: Create HTML Form",
        body: "Point your form's action attribute to https://api.getformkit.com/submit with method='POST'. Switch between the Basic and Advanced examples below.",
        tabs: [
          {
            label: "Basic Example",
            code: `<form action="https://api.getformkit.com/submit" method="POST">
  <input type="hidden" name="access_key" value="YOUR_ACCESS_KEY" />

  <input type="text" name="name" placeholder="Your name" required />
  <input type="email" name="email" placeholder="you@site.com" required />
  <textarea name="message" placeholder="Your message" required></textarea>

  <button type="submit">Send Message</button>
</form>`,
          },
          {
            label: "Advanced Example",
            code: `<form action="https://api.getformkit.com/submit" method="POST">
  <!-- Required access key -->
  <input type="hidden" name="access_key" value="YOUR_ACCESS_KEY" />
  <!-- Dynamic email subject using submitted field -->
  <input type="hidden" name="subject" value="New lead from {{name}}" />
  <input type="hidden" name="from_name" value="Acme Website" />
  <!-- Optional redirect URL (omit to show built-in Thank-You page) -->
  <input type="hidden" name="redirect" value="https://acme.dev/thanks" />
  <!-- Invisible honeypot + timing guard -->
  <input type="checkbox" name="botcheck" tabindex="-1" style="display:none" />
  <input type="hidden" name="_form_loaded_at" id="gfk-ts" />

  <input type="text" name="name" required />
  <input type="email" name="email" required />
  <textarea name="message" required></textarea>
  <button type="submit">Send Message</button>
</form>
<script>document.getElementById("gfk-ts").value = String(Date.now());</script>`,
          },
        ],
      },
      {
        id: "step-3-verify",
        heading: "Step 03: Test & Go Live",
        body: "Submit the form once from your browser or use our Migrate page tester. You'll receive either the clean dark-mode Thank-You page, a 303 redirect to your URL, or HTTP 200 JSON when Accept: application/json is sent.",
      },
    ],
  },
  {
    id: "frameworks",
    group: "Getting Started",
    title: "JS Frameworks",
    summary: "Async fetch() examples for React, Next.js, and Astro with Idempotency-Key protection.",
    blocks: [
      {
        id: "react-nextjs",
        heading: "React & Next.js",
        body: "Include Accept: application/json so the Worker returns structured JSON instead of an HTML redirect, and send a fresh Idempotency-Key header per submit so double-clicks never create duplicate leads.",
        tabs: [
          {
            label: "React (fetch)",
            code: `async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
  e.preventDefault();
  const body = Object.fromEntries(new FormData(e.currentTarget).entries());
  const res = await fetch("https://api.getformkit.com/submit", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Accept": "application/json",
      "Idempotency-Key": crypto.randomUUID(),
    },
    body: JSON.stringify({ ...body, access_key: "YOUR_ACCESS_KEY" }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Submit failed");
}`,
          },
          {
            label: "Astro",
            code: `<form action="https://api.getformkit.com/submit" method="POST">
  <input type="hidden" name="access_key" value={import.meta.env.PUBLIC_FORMKIT_KEY} />
  <input type="checkbox" name="botcheck" class="hidden" />
  <input type="email" name="email" required />
  <textarea name="message" required></textarea>
  <button type="submit">Send</button>
</form>`,
          },
        ],
      },
    ],
  },
  {
    id: "options-reference",
    group: "Customizations",
    title: "Options Reference",
    summary: "Complete list of reserved field names supported by POST /submit.",
    blocks: [
      {
        id: "reserved-fields",
        heading: "Reserved Fields",
        body: "Every reserved field is processed by the API and excluded from cluttering custom fields. Any other input name you include is preserved automatically.",
        table: {
          headers: ["Field", "Required", "Description"],
          rows: [
            ["access_key", "Yes*", "Form UUID (*or pass in URL /submit/:accessKey)"],
            ["subject", "No", "Email subject; supports {{field}} interpolation"],
            ["from_name", "No", "Sender display name in Inbox & alerts"],
            ["replyto / email", "No", "Used for Reply-To header & autoresponders"],
            ["redirect", "No", "Post-submit redirect URL (http/https only)"],
            ["botcheck / _gotcha", "No", "Hidden honeypot spam trap field"],
            ["_form_loaded_at", "No", "Unix ms timestamp for bot timing checks"],
            ["utm_source / medium / campaign", "No", "Optional explicit attribution overrides"],
          ],
        },
      },
    ],
  },
  {
    id: "file-uploads",
    group: "Customizations",
    title: "File Uploads",
    summary: "Secure attachment uploads stored in Cloudflare R2 (Pro+ plans).",
    blocks: [
      {
        id: "multipart-setup",
        heading: "Accepting Attachments",
        body: "Set enctype='multipart/form-data' on your form. Files are capped at 10 MB each (20 MB total request cap). Dangerous executable extensions (.exe, .sh, .bat, .php, .js) are blocked automatically.",
        codeLabel: "HTML File Upload",
        code: `<form action="https://api.getformkit.com/submit" method="POST" enctype="multipart/form-data">
  <input type="hidden" name="access_key" value="YOUR_ACCESS_KEY" />
  <input type="file" name="resume" accept=".pdf,.png,.jpg,.jpeg" required />
  <button type="submit">Upload</button>
</form>`,
      },
    ],
  },
  {
    id: "spam-security",
    group: "Security",
    title: "Spam & CAPTCHAs",
    summary: "Multi-layer invisible spam defense with optional Turnstile, hCaptcha, and reCAPTCHA v3.",
    blocks: [
      {
        id: "layers",
        heading: "Defense Layers",
        body: "Every submission runs through honeypot detection, timing heuristics, blocked keywords, disposable email checks, and one-way SHA-256 shared spam reputation before optionally running AI triage.",
      },
      {
        id: "captcha-tokens",
        heading: "Supported CAPTCHA Fields",
        body: "Turn on Require a CAPTCHA in Forms → Settings, choose a provider, and save its secret key. Your page must then send the matching token below. If you self-host, you can also set the matching secret on your Cloudflare Worker.",
        table: {
          headers: ["Provider", "Field Name", "Worker Secret"],
          rows: [
            ["Cloudflare Turnstile", "cf-turnstile-response", "TURNSTILE_SECRET_KEY"],
            ["hCaptcha", "h-captcha-response", "HCAPTCHA_SECRET_KEY"],
            ["Google reCAPTCHA v3", "g-recaptcha-response", "RECAPTCHA_SECRET_KEY"],
          ],
        },
      },
      {
        id: "form-filters",
        heading: "Filters & Domain Lock",
        body: "Set these per form in Forms → Settings.",
        bullets: [
          "Allowed domains: only those sites and their subdomains can submit. Requests that send no Origin or Referer header, such as server-side calls, are rejected while the list is in use.",
          "Blocked keywords: matching submissions go to Spam.",
          "Custom honeypot field: a hidden input that marks the submission as spam when filled in.",
        ],
      },
    ],
  },
  {
    id: "routing-rules",
    group: "Customizations",
    title: "Recipients, Rules & Retention",
    summary: "Send leads to the right people, and control how long they are kept.",
    blocks: [
      {
        id: "recipients",
        heading: "Recipients and CC",
        body: "Add extra recipients and CC addresses in Forms → Settings. Free forms have one recipient; Pro allows 5, AI Lead 10, and Agency 20.",
      },
      {
        id: "if-then-rules",
        heading: "If / Then Rules",
        body: "Each rule checks one submitted field. Use the input's name attribute, or subject, email, or from_name. Matching ignores upper and lower case.",
        table: {
          headers: ["Action", "Result"],
          rows: [
            ["also email", "Sends the alert to another address too (Pro and up)"],
            ["alert Slack / Discord", "That channel then receives only submissions that match one of its rules"],
            ["mark urgent", "Sets urgency to 10/10"],
            ["mark as spam", "Moves the submission to Spam and sends no alerts"],
          ],
        },
      },
      {
        id: "retention",
        heading: "Retention and Deletion",
        body: "Set a number of days per form to delete submissions and their files earlier than your plan limit. You can also delete a single submission from the Inbox. Both are permanent.",
      },
    ],
  },
  {
    id: "team-roles",
    group: "Reference",
    title: "Team Roles",
    summary: "What each workspace role can do.",
    blocks: [
      {
        id: "roles",
        heading: "Roles",
        body: "Invite people under Account & API. After accepting, they sign in with the invited address, verify it, and pick your workspace from the Workspace menu on the same page.",
        table: {
          headers: ["Role", "Access"],
          rows: [
            ["viewer", "Read submissions, forms, and analytics"],
            ["editor", "Also manage leads, forms, and webhooks"],
            ["admin", "Also delete forms and manage the team and API keys"],
            ["owner", "Everything"],
          ],
        },
      },
    ],
  },
  ...INTEGRATION_DOC_PAGES,
  {
    id: "webhooks",
    group: "Developers",
    title: "Webhooks & HMAC",
    summary: "Signed JSON webhooks with exponential-backoff retries and manual Replay.",
    blocks: [
      {
        id: "headers",
        heading: "Signature Headers",
        body: "Verify every incoming webhook against `${timestamp}.${rawBody}` using HMAC-SHA256 and your whsec_ signing secret. Reject timestamps older than 300 seconds.",
        codeLabel: "verify-webhook.ts",
        code: `const ts = req.headers.get("x-getformkit-timestamp") || "";
const sig = (req.headers.get("x-getformkit-signature") || "").replace(/^v1=/, "");
const rawBody = await req.text();
const payload = \`\${ts}.\${rawBody}\`;
// Compare constant-time HMAC-SHA256(whsec, payload) === sig`,
      },
    ],
  },
  {
    id: "api-reference",
    group: "Developers",
    title: "Submissions & REST API",
    summary: "Programmatic access to forms, inbox items, exports, analytics, and teams.",
    blocks: [
      {
        id: "endpoints",
        heading: "Authenticated Endpoints (/v1/*)",
        body: "Pass Authorization: Bearer gfk_live_... (or session token gfs_...) on every request.",
        table: {
          headers: ["Endpoint", "Purpose"],
          rows: [
            ["GET / POST /v1/forms", "List or create forms"],
            ["PATCH / DELETE /v1/forms/:id", "Update settings/branding or delete"],
            ["GET /v1/submissions", "List submissions (?formId=&status=&q=&limit=&cursor=)"],
            ["PATCH /v1/submissions/:id", "Update status, starred, or internalNote"],
            ["DELETE /v1/submissions/:id", "Permanently delete a submission and its files"],
            ["GET /v1/submissions/:id/timeline", "Audit lifecycle + SHA-256 hashes"],
            ["GET /v1/submissions/export", "Download CSV or JSON"],
            ["GET /v1/analytics/overview", "Totals, 14-day trend, countries, UTM, devices"],
            ["GET /v1/team · POST /v1/team/invite", "Manage workspace roles"],
          ],
        },
      },
    ],
  },
  {
    id: "mcp-server",
    group: "Developers",
    title: "Remote MCP Server",
    summary: "Connect Claude, Cursor, the OpenAI API, and other MCP clients directly to POST /mcp.",
    blocks: [
      {
        id: "mcp-config",
        heading: "Quick Setup",
        body: "Exposes 5 live JSON-RPC 2.0 tools: list_forms, create_form, list_submissions, update_submission, and get_analytics. Create your key under Account & API → API Keys. For exact steps per tool, see Connect AI & Agents.",
        codeLabel: "mcp.json",
        code: `{
  "mcpServers": {
    "getformkit": {
      "url": "https://api.getformkit.com/mcp",
      "headers": { "Authorization": "Bearer gfk_live_YOUR_KEY" }
    }
  }
}`,
      },
    ],
  },
  {
    id: "troubleshooting",
    group: "Reference",
    title: "Rate Limits & Errors",
    summary: "Understand sliding-window limits and HTTP status codes.",
    blocks: [
      {
        id: "codes",
        heading: "HTTP Status Reference",
        body: "Every error returns structured JSON with explicit messages so debugging is fast.",
        table: {
          headers: ["Code / Route", "Meaning"],
          rows: [
            ["POST /submit", "20 requests / min per IP"],
            ["/auth/*", "10 requests / 15 min per IP"],
            ["POST /mcp", "60 requests / min per IP"],
            ["400", "Invalid payload, missing access_key, or blocked extension"],
            ["401", "Missing or invalid Bearer token"],
            ["403", "Domain blocked, CAPTCHA failed, or suspended workspace"],
            ["429", "Rate limit or monthly quota reached"],
          ],
        },
      },
    ],
  },
];

interface DocsViewProps {
  /** Opens the page containing this block and scrolls to it */
  initialBlockId?: string | null;
}

export function DocsView({ initialBlockId }: DocsViewProps) {
  const [activeId, setActiveId] = useState(
    () =>
      DOC_PAGES.find((p) => p.blocks.some((b) => b.id === initialBlockId))?.id ?? DOC_PAGES[1]!.id
  );
  const [query, setQuery] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedPage, setCopiedPage] = useState(false);
  const [tabIdx, setTabIdx] = useState<Record<string, number>>({});
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialBlockId) document.getElementById(initialBlockId)?.scrollIntoView();
  }, [initialBlockId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return DOC_PAGES;
    return DOC_PAGES.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q) ||
        p.blocks.some((b) => b.heading.toLowerCase().includes(q) || b.body.toLowerCase().includes(q))
    );
  }, [query]);

  const activeIndex = Math.max(0, filtered.findIndex((p) => p.id === activeId));
  const active = filtered[activeIndex] ?? filtered[0] ?? DOC_PAGES[0]!;
  const prevPage = activeIndex > 0 ? filtered[activeIndex - 1] : null;
  const nextPage = activeIndex < filtered.length - 1 ? filtered[activeIndex + 1] : null;
  const groups = Array.from(new Set(filtered.map((p) => p.group)));

  const copyCode = async (text: string, id: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const copyPageMarkdown = async () => {
    const md = [
      `# ${active.title}`,
      active.summary,
      ...active.blocks.map((b) =>
        [
          `## ${b.heading}\n${b.body}`,
          b.steps?.map((step, i) => `${i + 1}. ${step}`).join("\n"),
          ...(b.steps
            ? (b.tabs ?? (b.code ? [{ label: b.codeLabel || "Snippet", code: b.code }] : [])).map(
                (t) => `${t.label}:\n\n\`\`\`\n${t.code}\n\`\`\``
              )
            : []),
        ]
          .filter(Boolean)
          .join("\n\n")
      ),
    ].join("\n\n");
    await navigator.clipboard.writeText(md);
    setCopiedPage(true);
    setTimeout(() => setCopiedPage(false), 1500);
  };

  return (
    <div className="grid min-h-[calc(100dvh-160px)] lg:grid-cols-[248px_1fr_210px]">
      {/* Left Sidebar (GitBook-style) */}
      <aside className="border-b border-[#e7e4dc] bg-[#faf9f6] p-4 lg:border-b-0 lg:border-r">
        <div className="relative mb-5">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[#8c8980]" />
          <input
            ref={searchRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search..."
            className="w-full rounded-lg border border-[#e7e4dc] bg-white py-2 pl-8 pr-12 text-xs text-[#171614] outline-none transition focus:border-[#171614]"
          />
          <kbd className="pointer-events-none absolute right-2 top-1.5 rounded border border-[#e7e4dc] bg-[#faf9f6] px-1.5 py-0.5 font-mono text-[9px] font-semibold text-[#8c8980]">
            Ctrl K
          </kbd>
        </div>

        <nav className="space-y-5">
          {groups.map((grp) => (
            <div key={grp}>
              <p className="mb-1.5 px-2 font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[#8c8980]">
                {grp}
              </p>
              <div className="space-y-0.5">
                {filtered
                  .filter((p) => p.group === grp)
                  .map((p) => {
                    const isActive = p.id === active.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setActiveId(p.id);
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        className={`block w-full rounded-lg px-2.5 py-1.5 text-left text-[13px] transition ${
                          isActive
                            ? "bg-[#fefce8] font-semibold text-[#171614] shadow-[inset_2px_0_0_#171614]"
                            : "font-medium text-[#5d5b55] hover:bg-[#f3f1ec] hover:text-[#171614]"
                        }`}
                      >
                        {p.title}
                      </button>
                    );
                  })}
              </div>
            </div>
          ))}
        </nav>

        <div className="mt-8 rounded-xl border border-[#e7e4dc] bg-white px-3 py-2.5 text-[11px] font-medium text-[#5d5b55]">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#171614]">
            <FileText className="h-3.5 w-3.5" />
            GetFormKit Docs
          </span>
          <p className="mt-0.5 text-[10px] text-[#8c8980]">Built natively — zero third-party fees</p>
        </div>
      </aside>

      {/* Center Content Pane */}
      <main className="min-w-0 bg-white px-6 py-10 sm:px-12">
        <div className="max-w-3xl">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[11px] font-semibold text-[#8c8980]">
              {active.group}
            </span>
            <button
              type="button"
              onClick={() => void copyPageMarkdown()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#e7e4dc] bg-[#faf9f6] px-2.5 py-1 text-[11px] font-semibold text-[#36342f] transition hover:border-[#171614] hover:bg-white"
            >
              {copiedPage ? <Check className="h-3 w-3 text-[#15803d]" /> : <Copy className="h-3 w-3" />}
              {copiedPage ? "Copied Markdown" : "Copy page"}
            </button>
          </div>

          <h1 className="mt-2 text-3xl font-bold tracking-[-0.03em] text-[#171614] sm:text-4xl">
            {active.title}
          </h1>
          <p className="mt-2.5 text-base leading-relaxed text-[#5d5b55]">{active.summary}</p>

          <div className="mt-10 space-y-10">
            {active.blocks.map((block) => {
              const selectedTab = tabIdx[block.id] ?? 0;
              const tabCode = block.tabs?.[selectedTab]?.code;
              return (
                <section key={block.id} id={block.id} className="scroll-mt-20">
                  <h2 className="text-xl font-bold tracking-[-0.02em] text-[#171614]">
                    {block.heading}
                  </h2>
                  <p className="mt-2 text-[14.5px] leading-relaxed text-[#36342f]">{block.body}</p>

                  {block.bullets && (
                    <ul className="mt-3 space-y-2 text-sm text-[#36342f]">
                      {block.bullets.map((b) => (
                        <li key={b} className="flex items-start gap-2.5">
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#171614]" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {block.steps && (
                    <ol className="mt-4 space-y-2.5 text-sm leading-relaxed text-[#36342f]">
                      {block.steps.map((step, i) => (
                        <li key={step} className="flex items-start gap-3">
                          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#171614] font-mono text-[10px] font-bold text-white">
                            {i + 1}
                          </span>
                          <span className="min-w-0 break-words">{step}</span>
                        </li>
                      ))}
                    </ol>
                  )}

                  {block.table && (
                    <div className="mt-5 overflow-x-auto rounded-xl border border-[#e7e4dc]">
                      <table className="w-full min-w-[460px] text-left text-xs">
                        <thead className="border-b border-[#e7e4dc] bg-[#faf9f6] text-[11px] uppercase tracking-wider text-[#5d5b55]">
                          <tr>
                            {block.table.headers.map((h) => (
                              <th key={h} className="px-4 py-2.5 font-semibold">
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#e7e4dc] text-[#36342f]">
                          {block.table.rows.map((row) => (
                            <tr key={row[0]}>
                              {row.map((cell, idx) => (
                                <td
                                  key={`${row[0]}-${idx}`}
                                  className={`px-4 py-2.5 ${
                                    idx === 0 ? "font-mono font-semibold text-[#171614]" : ""
                                  }`}
                                >
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {block.tabs && (
                    <div className="mt-5 overflow-hidden rounded-xl border border-[#e7e4dc]">
                      <div className="flex items-center justify-between border-b border-[#e7e4dc] bg-[#faf9f6] px-2 pt-2">
                        <div className="flex gap-1">
                          {block.tabs.map((t, i) => (
                            <button
                              key={t.label}
                              type="button"
                              onClick={() => setTabIdx((prev) => ({ ...prev, [block.id]: i }))}
                              className={`rounded-t-lg px-3 py-1.5 text-xs font-semibold transition ${
                                selectedTab === i
                                  ? "border border-b-0 border-[#e7e4dc] bg-white text-[#171614]"
                                  : "text-[#5d5b55] hover:text-[#171614]"
                              }`}
                            >
                              {t.label}
                            </button>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => void copyCode(tabCode || "", block.id)}
                          className="mb-1.5 inline-flex items-center gap-1 rounded border border-[#d6d2c7] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#171614]"
                        >
                          {copiedId === block.id ? <Check className="h-3 w-3 text-[#15803d]" /> : <Copy className="h-3 w-3" />}
                          {copiedId === block.id ? "Copied" : "Copy"}
                        </button>
                      </div>
                      <pre className="overflow-x-auto bg-[#171614] p-5 font-mono text-xs leading-relaxed text-[#f6f4ef]">
                        {tabCode}
                      </pre>
                    </div>
                  )}

                  {block.code && !block.tabs && (
                    <div className="mt-5 overflow-hidden rounded-xl border border-[#e7e4dc]">
                      <div className="flex items-center justify-between border-b border-[#e7e4dc] bg-[#faf9f6] px-4 py-2">
                        <span className="font-mono text-[11px] font-semibold text-[#5d5b55]">
                          {block.codeLabel || "Snippet"}
                        </span>
                        <button
                          type="button"
                          onClick={() => void copyCode(block.code!, block.id)}
                          className="inline-flex items-center gap-1 rounded border border-[#d6d2c7] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#171614]"
                        >
                          {copiedId === block.id ? <Check className="h-3 w-3 text-[#15803d]" /> : <Copy className="h-3 w-3" />}
                          {copiedId === block.id ? "Copied" : "Copy"}
                        </button>
                      </div>
                      <pre className="overflow-x-auto bg-[#171614] p-5 font-mono text-xs leading-relaxed text-[#f6f4ef]">
                        {block.code}
                      </pre>
                    </div>
                  )}
                </section>
              );
            })}
          </div>

          {/* Prev / Next Navigation */}
          <div className="mt-14 grid gap-3 border-t border-[#e7e4dc] pt-6 sm:grid-cols-2">
            {prevPage ? (
              <button
                type="button"
                onClick={() => {
                  setActiveId(prevPage.id);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="flex flex-col items-start rounded-xl border border-[#e7e4dc] bg-[#faf9f6] p-4 text-left transition hover:border-[#171614] hover:bg-white"
              >
                <span className="inline-flex items-center gap-1 text-[11px] text-[#8c8980]">
                  <ArrowLeft className="h-3 w-3" />
                  Previous
                </span>
                <span className="mt-1 text-sm font-bold text-[#171614]">{prevPage.title}</span>
              </button>
            ) : (
              <div />
            )}
            {nextPage && (
              <button
                type="button"
                onClick={() => {
                  setActiveId(nextPage.id);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="flex flex-col items-end rounded-xl border border-[#e7e4dc] bg-[#faf9f6] p-4 text-right transition hover:border-[#171614] hover:bg-white"
              >
                <span className="inline-flex items-center gap-1 text-[11px] text-[#8c8980]">
                  Next
                  <ArrowRight className="h-3 w-3" />
                </span>
                <span className="mt-1 text-sm font-bold text-[#171614]">{nextPage.title}</span>
              </button>
            )}
          </div>
        </div>
      </main>

      {/* Right Sidebar: On This Page (GitBook TOC) */}
      <aside className="hidden border-l border-[#e7e4dc] bg-white px-5 py-10 lg:block">
        <div className="sticky top-20">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[#8c8980]">
            On this page
          </p>
          <ul className="mt-3 space-y-2 border-l border-[#e7e4dc] pl-3 text-xs">
            {active.blocks.map((b) => (
              <li key={b.id}>
                <a
                  href={`#${b.id}`}
                  className="text-[#5d5b55] transition hover:font-semibold hover:text-[#171614]"
                >
                  {b.heading}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}
