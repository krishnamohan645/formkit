import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Clock } from "lucide-react";

export interface BlogSection {
  heading: string;
  body: string;
  bullets?: string[];
}

export interface BlogTable {
  caption: string;
  headers: string[];
  rows: string[][];
}

export interface BlogPost {
  slug: string;
  title: string;
  category:
    | "Migration"
    | "Comparison"
    | "AI & MCP"
    | "Security"
    | "Guides"
    | "Agencies"
    | "GEO / Regional";
  readTime: string;
  updated: string;
  dot: string;
  metaDescription: string;
  quickAnswer: string;
  takeaways: string[];
  sections: BlogSection[];
  table?: BlogTable;
  code?: { label: string; content: string };
  faqs: Array<{ q: string; a: string }>;
}

const BLOG_CATEGORIES = [
  "All",
  "Migration",
  "Comparison",
  "AI & MCP",
  "Security",
  "Guides",
  "Agencies",
  "GEO / Regional",
] as const;

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: "migrate-from-web3forms-in-60-seconds",
    title: "How to Migrate from Web3Forms in 60 Seconds (1-Line Diff)",
    category: "Migration",
    readTime: "7 min read",
    updated: "2026-12-22",
    dot: "bg-[#bbf7d0]",
    metaDescription:
      "Step-by-step guide to migrating HTML, React, Next.js, and Astro forms from Web3Forms to GetFormKit by changing a single endpoint URL with zero field rewrites.",
    quickAnswer:
      "To migrate from Web3Forms to GetFormKit, replace https://api.web3forms.com/submit with https://api.getformkit.com/submit in your form action attribute or fetch() request. Every standard field name—access_key, subject, from_name, replyto, redirect, botcheck, and CAPTCHA tokens—works identically without rewriting your frontend.",
    takeaways: [
      "Zero HTML or JS field rewrites required: reserved fields match Web3Forms 1:1.",
      "Move from 30-day free history to 90 days free (up to 3 years on Agency).",
      "Replace intrusive hCaptcha puzzles with invisible honeypot + Turnstile.",
      "Gain automatic Resend → Postmark failover, HMAC webhook replay, and POST /mcp.",
    ],
    sections: [
      {
        heading: "Why teams migrate off Web3Forms",
        body: "Web3Forms popularized zero-backend HTML forms, and it works well for a single hobby contact form. However, once a site or agency starts handling real revenue-generating leads, four practical gaps show up quickly: short 30-day history on Free, paid add-ons for branding removal ($9/mo) and extra seats ($5/seat/mo), limited visibility when an email or webhook fails, and zero built-in AI or MCP agent workflows.",
        bullets: [
          "3× longer free history: 90 days of searchable inbox submissions instead of 30 days.",
          "Dual email reliability: Resend primary delivery with automatic Postmark failover.",
          "Webhook confidence: HMAC-SHA256 signing, response logs, exponential backoff, and manual Replay.",
          "Zero add-on shock: white-label client portals are bundled on Agency without per-site fees.",
        ],
      },
      {
        heading: "Step 1: Create a form and copy your access_key",
        body: "Sign in to your GetFormKit workspace and click New Form. Enter a clear form name (for example, 'Marketing Site Contact') and the notification email address where leads should be sent. Copy the generated UUID access_key. Make sure to click Verify Email so outbound notifications are unlocked—this anti-abuse safeguard protects sender reputation across all customers.",
      },
      {
        heading: "Step 2: Swap the single endpoint URL",
        body: "Open your HTML template, React component, Next.js page, or Astro layout. Leave every input name, CSS class, hidden field, and botcheck checkbox untouched. Simply replace the endpoint URL with https://api.getformkit.com/submit and paste your new access_key.",
        bullets: [
          "Plain HTML forms: update the action attribute and optionally leave redirect blank to use the built-in dark-mode-aware Thank-You page.",
          "React / Next.js / Astro fetch(): send JSON with Accept: application/json and optionally include an Idempotency-Key header to prevent duplicate leads on double-click.",
          "File uploads: send multipart/form-data (up to 10 MB per file, 20 MB total request cap).",
        ],
      },
      {
        heading: "Step 3: Verify live before shipping",
        body: "Before touching production DNS or removing your old endpoint, open the Migrate page inside GetFormKit and run a live test submission from the browser. Confirm that the API returns HTTP 200 with success: true, check that your spam score stays low, verify the submission appears in your Inbox with attribution tags (country, device, UTM), and confirm your email alert or webhook fired cleanly.",
      },
    ],
    table: {
      caption: "Web3Forms vs GetFormKit migration compatibility",
      headers: ["Field / Feature", "Web3Forms", "GetFormKit"],
      rows: [
        ["access_key", "Required UUID", "Supported identically"],
        ["subject / from_name / replyto", "Supported", "Supported + {{field}} variables"],
        ["botcheck / _gotcha", "Honeypot", "Supported + custom honeypot field"],
        ["redirect", "Custom URL", "Custom URL + built-in Thank-You page"],
        ["Free submission history", "30 days", "90 days (3× longer)"],
        ["Built-in Remote MCP Server", "—", "Included (POST /mcp)"],
      ],
    },
    code: {
      label: "1-line HTML migration diff",
      content: `- <form action="https://api.web3forms.com/submit" method="POST">
+ <form action="https://api.getformkit.com/submit" method="POST">
    <input type="hidden" name="access_key" value="YOUR_GETFORMKIT_KEY" />
    <input type="hidden" name="subject" value="New lead from {{name}}" />
    <input type="checkbox" name="botcheck" style="display:none" />
    <input type="text" name="name" required />
    <input type="email" name="email" required />
    <textarea name="message" required></textarea>
    <button type="submit">Send Message</button>
  </form>`,
    },
    faqs: [
      {
        q: "Do I need to rename any existing HTML form inputs?",
        a: "No. GetFormKit preserves Web3Forms field names including access_key, subject, from_name, replyto, redirect, botcheck, and _gotcha so migration takes under a minute.",
      },
      {
        q: "What happens if a visitor double-clicks the submit button?",
        a: "When you pass an Idempotency-Key header in fetch() requests, GetFormKit detects the replay and returns the original submission ID without creating a duplicate lead or sending a second email.",
      },
      {
        q: "Does GetFormKit support Turnstile, hCaptcha, and reCAPTCHA v3?",
        a: "Yes. All three CAPTCHA providers are supported and verified server-side on every submission.",
      },
      {
        q: "Can I migrate multiple client websites at once?",
        a: "Yes. Create one form per client inside your workspace, lock allowed domains per form, and optionally generate a read-only white-label magic-link portal for each client.",
      },
    ],
  },
  {
    slug: "best-formspree-alternatives-2027",
    title: "Best Formspree Alternatives in 2027 (Honest Feature Comparison)",
    category: "Comparison",
    readTime: "8 min read",
    updated: "2026-12-22",
    dot: "bg-[#bae6fd]",
    metaDescription:
      "Detailed comparison of the best Formspree alternatives in 2027—GetFormKit, Web3Forms, Formspark, Basin, and Tally—covering free limits, spam shields, webhooks, and AI/MCP.",
    quickAnswer:
      "The best Formspree alternative depends on your primary workflow: GetFormKit is strongest for developers and agencies who want 500 free submissions/mo (10× Formspree's 50), 90-day history, built-in remote MCP (POST /mcp), and white-label client portals. Tally shines for Notion-style multi-step surveys, while Basin fits traditional agency form routing.",
    takeaways: [
      "Formspree Free caps at just 50 monthly submissions—easy to exhaust with a single marketing page.",
      "GetFormKit Free gives 500 submissions/mo, 10 forms, 90-day history, exports, analytics, and MCP.",
      "For agencies, bundled white-label portals beat paying per-client or per-seat add-ons.",
      "Always evaluate delivery reliability (email failover + webhook replay), not just raw form counts.",
    ],
    sections: [
      {
        heading: "Why teams look beyond Formspree",
        body: "Formspree is one of the oldest names in hosted form backends and remains reliable for simple contact forms. Where teams feel squeezed is the jump in cost as soon as a site gains real traffic or needs team workflows: the Free tier caps at 50 monthly submissions, Personal ($15/mo) only raises that to 200 submissions, and many plugin integrations, custom spam rules, and team features require stepping up to Professional ($30/mo) or Business ($90/mo).",
      },
      {
        heading: "How to evaluate a form backend in 2027",
        body: "Before moving production leads to any vendor, score it across five operational dimensions rather than landing-page slogans: spam accuracy without hurting UX, delivery failover if an email API goes down, webhook observability and replay, data ownership via unrestricted CSV/JSON exports, and AI readiness (MCP or clean REST APIs).",
        bullets: [
          "Spam UX: invisible honeypots + timing heuristics + Cloudflare Turnstile preserve conversion rates.",
          "Reliability: dual email provider failover (Resend → Postmark) protects high-value leads.",
          "Transparency: immutable submission timelines show received → scored → rules → email sent.",
          "AI-era access: native remote MCP (POST /mcp) lets Claude, Cursor, and ChatGPT inspect leads safely.",
        ],
      },
      {
        heading: "Top alternatives compared honestly",
        body: "GetFormKit blends headless developer ergonomics with a no-code visual builder, hosted Thank-You page, 14-day attribution analytics, and native MCP. Web3Forms is a lightweight option for pure HTML sites on a tight budget, though its white-label branding and seats cost extra. Formspark keeps pricing simple with a nice hosted Thank-You page. Tally excels when you need visual multi-page surveys rather than an API endpoint.",
      },
      {
        heading: "Migrating without losing a single lead",
        body: "Run both backends in parallel only if you have custom middleware—otherwise, switch one low-traffic form first (like a footer feedback widget), submit a test lead, verify webhook HMAC signatures, and then swap your main contact form.",
      },
    ],
    table: {
      caption: "Formspree vs top alternatives at a glance (2027)",
      headers: ["Platform", "Free Limit", "Exports on Free", "MCP Server", "Best For"],
      rows: [
        ["GetFormKit", "500 / mo", "CSV + JSON", "Built-in (POST /mcp)", "Devs, AI workflows & agencies"],
        ["Formspree", "50 / mo", "Limited", "No", "Legacy simple sites"],
        ["Web3Forms", "250 / mo", "CSV", "No", "Simple static HTML"],
        ["Formspark", "Limited trial", "CSV + JSON", "Coding guides", "Lightweight hosted pages"],
        ["Tally", "Generous", "CSV", "No", "Notion-style surveys"],
      ],
    },
    faqs: [
      {
        q: "Is 500 free submissions/mo enough for a new SaaS site?",
        a: "Yes. Most early-stage SaaS sites and agency portfolios receive 50–300 real inquiries per month after spam is filtered out—making 500/mo comfortable for launch.",
      },
      {
        q: "Does GetFormKit lock CSV or JSON exports behind a paid plan?",
        a: "No. Both formula-safe CSV and structured JSON exports are available on every tier, including Free.",
      },
      {
        q: "Can I use GetFormKit alongside Zapier, Make, or n8n?",
        a: "Yes. Every plan includes HMAC-SHA256 signed webhooks that connect cleanly to Zapier, Make, n8n, Google Sheets, Notion, Airtable, and HubSpot.",
      },
    ],
  },
  {
    slug: "connect-html-forms-to-claude-cursor-mcp",
    title: "How to Connect HTML Forms to Claude, Cursor & ChatGPT via MCP",
    category: "AI & MCP",
    readTime: "7 min read",
    updated: "2026-12-22",
    dot: "bg-[#e9d5ff]",
    metaDescription:
      "Complete guide to connecting your website forms directly to Claude, Cursor, ChatGPT, and Antigravity using GetFormKit's built-in remote MCP server (POST /mcp).",
    quickAnswer:
      "Add GetFormKit's remote MCP endpoint (https://api.getformkit.com/mcp) and your Bearer API key (gfk_live_...) to your mcp.json configuration. Your AI assistant immediately gains 5 live workspace tools: list_forms, create_form, list_submissions, update_submission, and get_analytics.",
    takeaways: [
      "Zero local Node/Docker bridge required: MCP runs directly inside the Cloudflare Worker.",
      "Authenticated with scoped Bearer API keys (gfk_live_...) stored as SHA-256 hashes.",
      "Supports JSON-RPC 2.0 protocol methods: initialize, tools/list, and tools/call.",
      "Works across Claude Desktop, Claude Code, Cursor, ChatGPT, and Antigravity.",
    ],
    sections: [
      {
        heading: "What is MCP and why does it matter for forms?",
        body: "Model Context Protocol (MCP) is an open standard that lets AI assistants call live tools in your workspace safely. Instead of copying and pasting CSV files into ChatGPT or manually checking a dashboard ten times a day, your AI assistant can query unread submissions, filter spam, star high-intent buyers, add internal notes, and even spin up a new form endpoint while you code.",
      },
      {
        heading: "Step 1: Grab your Bearer API key",
        body: "Log in to your GetFormKit dashboard and open Account & API. Copy your workspace Bearer token (gfk_live_...) or session token (gfs_...). Never commit API keys to public Git repositories—store them in your local MCP config or environment variables.",
      },
      {
        heading: "Step 2: Add GetFormKit to mcp.json",
        body: "Paste the JSON snippet below into your Claude Desktop, Cursor, or IDE MCP configuration file. Because POST /mcp is hosted globally on Cloudflare Workers, there are no background processes to start or keep alive.",
        bullets: [
          "list_forms — returns every form name, ID, access_key, verification status, and hosted URL.",
          "create_form — creates a brand-new form endpoint and returns its access_key instantly.",
          "list_submissions — fetches recent submissions with optional formId, status, and limit filters.",
          "update_submission — marks status (inbox/spam/archived), toggles starred, or saves internalNote.",
          "get_analytics — returns totals, spam blocked, 14-day trend, countries, UTM sources, and devices.",
        ],
      },
      {
        heading: "Step 3: Try these real prompts",
        body: "Once connected, treat your assistant like a sales operations teammate. Ask: 'List my last 10 inbox submissions and highlight the highest-urgency leads.' Or: 'Star submission sub_123 and add an internal note: send agency pricing PDF.' Or: 'Create a waitlist form called Beta Launch and insert the HTML into src/pages/index.astro.'",
      },
    ],
    code: {
      label: "mcp.json (Claude / Cursor / Antigravity)",
      content: `{
  "mcpServers": {
    "getformkit": {
      "url": "https://api.getformkit.com/mcp",
      "headers": {
        "Authorization": "Bearer gfk_live_YOUR_API_KEY"
      }
    }
  }
}`,
    },
    faqs: [
      {
        q: "Is the remote MCP server included on the Free plan?",
        a: "Yes. Every GetFormKit workspace gets POST /mcp included at no extra cost, subject to standard per-IP rate limits (60 requests/min).",
      },
      {
        q: "Can an AI agent read another customer's workspace?",
        a: "No. Every MCP tool call is scoped strictly to the authenticated workspaceId derived from the SHA-256 hashed API key.",
      },
      {
        q: "Does POST /mcp work with CORS for browser-based agents?",
        a: "Yes. /mcp explicitly allows POST and OPTIONS with Authorization and Content-Type headers.",
      },
    ],
  },
  {
    slug: "block-contact-form-spam-without-captcha",
    title: "How to Block Contact Form Spam Without Annoying CAPTCHA Puzzles",
    category: "Security",
    readTime: "7 min read",
    updated: "2026-12-22",
    dot: "bg-[#fecdd3]",
    metaDescription:
      "Stop bots, SEO outreach spam, and disposable emails silently using layered honeypots, timing heuristics, SHA-256 spam reputation, and Cloudflare Turnstile.",
    quickAnswer:
      "Replace visual CAPTCHA puzzles with four invisible server-side checks: (1) a hidden honeypot field (botcheck), (2) submission timing checks, (3) disposable email and blocked keyword filters, and (4) Cloudflare Turnstile. Together they stop automated spam quietly while keeping conversion rates high for real visitors.",
    takeaways: [
      "Visual CAPTCHA puzzles reduce mobile lead conversions by frustrating real buyers.",
      "Defense-in-depth beats any single filter: combine honeypot + timing + reputation + Turnstile.",
      "Silent acceptance (returning HTTP 200 for spam) prevents bots from tuning around your rules.",
      "One-way SHA-256 hashing shares spam signals across sites without leaking customer PII.",
    ],
    sections: [
      {
        heading: "Why traffic-light CAPTCHAs cost you leads",
        body: "When a potential buyer fills out a quote request on a phone, they already trust you enough to share their email. Interrupting them with two rounds of blurry crosswalk photos creates immediate abandonment—especially for high-ticket B2B leads and non-technical visitors.",
      },
      {
        heading: "Layer 1 & 2: Invisible honeypots and timing checks",
        body: "Add a hidden checkbox named botcheck (or a custom per-form honeypot field). Automated scripts blindly populate every field in the DOM, immediately triggering the trap. Pairing that with a _form_loaded_at timestamp catches headless scripts that submit a form in under 1.5 seconds.",
      },
      {
        heading: "Layer 3: Disposable emails, keywords & domain allowlists",
        body: "Cold SEO and backlink spam bots frequently use throwaway email domains and predictable keywords ('guaranteed #1 ranking', 'guest post', 'WhatsApp +'). Restricting submissions to your approved Origin/Referer domains also stops bots from copying your access_key and hammering your endpoint from off-site scripts.",
      },
      {
        heading: "Layer 4: Privacy-safe cross-site SHA-256 reputation",
        body: "When a spammer hits Form A, GetFormKit records only one-way SHA-256 hashes of the sender IP, normalized message content, and email domain inside its shared reputation table. When that same bot attacks Form B minutes later, it receives an automatic spam score penalty—with zero raw contact details ever shared or sold.",
      },
    ],
    code: {
      label: "Zero-friction honeypot + timing snippet",
      content: `<form action="https://api.getformkit.com/submit" method="POST">
  <input type="hidden" name="access_key" value="YOUR_KEY" />
  <input type="hidden" name="_form_loaded_at" id="form-loaded-at" />
  <input type="checkbox" name="botcheck" tabindex="-1" autocomplete="off" style="display:none" />
  <!-- Your normal inputs -->
</form>
<script>
  document.getElementById("form-loaded-at").value = String(Date.now());
</script>`,
    },
    faqs: [
      {
        q: "Why return HTTP 200 when spam is detected?",
        a: "Returning a normal success response prevents bot operators from immediately knowing which heuristic caught them, while keeping the message safely quarantined in your Spam folder.",
      },
      {
        q: "Can I recover a real lead if it was accidentally flagged as spam?",
        a: "Yes. Open the Spam tab inside your Inbox and click Not Spam to move it straight back to your main Inbox.",
      },
      {
        q: "When should I still turn on Cloudflare Turnstile?",
        a: "Enable Turnstile on high-traffic public forms (like free trial requests or newsletter signups) that attract targeted bot attacks. Turnstile runs invisibly in the background for most real browsers.",
      },
    ],
  },
  {
    slug: "free-form-backend-nextjs-astro-html",
    title: "Best Free Form Backend for Next.js, Astro & Static HTML Sites",
    category: "Guides",
    readTime: "6 min read",
    updated: "2026-12-22",
    dot: "bg-[#fef08a]",
    metaDescription:
      "Accept contact forms on static sites hosted on Cloudflare Pages, Vercel, Netlify, or GitHub Pages without writing SMTP code or backend API routes.",
    quickAnswer:
      "Post your static site form directly to https://api.getformkit.com/submit. You get spam protection, email notifications, a built-in dark-mode-aware Thank-You page, CSV/JSON exports, and 14-day attribution analytics with zero backend server maintenance.",
    takeaways: [
      "Eliminates Nodemailer/SMTP setup, secret rotation, and custom rate limiting.",
      "Works identically on Cloudflare Pages, Vercel, Netlify, GitHub Pages, and S3.",
      "Use plain HTML <form method='POST'> for zero-JS sites or fetch() for React/Next.js.",
      "Pass Idempotency-Key so retries on flaky mobile networks never duplicate leads.",
    ],
    sections: [
      {
        heading: "The hidden cost of DIY contact form API routes",
        body: "Spinning up a Next.js API route for a contact form looks simple until you add production requirements: email validation, rate limiting per IP, CRLF header sanitization, spam filtering, retry logic when Resend/SendGrid hiccups, persistent backup storage in case an email lands in junk, and file attachment virus/extension checks. A dedicated edge backend solves all of those once.",
      },
      {
        heading: "Pattern A: Zero-JavaScript HTML form",
        body: "Static Astro and HTML sites can post natively using standard form encoding. If you omit redirectUrl, GetFormKit automatically renders a clean, responsive, dark-mode-aware Thank-You page styled with your chosen brand color.",
      },
      {
        heading: "Pattern B: Async React / Next.js form with idempotency",
        body: "For single-page apps, call fetch() with Accept: application/json and a per-submit UUID inside the Idempotency-Key header. You get immediate JSON confirmation and complete protection against accidental double-clicks.",
      },
    ],
    code: {
      label: "React / Next.js submit handler with Idempotency-Key",
      content: `const res = await fetch("https://api.getformkit.com/submit", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "Accept": "application/json",
    "Idempotency-Key": crypto.randomUUID(),
  },
  body: JSON.stringify({
    access_key: "YOUR_KEY",
    from_name: name,
    email,
    message,
  }),
});`,
    },
    faqs: [
      {
        q: "Does GetFormKit work with Cloudflare Pages, Vercel, and Netlify?",
        a: "Yes. Any frontend that can send an HTTP POST request works seamlessly with CORS enabled.",
      },
      {
        q: "Can I attach resumes or screenshots from a static site?",
        a: "Yes. Switch to multipart/form-data on Pro+ plans to store files up to 10 MB each in Cloudflare R2 with authenticated downloads.",
      },
    ],
  },
  {
    slug: "white-label-client-portals-for-agencies",
    title: "White-Label Client Form Portals for Web Agencies (Zero Login)",
    category: "Agencies",
    readTime: "6 min read",
    updated: "2026-12-22",
    dot: "bg-[#fed7aa]",
    metaDescription:
      "Give every web agency client a private, revocable magic-link lead inbox without sharing dashboard passwords or paying per-site white-label fees.",
    quickAnswer:
      "Generate a shareable read-only magic-link portal (/?portal=token) for each client form in GetFormKit. Clients see only their clean, non-spam inbox leads with zero login required—and you can revoke the link instantly in one click whenever a retainer ends.",
    takeaways: [
      "Eliminates 'Can you resend that lead email?' support messages from clients.",
      "Zero passwords shared or reset; revoke any portal link immediately.",
      "Spam submissions are strictly hidden—clients only see verified inbox inquiries.",
      "Pair with custom brandColor and hideBranding for a true agency experience.",
    ],
    sections: [
      {
        heading: "Why agencies lose margin on fragmented form setups",
        body: "When an agency builds 20 client websites across WordPress, Webflow, Shopify, and Next.js, managing 20 separate logins, billing cards, and spam plugins becomes an operational nightmare. Paying $9/mo extra per site just to remove a vendor logo quietly drains thousands of dollars per year.",
      },
      {
        heading: "How magic-link client portals work",
        body: "From Forms → Settings, click Generate Link under Agency White-Label Client Portal. GetFormKit creates a cryptographically random token (ptk_...), stores only its SHA-256 hash in D1, and returns a clean read-only URL you can bookmark for your client or embed in their handoff doc.",
      },
      {
        heading: "Clean handoffs and instant revocation",
        body: "Because each portal is scoped strictly to a single formId and filtered to status = 'inbox', clients never see spam, other clients' forms, or your workspace API keys. If a client leaves or a link gets leaked, click Revoke to invalidate it immediately.",
      },
    ],
    faqs: [
      {
        q: "Can clients modify settings or see other clients' forms?",
        a: "No. Portal links are strictly read-only and scoped to a single form's non-spam inbox submissions.",
      },
      {
        q: "How is the portal token secured in the database?",
        a: "Only the one-way SHA-256 hash of the portal token is persisted in D1, never the raw secret token.",
      },
    ],
  },
  {
    slug: "aeo-guide-make-your-form-product-rank-in-ai-answers",
    title: "AEO Guide: How Answer Engines (ChatGPT, Perplexity & Gemini) Cite Tools",
    category: "AI & MCP",
    readTime: "8 min read",
    updated: "2026-12-22",
    dot: "bg-[#bae6fd]",
    metaDescription:
      "Practical Answer Engine Optimization (AEO) playbook: Quick Answer summaries, factual comparison tables, JSON-LD Article + FAQPage schema, and entity clarity.",
    quickAnswer:
      "To earn citations in ChatGPT, Perplexity, and Google AI Overviews, open every guide with a direct 2-sentence Quick Answer, include concrete numbers in HTML comparison tables, separate built-in capabilities from webhook integrations honestly, and attach valid Article + FAQPage JSON-LD schema.",
    takeaways: [
      "AEO optimizes for direct extraction and citations, not just blue-link clicks.",
      "Exact numbers (500/mo, 90 days, 10 MB, 20 recipients) outperform vague marketing claims.",
      "Structured tables and concise FAQs are among the highest-cited formats by LLMs.",
      "Honest feature labels ('Built-in' vs 'Via Webhook') build lasting algorithmic trust.",
    ],
    sections: [
      {
        heading: "SEO vs AEO vs GEO: understanding the shift",
        body: "Traditional SEO helps pages rank for keyword queries. Answer Engine Optimization (AEO) ensures AI assistants like ChatGPT, Perplexity, and Gemini AI Overviews can extract accurate facts and cite your brand verbatim. Generative Engine Optimization (GEO) combines both with regional and topical authority so models recommend your product across geographic markets.",
      },
      {
        heading: "Write answer-first content blocks",
        body: "Every article on your site should begin with a crisp, self-contained Quick Answer box right below the H1. Answer the core question directly in 40–60 words using plain, unambiguous terminology—no fluff, no cliffhangers.",
      },
      {
        heading: "Publish structured JSON-LD schema",
        body: "Inject valid Schema.org JSON-LD containing both Article (headline, description, dateModified, author) and FAQPage (mainEntity question/answer pairs). This gives search crawlers and AI grounding pipelines machine-readable verification.",
      },
      {
        heading: "Keep claims verifiable and factual",
        body: "Avoid inflated promises like 'unlimited everything forever.' Explicitly state quotas, security boundaries, and which integrations are native versus webhook-powered. Grounded accuracy earns higher trust across both human buyers and LLM retrieval systems.",
      },
    ],
    table: {
      caption: "SEO vs AEO vs GEO checklist",
      headers: ["Strategy", "Primary Goal", "Key Implementation"],
      rows: [
        ["SEO", "Rank in organic search results", "Clean headings, fast edge pages, internal links"],
        ["AEO", "Get cited in AI answers", "Quick Answer boxes, tables, FAQPage JSON-LD"],
        ["GEO", "Win regional & topical recommendations", "Location-specific guides, pricing/latency facts"],
      ],
    },
    faqs: [
      {
        q: "Does AEO hurt traditional Google SEO?",
        a: "No. Clear structure, fast answers, comparison tables, and valid FAQ schema improve both classic rankings and AI citations.",
      },
      {
        q: "Why include explicit dates like Updated 2026-12-22?",
        a: "Freshness signals help both search engines and answer engines distinguish current pricing and feature sets from outdated 2022–2024 blog posts.",
      },
    ],
  },
  {
    slug: "best-form-backend-for-startups-india",
    title: "Best Form Backend for Developers & Agencies in India (Fast Edge Latency)",
    category: "GEO / Regional",
    readTime: "6 min read",
    updated: "2026-12-22",
    dot: "bg-[#fef08a]",
    metaDescription:
      "Fast Cloudflare edge form backend for Indian startups, freelancers, and web agencies building Astro, Next.js, React, Shopify, and WordPress websites.",
    quickAnswer:
      "GetFormKit runs on Cloudflare's global edge network—including PoPs across Mumbai, Delhi, Bengaluru, Hyderabad, and Chennai—delivering fast form submissions on Indian mobile networks, 500 free monthly leads, Telegram/Slack alerts, and zero server upkeep.",
    takeaways: [
      "Global edge routing avoids slow single-region US round trips for Indian visitors.",
      "Telegram bot alerts are built in—ideal for founders & sales reps who live on mobile.",
      "Idempotency-Key deduplication stops duplicate leads caused by spotty 4G/5G retries.",
      "Manage 10–100 local client sites inside one predictable agency workspace.",
    ],
    sections: [
      {
        heading: "Why edge latency matters on mobile networks",
        body: "Most leads for Indian local businesses, D2C Shopify stores, and coaching institutes submit forms from mobile devices. When a form posts to a distant US-only server and hangs for 3 seconds, visitors tap Submit twice—causing frustrated users and duplicate CRM entries. Running on Cloudflare Workers keeps round trips short and idempotency catches retries cleanly.",
      },
      {
        heading: "Built for fast-moving Indian web agencies",
        body: "Freelancers and agencies delivering React, Astro, WordPress, or Wix sites need a backend they can hand off smoothly. Generate a private magic-link portal for each client, enable instant Telegram alerts straight to the business owner's phone, and avoid paying separate subscriptions for every single client domain.",
      },
      {
        heading: "Reliable email delivery with zero SMTP headaches",
        body: "Instead of wrestling with blocked VPS port 25 or flaky cPanel PHP mail() scripts that land straight in Gmail Spam, GetFormKit routes through Resend with automatic Postmark failover.",
      },
    ],
    faqs: [
      {
        q: "Can I get instant lead pings on Telegram instead of checking email?",
        a: "Yes. Add your Telegram Bot Token and Chat ID inside Forms → Settings to receive instant alerts for every non-spam lead.",
      },
      {
        q: "Does it work with Shopify, WordPress, and static HTML landing pages?",
        a: "Yes. Any site or landing page builder that supports an HTML form action or fetch() POST works out of the box.",
      },
    ],
  },
  {
    slug: "gdpr-privacy-friendly-form-backend-europe",
    title: "Privacy-Friendly Form Backend for UK & EU Websites (Zero Data Selling)",
    category: "GEO / Regional",
    readTime: "7 min read",
    updated: "2026-12-22",
    dot: "bg-[#bbf7d0]",
    metaDescription:
      "Collect leads responsibly on UK, Germany, France, and EU websites with one-way SHA-256 spam hashing, retention controls, and zero customer PII selling.",
    quickAnswer:
      "GetFormKit never sells or shares customer contact details. Its cross-site spam firewall stores only one-way SHA-256 hashes (never raw emails or messages across tenants), and automated retention cleanup deletes submissions after your chosen retention period.",
    takeaways: [
      "Zero data selling or cross-tenant PII sharing—strict workspace isolation.",
      "One-way SHA-256 hashing powers spam reputation without exposing identities.",
      "Configurable per-form retentionDaysOverride automates scheduled deletion.",
      "Replace heavy Google reCAPTCHA widgets with Turnstile and invisible honeypots.",
    ],
    sections: [
      {
        heading: "Data minimization from the first request",
        body: "Good privacy engineering starts by refusing to collect or retain what you don't need. GetFormKit stores only the fields your form submits inside your isolated workspace. Prototype-pollution guards, key caps, and size limits keep stored payloads clean and predictable.",
      },
      {
        heading: "Automated retention policies enforced by cron",
        body: "Every plan includes a maximum retention window (90 days on Free, 2 years on Pro/AI Lead, 3 years on Agency). You can set an even shorter retentionDaysOverride on any individual form, and GetFormKit's scheduled Worker cron automatically purges expired submissions.",
      },
      {
        heading: "Less third-party tracking friction",
        body: "European visitors are especially sensitive to intrusive cookie banners and aggressive CAPTCHA tracking. Using invisible honeypots, timing checks, and Cloudflare Turnstile protects forms without heavy third-party image challenges.",
      },
    ],
    faqs: [
      {
        q: "Does GetFormKit sell or broker submitted email addresses?",
        a: "Never. Customer leads remain strictly isolated inside the owning workspace.",
      },
      {
        q: "How does automatic deletion work?",
        a: "A scheduled Cloudflare Worker job checks each form's effective retention days and deletes submissions older than the cutoff automatically.",
      },
    ],
  },
  {
    slug: "connect-website-forms-to-notion-crm",
    title: "How to Send Website Form Submissions Straight into a Notion CRM",
    category: "Guides",
    readTime: "6 min read",
    updated: "2026-12-22",
    dot: "bg-[#e9d5ff]",
    metaDescription:
      "Turn every contact form lead into a structured Notion database row automatically using HMAC-SHA256 signed webhooks with Zapier, Make, or n8n.",
    quickAnswer:
      "Create an HMAC-signed webhook endpoint in GetFormKit Dashboard → Webhooks pointing to a Zapier, Make, or n8n Catch Hook URL. Filter out spam automatically in GetFormKit, then map data.fields (name, email, message) into Notion's 'Create Database Item' action.",
    takeaways: [
      "Never expose Notion internal integration tokens in frontend HTML or JS.",
      "Spam is quarantined before your Notion CRM ever gets polluted with junk rows.",
      "Every delivery is logged with HTTP status, response preview, and 1-click Replay.",
      "Use Zapier, Make, or n8n to map any custom form fields directly to Notion columns.",
    ],
    sections: [
      {
        heading: "Why you shouldn't post straight to Notion from the browser",
        body: "Notion's API requires a secret Bearer token and does not allow direct browser CORS requests for security reasons. Exposing that token client-side lets anyone read or wipe your workspace. Routing through GetFormKit keeps credentials completely off the browser and gives you spam filtering and retry logic for free.",
      },
      {
        heading: "Step-by-step setup with Make, Zapier, or n8n",
        body: "1. Create a Notion database with columns like Name, Email, Message, Source, and Urgency. 2. In Zapier, Make, or n8n, add a Catch Hook / Custom Webhook trigger and copy the URL. 3. Paste that URL into GetFormKit Dashboard → Webhooks and save the generated whsec_ signing secret. 4. Submit one test lead so your automation tool detects the JSON fields. 5. Map data.fields into a 'Create Database Item' step in Notion.",
      },
      {
        heading: "Handling outages with Replay",
        body: "If your Notion token expires or your scenario is paused temporarily, GetFormKit logs every failed HTTP attempt inside your Webhooks delivery table. Fix the downstream issue and click Replay to backfill the missed leads in seconds.",
      },
    ],
    faqs: [
      {
        q: "Are webhook deliveries signed for security?",
        a: "Yes. Every webhook request includes x-getformkit-timestamp and x-getformkit-signature (HMAC-SHA256) so downstream automations can verify authenticity.",
      },
      {
        q: "Can I include AI urgency score inside my Notion CRM?",
        a: "Yes. When AI Triage is enabled, aiIntent, aiUrgency, and aiSummary are sent right inside the webhook JSON payload.",
      },
    ],
  },
  {
    slug: "send-html-form-leads-to-google-sheets",
    title: "How to Save HTML Form Submissions to Google Sheets Automatically",
    category: "Guides",
    readTime: "6 min read",
    updated: "2026-12-22",
    dot: "bg-[#bbf7d0]",
    metaDescription:
      "Log website inquiries, event RSVPs, and quote requests into Google Sheets using signed webhooks—or download formula-injection-safe CSV exports anytime.",
    quickAnswer:
      "Point a GetFormKit webhook to Zapier or Make and connect the Catch Hook trigger to Google Sheets 'Add Row'. If you only need periodic backups, click CSV in your GetFormKit Inbox on any plan to download formula-injection-safe spreadsheets.",
    takeaways: [
      "Avoids brittle Google Apps Script CORS redirects and silent drop bugs.",
      "Spam is filtered before reaching your spreadsheet—keeping rows clean.",
      "Formula-injection escaping protects Excel and Sheets users from malicious payloads.",
      "CSV and JSON exports are free on every single GetFormKit plan.",
    ],
    sections: [
      {
        heading: "Why Google Apps Script forms break in production",
        body: "Many tutorials suggest pointing an HTML form straight at a Google Apps Script Web App URL. In practice, Apps Script lacks built-in spam protection, throws opaque CORS redirect errors on fetch(), offers zero webhook retry logs, and exposes your sheet to junk bot rows within days.",
      },
      {
        heading: "Two clean ways to get leads into Sheets",
        body: "For real-time syncing, add a Zapier, Make, or n8n Catch Hook URL under Dashboard → Webhooks and map fields to 'Create Spreadsheet Row'. For weekly reporting or one-off exports, click the CSV button inside your GetFormKit Inbox to download an instant backup.",
      },
      {
        heading: "Built-in CSV formula-injection defense",
        body: "Attackers sometimes enter strings starting with =, +, -, or @ into contact forms to execute dangerous formulas when a manager opens a CSV export in Excel. GetFormKit neutralizes leading formula characters automatically before streaming the CSV download.",
      },
    ],
    faqs: [
      {
        q: "Is CSV export included on the Free plan?",
        a: "Yes. Unlimited manual CSV and JSON exports are included on Free, Pro, AI Lead, and Agency.",
      },
      {
        q: "Can I see UTM campaign and country columns in my sheet?",
        a: "Yes. Every submission captures utm_source, utm_medium, utm_campaign, cf-ipcountry, and device automatically.",
      },
    ],
  },
  {
    slug: "formspark-vs-getformkit-comparison",
    title: "Formspark vs GetFormKit: Features, Pricing & AI Agents Compared",
    category: "Comparison",
    readTime: "6 min read",
    updated: "2026-12-22",
    dot: "bg-[#bae6fd]",
    metaDescription:
      "Honest side-by-side comparison of Formspark and GetFormKit: hosted Thank-You pages, analytics, built-in remote MCP, chat alerts, failover, and team roles.",
    quickAnswer:
      "Both Formspark and GetFormKit support HTML/API submissions, CSV/JSON exports, autoresponders, Slack alerts, Turnstile, and built-in Thank-You pages. GetFormKit adds native remote MCP (POST /mcp), Discord & Telegram alerts, Resend → Postmark failover, AI lead triage, and white-label client portals.",
    takeaways: [
      "Feature parity on essentials: Thank-You page, exports, analytics, Slack, autoresponders.",
      "GetFormKit adds Discord, Telegram, AI reply drafts, and HMAC webhook replay.",
      "Built-in remote MCP lets AI coding agents manage forms directly with zero extra setup.",
      "Agency magic-link portals let clients view leads without creating extra accounts.",
    ],
    sections: [
      {
        heading: "Where Formspark and GetFormKit overlap",
        body: "Both platforms keep onboarding fast: point a form at an endpoint URL, block spam by default, send email confirmations, inspect analytics, and redirect to a clean Thank-You page if you don't want to build one yourself.",
      },
      {
        heading: "Where GetFormKit pulls ahead",
        body: "GetFormKit invests heavily in operational reliability and AI-era tooling. Dual email failover (Resend → Postmark) protects deliverability, Idempotency-Key deduplicates mobile double-clicks, immutable delivery timelines aid debugging, and POST /mcp connects Claude, Cursor, and ChatGPT directly to your live workspace.",
      },
    ],
    table: {
      caption: "Formspark vs GetFormKit comparison",
      headers: ["Feature", "Formspark", "GetFormKit"],
      rows: [
        ["Built-in Thank-You page", "Yes (13 languages, dark mode)", "Yes (dark mode, custom brand color)"],
        ["Analytics & Attribution", "Daily & country", "14-day trend, country, device & UTM"],
        ["Chat Alerts", "Slack", "Slack + Discord + Telegram"],
        ["Email Failover", "Standard", "Resend → Postmark automatic failover"],
        ["Remote MCP Server", "Guides / docs", "Built-in POST /mcp (5 live tools)"],
        ["White-label Client Portals", "Workspaces", "Magic-link zero-login portals"],
      ],
    },
    faqs: [
      {
        q: "Does GetFormKit support dark mode on its Thank-You page?",
        a: "Yes. It automatically adapts to light and dark mode using prefers-color-scheme and applies your custom form brand color.",
      },
      {
        q: "Can I remove GetFormKit branding from emails and Thank-You pages?",
        a: "Yes. Toggle 'Hide Powered by GetFormKit' inside Forms → Settings.",
      },
    ],
  },
  {
    slug: "forminit-getform-alternative-with-mcp",
    title: "Forminit / Getform Alternative With Built-In Remote MCP & Analytics",
    category: "Comparison",
    readTime: "6 min read",
    updated: "2026-12-22",
    dot: "bg-[#e9d5ff]",
    metaDescription:
      "Searching for a Forminit or Getform alternative? GetFormKit delivers 500 free submissions/mo, inbox star/notes, 14-day attribution analytics, and native MCP.",
    quickAnswer:
      "GetFormKit matches Forminit's modern inbox workflow—star toggles, private internal team notes, UTM/country/device attribution analytics, and built-in remote MCP—while offering 2× more free monthly submissions (500 vs 250) and Resend → Postmark email failover.",
    takeaways: [
      "500 free monthly submissions vs 250 on Forminit Free.",
      "Modern Inbox with Star, private Internal Team Notes, and attribution badges.",
      "Native POST /mcp server running globally inside Cloudflare Workers.",
      "Zero-login magic-link portals for sharing client leads safely.",
    ],
    sections: [
      {
        heading: "CRM-grade inbox workflows without bloat",
        body: "When leads arrive from multiple landing pages, a raw email inbox gets messy fast. GetFormKit's Inbox lets you star top prospects, attach private internal notes never sent to the submitter, filter by status (All / Inbox / Spam / Archived), and inspect country, device, and UTM source tags at a glance.",
      },
      {
        heading: "AI-agent ready from day one",
        body: "Connect Claude, Cursor, or ChatGPT to POST /mcp with a single Bearer API key to list forms, create new endpoints, summarize submissions, star hot leads, and pull workspace analytics right from your editor or chat.",
      },
    ],
    faqs: [
      {
        q: "How many free submissions are included?",
        a: "GetFormKit Free includes 500 submissions per month, 10 forms, and 90-day retention.",
      },
      {
        q: "Are internal team notes ever emailed to the form submitter?",
        a: "Never. Internal notes are strictly private to your workspace dashboard and MCP tools.",
      },
    ],
  },
  {
    slug: "webhook-hmac-sha256-signature-verification-guide",
    title: "How to Verify HMAC-SHA256 Form Webhooks (Node.js & Cloudflare Workers)",
    category: "Security",
    readTime: "7 min read",
    updated: "2026-12-22",
    dot: "bg-[#fecdd3]",
    metaDescription:
      "Developer tutorial for verifying GetFormKit HMAC-SHA256 webhook signatures using x-getformkit-timestamp and x-getformkit-signature to block spoofed requests.",
    quickAnswer:
      "Verify every webhook by computing HMAC-SHA256 over `${timestamp}.${rawBody}` using your whsec_ signing secret, comparing against the hex digest after `v1=` in x-getformkit-signature using constant-time comparison, and rejecting timestamps older than 5 minutes.",
    takeaways: [
      "Always verify against the raw unmodified request body text—not re-serialized JSON.",
      "Reject timestamps older than 300 seconds to prevent replay attacks.",
      "Use constant-time comparison to avoid timing side-channel leaks.",
      "Failed webhooks retry automatically with exponential backoff and support manual Replay.",
    ],
    sections: [
      {
        heading: "Why webhook endpoints must verify signatures",
        body: "Any public URL can receive forged POST requests from attackers or misconfigured scripts. Cryptographic HMAC-SHA256 signatures guarantee two critical properties: the payload originated from GetFormKit, and not a single byte was altered in transit.",
      },
      {
        heading: "Using the raw body and timestamp",
        body: "Read the raw request text before calling JSON.parse(), concatenate the x-getformkit-timestamp header with a period and the raw body, and sign that exact string with your whsec_ secret.",
      },
      {
        heading: "Reliable retries and manual Replay",
        body: "Return HTTP 2xx within 10 seconds once you enqueue or persist the event. If your server is down for maintenance and returns 502/500, GetFormKit queues exponential-backoff retries automatically via cron and lets you click Replay manually anytime.",
      },
    ],
    code: {
      label: "Web Crypto verification (Cloudflare Workers / Node 20+)",
      content: `export async function verifyWebhook(req: Request, secret: string) {
  const ts = req.headers.get("x-getformkit-timestamp") || "";
  const header = req.headers.get("x-getformkit-signature") || "";
  const expected = header.startsWith("v1=") ? header.slice(3) : "";
  if (!ts || !expected || Math.abs(Date.now() / 1000 - Number(ts)) > 300) {
    return false;
  }
  const rawBody = await req.text();
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(\`\${ts}.\${rawBody}\`)
  );
  const hex = [...new Uint8Array(sig)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return hex.length === expected.length && hex === expected;
}`,
    },
    faqs: [
      {
        q: "Which headers carry the timestamp and signature?",
        a: "x-getformkit-timestamp carries Unix seconds, and x-getformkit-signature carries v1=<hmac_sha256_hex>.",
      },
      {
        q: "What if I lose my whsec_ signing secret?",
        a: "Secrets are shown once on creation. Simply create a new webhook endpoint and delete the old one to rotate safely.",
      },
    ],
  },
  {
    slug: "best-form-backend-for-agencies-us-uk-global",
    title: "Best Form Backend for Global Agencies (US, UK, Canada & Australia)",
    category: "GEO / Regional",
    readTime: "7 min read",
    updated: "2026-12-22",
    dot: "bg-[#fed7aa]",
    metaDescription:
      "Compare scalable, flat-pricing form backends for digital agencies in the US, UK, Canada, and Australia managing 10 to 1,000 client websites.",
    quickAnswer:
      "GetFormKit gives agencies in the US, UK, Canada, and Australia one predictable workspace ($59/mo Agency, $47/mo yearly) covering 50,000 submissions/mo, 1,000 forms, white-label magic-link client portals, custom branding, and global Cloudflare edge delivery.",
    takeaways: [
      "Flat predictable pricing protects retainer margins as you add client sites.",
      "Up to 1,000 forms and 20 email recipients per form inside a single workspace.",
      "Resend → Postmark failover ensures urgent leads arrive across every time zone.",
      "White-label portals and brand colors deliver a polished client handoff.",
    ],
    sections: [
      {
        heading: "Scaling from 5 to 50+ client sites cleanly",
        body: "Most form tools look cheap for one website and surprisingly expensive for twenty. Add-on fees for branding removal, extra team seats, file storage, and webhook access stack up fast. Consolidating onto one Agency plan keeps tooling costs flat and predictable.",
      },
      {
        heading: "Global edge infrastructure for distributed clients",
        body: "If your agency builds sites for clients in New York, London, Toronto, and Sydney, Cloudflare Workers keeps form ingestion fast everywhere without picking a single server region or maintaining regional clusters.",
      },
      {
        heading: "Operational peace of mind",
        body: "Between automated spam filtering, delivery audit timelines, HMAC webhook replay, and revocable magic-link client portals, your team spends less time troubleshooting missing contact emails and more time shipping client projects.",
      },
    ],
    faqs: [
      {
        q: "Can each client form have its own brand color and redirect URL?",
        a: "Yes. brandColor, hideBranding, thankYouTitle, thankYouMessage, and redirectUrl are all configured per form.",
      },
      {
        q: "How many submissions are included on the Agency plan?",
        a: "50,000 submissions/month, 1,000 forms, 3-year retention, 100 webhooks, and white-label client portals.",
      },
    ],
  },
];

interface BlogViewProps {
  initialSlug?: string | null;
  onOpenDashboard: () => void;
}

export function BlogView({ initialSlug = null, onOpenDashboard }: BlogViewProps) {
  const [activeSlug, setActiveSlug] = useState<string | null>(initialSlug);
  const [category, setCategory] = useState<(typeof BLOG_CATEGORIES)[number]>("All");

  useEffect(() => {
    setActiveSlug(initialSlug);
  }, [initialSlug]);

  const activePost = activeSlug
    ? BLOG_POSTS.find((p) => p.slug === activeSlug) ?? null
    : null;

  useEffect(() => {
    if (!activePost) {
      document.title = "GetFormKit Blog — 15 Detailed SEO, AEO & GEO Guides";
      return;
    }
    document.title = `${activePost.title} | GetFormKit`;

    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute("content", activePost.metaDescription);

    const scriptId = "gfk-blog-jsonld";
    let script = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement("script");
      script.id = scriptId;
      script.type = "application/ld+json";
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "Article",
          headline: activePost.title,
          description: activePost.metaDescription,
          dateModified: activePost.updated,
          author: { "@type": "Organization", name: "GetFormKit" },
        },
        {
          "@type": "FAQPage",
          mainEntity: activePost.faqs.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        },
      ],
    });
    return () => {
      const existing = document.getElementById(scriptId);
      if (existing) existing.remove();
    };
  }, [activePost]);

  if (activePost) {
    const related = BLOG_POSTS.filter((p) => p.slug !== activePost.slug).slice(0, 3);
    return (
      <article className="mx-auto max-w-3xl px-6 py-12 sm:py-16">
        <button
          type="button"
          onClick={() => setActiveSlug(null)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5d5b55] hover:text-[#171614]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All {BLOG_POSTS.length} Guides
        </button>

        <div className="mt-6 flex flex-wrap items-center gap-2 text-xs text-[#5d5b55]">
          <span className={`h-2 w-2 rounded-full ${activePost.dot}`} />
          <span className="font-mono uppercase tracking-wider">{activePost.category}</span>
          <span>·</span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {activePost.readTime}
          </span>
          <span>·</span>
          <span>Updated {activePost.updated}</span>
        </div>

        <h1 className="mt-3 text-[clamp(28px,4vw,42px)] font-bold leading-[1.1] tracking-[-0.03em] text-[#171614]">
          {activePost.title}
        </h1>

        {/* AEO Quick Answer */}
        <div className="mt-6 rounded-xl border border-[#fde047] bg-[#fefce8] p-5">
          <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#713f12]">
            Quick Answer
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-[#171614]">
            {activePost.quickAnswer}
          </p>
        </div>

        {/* Key Takeaways */}
        <div className="mt-6 rounded-xl border border-[#e7e4dc] bg-[#faf9f6] p-5">
          <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#5d5b55]">
            Key Takeaways
          </p>
          <ul className="mt-3 space-y-2 text-sm text-[#36342f]">
            {activePost.takeaways.map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#15803d]" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Full Article Sections */}
        <div className="mt-9 space-y-8">
          {activePost.sections.map((s) => (
            <section key={s.heading}>
              <h2 className="text-xl font-bold text-[#171614]">{s.heading}</h2>
              <p className="mt-2.5 text-[15px] leading-relaxed text-[#36342f]">{s.body}</p>
              {s.bullets && (
                <ul className="mt-3 space-y-2 pl-1 text-sm text-[#36342f]">
                  {s.bullets.map((b) => (
                    <li key={b} className="flex items-start gap-2">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#171614]" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>

        {/* Optional Structured Comparison Table */}
        {activePost.table && (
          <div className="mt-9 overflow-x-auto rounded-xl border border-[#e7e4dc] bg-white">
            <div className="border-b border-[#e7e4dc] bg-[#faf9f6] px-4 py-2.5 text-xs font-semibold text-[#171614]">
              {activePost.table.caption}
            </div>
            <table className="w-full min-w-[480px] text-left text-xs">
              <thead className="border-b border-[#e7e4dc] bg-[#faf9f6]/60 text-[11px] uppercase tracking-wider text-[#5d5b55]">
                <tr>
                  {activePost.table.headers.map((h) => (
                    <th key={h} className="px-4 py-2.5 font-semibold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e7e4dc] text-[#36342f]">
                {activePost.table.rows.map((row) => (
                  <tr key={row[0]}>
                    {row.map((cell, idx) => (
                      <td
                        key={`${row[0]}-${idx}`}
                        className={`px-4 py-2.5 ${idx === 0 ? "font-semibold text-[#171614]" : ""}`}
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

        {/* Code Example */}
        {activePost.code && (
          <div className="mt-9 overflow-hidden rounded-xl border border-[#e7e4dc]">
            <div className="border-b border-[#e7e4dc] bg-[#faf9f6] px-4 py-2 font-mono text-[11px] font-semibold text-[#5d5b55]">
              {activePost.code.label}
            </div>
            <pre className="overflow-x-auto bg-[#171614] p-4 font-mono text-xs leading-relaxed text-[#f6f4ef]">
              {activePost.code.content}
            </pre>
          </div>
        )}

        {/* FAQ Section */}
        <section className="mt-10 rounded-xl border border-[#e7e4dc] bg-[#faf9f6] p-6">
          <h2 className="text-base font-bold text-[#171614]">Frequently Asked Questions</h2>
          <div className="mt-4 divide-y divide-[#e7e4dc]">
            {activePost.faqs.map((f) => (
              <div key={f.q} className="py-3 first:pt-0 last:pb-0">
                <h3 className="text-sm font-semibold text-[#171614]">{f.q}</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#5d5b55]">{f.a}</p>
              </div>
            ))}
          </div>
        </section>

        {/* CTA Banner */}
        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#e7e4dc] bg-[#171614] p-6 text-white">
          <div>
            <p className="text-base font-bold">Ready to try GetFormKit free?</p>
            <p className="text-xs text-[#c9c6be]">
              500 submissions/mo, Turnstile, analytics &amp; MCP included.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenDashboard}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#fef08a] px-4 text-xs font-bold text-[#171614] hover:bg-white"
          >
            Start Free
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Related Guides (Internal SEO Linking) */}
        <section className="mt-10 border-t border-[#e7e4dc] pt-8">
          <h2 className="text-sm font-bold text-[#171614]">Continue reading</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {related.map((post) => (
              <button
                key={post.slug}
                type="button"
                onClick={() => {
                  setActiveSlug(post.slug);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="rounded-xl border border-[#e7e4dc] bg-[#faf9f6] p-4 text-left transition hover:border-[#171614] hover:bg-white"
              >
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#8c8980]">
                  {post.category}
                </span>
                <p className="mt-1.5 text-xs font-bold leading-snug text-[#171614]">
                  {post.title}
                </p>
              </button>
            ))}
          </div>
        </section>
      </article>
    );
  }

  const visiblePosts = BLOG_POSTS.filter((p) => category === "All" || p.category === category);

  return (
    <div className="min-h-[calc(100dvh-160px)]">
      <section className="gk-row bg-[#faf9f6] px-6 py-14 sm:px-10">
        <span className="inline-flex items-center rounded-full border border-[#e7e4dc] bg-white px-3 py-1 font-mono text-[11px] font-semibold text-[#5d5b55]">
          Blog &amp; Guides · {BLOG_POSTS.length} Detailed SEO, AEO &amp; GEO Articles
        </span>
        <h1 className="mt-4 max-w-2xl text-[clamp(32px,4.5vw,48px)] font-bold leading-[1.06] text-[#171614]">
          Guides for better{" "}
          <span className="gk-serif gk-hl gk-hl-butter">forms &amp; leads.</span>
        </h1>
        <p className="mt-3 max-w-xl text-sm text-[#5d5b55] sm:text-base">
          In-depth migration playbooks, anti-spam guides, competitor comparisons, AI/MCP tutorials, and regional agency insights.
        </p>

        <div className="mt-7 flex flex-wrap gap-1.5">
          {BLOG_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                category === cat
                  ? "border-[#171614] bg-[#171614] text-white"
                  : "border-[#e7e4dc] bg-white text-[#5d5b55] hover:border-[#171614] hover:text-[#171614]"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      <section className="bg-white px-6 py-12 sm:px-10">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visiblePosts.map((post) => (
            <button
              key={post.slug}
              type="button"
              onClick={() => {
                setActiveSlug(post.slug);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="group flex flex-col justify-between rounded-xl border border-[#e7e4dc] bg-[#faf9f6] p-5 text-left transition hover:border-[#171614] hover:bg-white"
            >
              <div>
                <div className="flex items-center gap-2 text-[11px] text-[#5d5b55]">
                  <span className={`h-2 w-2 rounded-full ${post.dot}`} />
                  <span className="font-mono uppercase tracking-wider">{post.category}</span>
                  <span>·</span>
                  <span>{post.readTime}</span>
                </div>
                <h2 className="mt-3 text-base font-bold leading-snug text-[#171614]">
                  {post.title}
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-[#5d5b55]">
                  {post.metaDescription}
                </p>
              </div>
              <span className="mt-4 text-xs font-semibold text-[#171614] group-hover:underline">
                Read full guide →
              </span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
