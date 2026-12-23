import { useState } from "react";
import {
  ArrowRight,
  ChevronDown,
  Code2,
  CopyCheck,
  Inbox,
  LayoutTemplate,
  MailCheck,
  ShieldBan,
  ShieldCheck,
  Smile,
  Sparkles,
  Users,
  Wand2,
} from "lucide-react";
import { Reveal } from "./Reveal.js";
import { BrandLogo } from "./BrandLogo.js";
import type { FeatureSlug } from "./FeaturesView.js";

const LOGOS = [
  ["wordpress", "WordPress", "21759B"],
  ["wix", "Wix", "171614"],
  ["shopify", "Shopify", "7AB55C"],
  ["webflow", "Webflow", "146EF5"],
  ["framer", "Framer", "171614"],
  ["html5", "HTML5", "E34F26"],
  ["react", "React", "0088CC"],
  ["nextdotjs", "Next.js", "171614"],
  ["astro", "Astro", "FF5D01"],
  ["slack", "Slack", "4A154B"],
  ["discord", "Discord", "5865F2"],
  ["telegram", "Telegram", "26A5E4"],
  ["googlesheets", "Google Sheets", "34A853"],
  ["cloudflare", "Cloudflare", "F38020"],
] as const;

const DEMO_LEADS = [
  {
    name: "Rohan Mehta",
    email: "rohan@pixelcraft.in",
    subject: "Moving 18 client sites over",
    img: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=100&q=80",
    chip: "Hot Lead · 9/10",
    chipCls: "bg-[#bbf7d0] text-[#15803d]",
    summary: "Agency looking for clean white-label client links without paying extra per-site fees.",
    draft:
      "Hi Rohan! You can move all 18 sites over in minutes—no field rewrites needed. Private client links are included on Agency.",
  },
  {
    name: "Elena Park",
    email: "elena@northstar.io",
    subject: "Question about webhook signatures",
    img: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=100&q=80",
    chip: "Support",
    chipCls: "bg-[#bae6fd] text-[#0369a1]",
    summary: "Developer asking which header carries the webhook signature for her backend.",
    draft: "Hi Elena! Verify x-getformkit-signature (v1=...) using your whsec_ signing secret.",
  },
  {
    name: "Promo Bot",
    email: "spam@mailinator.com",
    subject: "Buy cheap backlinks today!",
    img: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=100&q=80",
    chip: "Blocked",
    chipCls: "bg-[#fecdd3] text-[#be123c]",
    summary: "Disposable email domain blocked automatically before reaching your inbox.",
    draft: "No reply needed — stopped quietly by spam shield.",
  },
];

const FAQS = [
  {
    q: "I'm not technical — can I really set this up?",
    a: "Yes. Pick a template, change the questions like a document, and either share a direct link on WhatsApp/Instagram or paste one line into Wix, WordPress, Shopify, or Webflow.",
  },
  {
    q: "I'm a developer — does it replace Web3Forms, Formspree & Basin?",
    a: "Yes. Swap the form action URL to api.getformkit.com/submit. All reserved fields (access_key, subject, from_name, redirect, botcheck) work identically, plus you get Idempotency-Key, HMAC replay, and Resend→Postmark failover.",
  },
  {
    q: "How does it compare to Tally, Typeform & Jotform?",
    a: "Typeform and Jotform charge $29–$99/mo for basic branding removal and team seats. GetFormKit gives you BOTH a no-code visual builder (with hosted links) AND a full headless developer API at a fraction of the cost.",
  },
  {
    q: "Do you ever sell customer contact details?",
    a: "Never. Your leads remain strictly isolated inside your workspace. Our spam firewall uses only one-way anonymous SHA-256 hashes internally to block repeat spammers.",
  },
];

const FEATURE_CATEGORIES = [
  "All",
  "Forms & Pages",
  "Spam & Security",
  "AI & Automation",
  "Inbox & Analytics",
  "Email & Integrations",
  "Developers & MCP",
  "Teams & Agency",
] as const;

type FeatureCategory = (typeof FEATURE_CATEGORIES)[number];

const ALL_FEATURES: Array<{
  cat: Exclude<FeatureCategory, "All">;
  title: string;
  desc: string;
  dot: string;
}> = [
  // Forms & Pages
  { cat: "Forms & Pages", title: "Universal Submit Endpoint", desc: "Works with plain HTML forms, JSON API calls, and multipart file uploads at /submit.", dot: "bg-[#fef08a]" },
  { cat: "Forms & Pages", title: "No-Code Form Builder", desc: "Build contact, quote, or feedback forms visually with text, email, phone, dropdown, and checkbox fields.", dot: "bg-[#fef08a]" },
  { cat: "Forms & Pages", title: "Hosted Shareable Links", desc: "Share a ready-made form link (/?form=key) on WhatsApp, Instagram, or email—no website needed.", dot: "bg-[#fef08a]" },
  { cat: "Forms & Pages", title: "Built-in Thank-You Page", desc: "Clean, dark-mode-aware confirmation page shown automatically after HTML form submit with your brand color.", dot: "bg-[#fef08a]" },
  { cat: "Forms & Pages", title: "Custom Redirect URL", desc: "Send visitors to your own thank-you page after submitting, validated safely against open redirects.", dot: "bg-[#fef08a]" },
  { cat: "Forms & Pages", title: "File Uploads (R2 Storage)", desc: "Accept attachments up to 10 MB per file (20 MB request cap) with dangerous executable extensions blocked.", dot: "bg-[#fef08a]" },
  // Spam & Security
  { cat: "Spam & Security", title: "Invisible Honeypot + Timing", desc: "Stops automated bots quietly using hidden botcheck fields and submission speed checks—zero puzzles.", dot: "bg-[#bbf7d0]" },
  { cat: "Spam & Security", title: "Cross-Site Spam Reputation", desc: "One-way SHA-256 hashes block repeat spammers across the network without ever sharing raw contact details.", dot: "bg-[#bbf7d0]" },
  { cat: "Spam & Security", title: "Turnstile, hCaptcha & reCAPTCHA", desc: "All three major CAPTCHA providers verified server-side whenever you want an extra security layer.", dot: "bg-[#bbf7d0]" },
  { cat: "Spam & Security", title: "Disposable Email Blocking", desc: "Flags throwaway and burner email domains before junk can clutter your inbox or alerts.", dot: "bg-[#bbf7d0]" },
  { cat: "Spam & Security", title: "Blocked Keywords & Domain Lock", desc: "Add per-form spam words and lock submissions to your own website domains via Origin/Referer checks.", dot: "bg-[#bbf7d0]" },
  { cat: "Spam & Security", title: "Rate Limits, SSRF & Header Safety", desc: "Sliding-window rate limits, SSRF webhook protection, CRLF email sanitization, and strict security headers.", dot: "bg-[#bbf7d0]" },
  // AI & Automation
  { cat: "AI & Automation", title: "AI Lead Triage & Urgency", desc: "Optional Gemini Flash scoring classifies leads, support, partnerships, jobs, and spam with 1–10 urgency.", dot: "bg-[#bae6fd]" },
  { cat: "AI & Automation", title: "One-Click Reply Drafts", desc: "Generates a polite, context-aware reply you can copy and send in seconds from your inbox.", dot: "bg-[#bae6fd]" },
  { cat: "AI & Automation", title: "If / Then Routing Rules", desc: "Match contains, equals, starts_with, or exists to route emails, tag urgent leads, mark spam, or alert chat.", dot: "bg-[#bae6fd]" },
  { cat: "AI & Automation", title: "Idempotency Deduplication", desc: "Pass an Idempotency-Key header so double-clicks and slow mobile retries never create duplicate leads.", dot: "bg-[#bae6fd]" },
  // Inbox & Analytics
  { cat: "Inbox & Analytics", title: "Submission Inbox + Filters", desc: "Search every lead, filter by Inbox / Spam / Archived, and restore false positives with one click.", dot: "bg-[#e9d5ff]" },
  { cat: "Inbox & Analytics", title: "Star & Internal Team Notes", desc: "Star important leads and attach private notes your team sees—never sent to the submitter.", dot: "bg-[#e9d5ff]" },
  { cat: "Inbox & Analytics", title: "14-Day Analytics & Attribution", desc: "Built-in daily bar chart plus automatic country, device (mobile/desktop), and UTM source tracking.", dot: "bg-[#e9d5ff]" },
  { cat: "Inbox & Analytics", title: "Delivery Audit Timeline", desc: "Inspect received → spam_scored → rules_matched → email_sent lifecycle events plus SHA-256 contact hashes.", dot: "bg-[#e9d5ff]" },
  { cat: "Inbox & Analytics", title: "CSV & JSON Exports", desc: "Export your submissions on any plan with formula-injection protection built into CSV downloads.", dot: "bg-[#e9d5ff]" },
  { cat: "Inbox & Analytics", title: "Data Retention Controls", desc: "Automatic scheduled cleanup based on your plan limit or custom per-form retention days.", dot: "bg-[#e9d5ff]" },
  // Email & Integrations
  { cat: "Email & Integrations", title: "Resend → Postmark Failover", desc: "If your primary email provider hiccups, alerts automatically fail over so no lead is lost.", dot: "bg-[#fed7aa]" },
  { cat: "Email & Integrations", title: "Dynamic {{field}} Templates", desc: "Personalize email subjects and autoresponders with fields like {{name}} or {{company}}.", dot: "bg-[#fed7aa]" },
  { cat: "Email & Integrations", title: "Multiple Recipients & CC", desc: "Send alerts to multiple team addresses and CC emails on the same form.", dot: "bg-[#fed7aa]" },
  { cat: "Email & Integrations", title: "Autoresponder Confirmations", desc: "Automatically reply to every person who submits your form with your own custom message.", dot: "bg-[#fed7aa]" },
  { cat: "Email & Integrations", title: "Custom Brand Color & White-Label", desc: "Style emails and thank-you pages with your color and hide 'Powered by GetFormKit'.", dot: "bg-[#fed7aa]" },
  { cat: "Email & Integrations", title: "Slack, Discord & Telegram", desc: "Get instant formatted lead alerts right inside your team chat channels.", dot: "bg-[#fed7aa]" },
  { cat: "Email & Integrations", title: "Zapier, Make, Sheets & Notion", desc: "Ready-to-paste webhook guides connect your forms to thousands of apps in minutes.", dot: "bg-[#fed7aa]" },
  // Developers & MCP
  { cat: "Developers & MCP", title: "Drop-in Web3Forms Migration", desc: "Keep access_key, subject, from_name, redirect, and botcheck—just swap one URL.", dot: "bg-[#fecdd3]" },
  { cat: "Developers & MCP", title: "HMAC-SHA256 Signed Webhooks", desc: "Verified signatures, automatic exponential-backoff retries via cron, delivery logs, and manual Replay.", dot: "bg-[#fecdd3]" },
  { cat: "Developers & MCP", title: "Full REST API (/v1/*)", desc: "Manage forms, read submissions, pull analytics, and manage team members with Bearer keys or sessions.", dot: "bg-[#fecdd3]" },
  { cat: "Developers & MCP", title: "Built-in Remote MCP Server", desc: "Connect Claude, Cursor, ChatGPT, or Antigravity directly to POST /mcp with 5 live workspace tools.", dot: "bg-[#fecdd3]" },
  // Teams & Agency
  { cat: "Teams & Agency", title: "Email, Google & GitHub Sign-In", desc: "PBKDF2-SHA256 password hashing, password reset emails, and OAuth login with CSRF protection.", dot: "bg-[#fef08a]" },
  { cat: "Teams & Agency", title: "Workspace Team & Roles", desc: "Invite teammates with owner, admin, editor, or viewer roles inside your workspace.", dot: "bg-[#fef08a]" },
  { cat: "Teams & Agency", title: "White-Label Client Portals", desc: "Generate and revoke read-only magic-link inboxes (/?portal=token) for agency clients—zero login needed.", dot: "bg-[#fef08a]" },
  { cat: "Teams & Agency", title: "Usage Quotas & Simple Billing", desc: "Live monthly submission counters with Free, Pro, AI Lead, and Agency tiers, billed through Dodo Payments.", dot: "bg-[#fef08a]" },
];

const CATEGORY_TO_SLUG: Record<Exclude<FeatureCategory, "All">, FeatureSlug> = {
  "Forms & Pages": "forms-pages",
  "Spam & Security": "spam-security",
  "AI & Automation": "ai-automation",
  "Inbox & Analytics": "inbox-analytics",
  "Email & Integrations": "email-integrations",
  "Developers & MCP": "developers-mcp",
  "Teams & Agency": "teams-agency",
};

interface LandingViewProps {
  onOpenDashboard: () => void;
  onOpenCompare: () => void;
  onOpenMigrate: () => void;
  onOpenIntegrations: () => void;
  onOpenFeaturePage: (slug: FeatureSlug) => void;
}

export function LandingView({
  onOpenDashboard,
  onOpenCompare,
  onOpenMigrate,
  onOpenIntegrations,
  onOpenFeaturePage,
}: LandingViewProps) {
  const [mode, setMode] = useState<"everyone" | "dev">("everyone");
  const [featureCat, setFeatureCat] = useState<FeatureCategory>("All");
  const [activeTemplate, setActiveTemplate] = useState(0);
  const [tplTab, setTplTab] = useState<"preview" | "code">("preview");
  const [copiedTpl, setCopiedTpl] = useState(false);
  const [selectedLead, setSelectedLead] = useState(0);
  const [seats, setSeats] = useState(6);
  const [gb, setGb] = useState(20);
  const [whitelabel, setWhitelabel] = useState(true);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const curLead = DEMO_LEADS[selectedLead]!;
  const competitorBill =
    15 + Math.max(0, seats - 3) * 5 + Math.ceil(Math.max(0, gb - 5) / 10) * 3 + (whitelabel ? 9 : 0);
  const gfkBill = seats > 5 || whitelabel || gb > 10 ? 47 : 12;
  const savings = competitorBill - gfkBill;

  return (
    <div className="gk-shell">
      {/* 1. HERO WITH FOR EVERYONE / FOR DEVELOPERS TOGGLE */}
      <section className="gk-row px-6 pb-12 pt-14 sm:px-10 sm:pt-16">
        <div className="mb-6 inline-flex rounded-full border border-[#e7e4dc] bg-[#f3f1ec] p-1">
          <button
            type="button"
            onClick={() => setMode("everyone")}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              mode === "everyone"
                ? "bg-white text-[#171614] shadow-xs"
                : "text-[#5d5b55] hover:text-[#171614]"
            }`}
          >
            <Smile className="h-3.5 w-3.5" />
            For Everyone
          </button>
          <button
            type="button"
            onClick={() => setMode("dev")}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              mode === "dev"
                ? "bg-white text-[#171614] shadow-xs"
                : "text-[#5d5b55] hover:text-[#171614]"
            }`}
          >
            <Code2 className="h-3.5 w-3.5" />
            For Developers
          </button>
        </div>

        <div className="grid items-end gap-8 lg:grid-cols-12">
          <h1 className="text-[clamp(38px,5.5vw,66px)] font-bold leading-[1.03] tracking-[-0.04em] text-[#171614] lg:col-span-7">
            {mode === "everyone" ? (
              <>
                The <span className="gk-serif gk-hl gk-hl-butter">simplest</span> way to get
                messages from your website.
              </>
            ) : (
              <>
                Drop-in <span className="gk-serif gk-hl gk-hl-sky">form API</span> built for zero
                lost webhooks.
              </>
            )}
          </h1>
          <div className="lg:col-span-5">
            <p className="text-base leading-relaxed text-[#5d5b55]">
              {mode === "everyone"
                ? "Create a form in 60 seconds—no coding, no ugly CAPTCHA puzzles, and no surprise add-on fees. Replace Web3Forms, Tally, Typeform & Jotform in one place."
                : "One endpoint swap from Web3Forms or Formspree. Get Idempotency-Key deduplication, HMAC replay, Resend→Postmark failover, and SSRF hardening."}
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <button type="button" onClick={onOpenDashboard} className="gk-btn-dark">
                Start free — 500/mo
                <ArrowRight className="h-4 w-4" />
              </button>
              <button type="button" onClick={onOpenCompare} className="gk-btn-line">
                Compare 8 tools
              </button>
            </div>
          </div>
        </div>

        {/* PRODUCT STAGE */}
        <div
          className="mt-10 rounded-2xl border border-[#e7e4dc] p-4 sm:p-6"
          style={{
            background:
              "radial-gradient(circle at 12% 18%, rgba(254,240,138,0.45), transparent 42%), radial-gradient(circle at 88% 82%, rgba(186,230,253,0.5), transparent 42%), #f3f1ec",
          }}
        >
          <div className="overflow-hidden rounded-xl border border-[#d6d2c7] bg-white shadow-[0_28px_60px_-30px_rgba(23,22,20,0.22)]">
            <div className="flex items-center justify-between border-b border-[#e7e4dc] bg-[#faf9f6] px-4 py-2.5 text-xs text-[#5d5b55]">
              <div className="flex gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#fda4af]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#fde68a]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#86efac]" />
              </div>
              <span className="font-semibold text-[#171614]">
                {mode === "everyone"
                  ? "GetFormKit Workspace — Live Inbox"
                  : "GetFormKit Edge API — Developer Mode"}
              </span>
              <span className="rounded-full bg-[#bbf7d0] px-2.5 py-0.5 text-[10px] font-bold text-[#15803d]">
                Spam-free
              </span>
            </div>

            {mode === "everyone" ? (
              <div className="grid min-h-[340px] lg:grid-cols-12">
                <aside className="hidden space-y-1 border-r border-[#e7e4dc] bg-[#fcfbf8] p-3 text-xs lg:col-span-2 lg:block">
                  {[
                    [Inbox, "Inbox", "3", true],
                    [ShieldBan, "Spam stopped", "89", false],
                    [LayoutTemplate, "Builder", "6", false],
                    [Users, "Client Links", "4", false],
                  ].map(([Icon, label, count, on]) => {
                    const Ico = Icon as typeof Inbox;
                    return (
                      <div
                        key={String(label)}
                        className={`flex items-center justify-between rounded-lg px-2.5 py-2 ${
                          on ? "bg-[#171614] font-semibold text-white" : "text-[#5d5b55]"
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <Ico className="h-3.5 w-3.5" />
                          {String(label)}
                        </span>
                        <span className="font-mono text-[10px] opacity-70">{String(count)}</span>
                      </div>
                    );
                  })}
                </aside>
                <div className="border-b border-[#e7e4dc] lg:col-span-4 lg:border-b-0 lg:border-r">
                  {DEMO_LEADS.map((lead, i) => (
                    <button
                      key={lead.name}
                      type="button"
                      onClick={() => setSelectedLead(i)}
                      className={`w-full border-b border-[#e7e4dc] px-4 py-3.5 text-left transition ${
                        selectedLead === i
                          ? "bg-[#fefce8] shadow-[inset_3px_0_0_#171614]"
                          : "hover:bg-[#faf9f6]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="flex items-center gap-2 font-semibold text-[#171614]">
                          <img
                            src={lead.img}
                            alt={lead.name}
                            className="h-5 w-5 rounded-full border border-[#d6d2c7] object-cover"
                          />
                          {lead.name}
                        </span>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${lead.chipCls}`}>
                          {lead.chip}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-xs text-[#5d5b55]">{lead.subject}</p>
                    </button>
                  ))}
                </div>
                <div className="space-y-4 p-6 lg:col-span-6">
                  <div className="flex items-center gap-3 border-b border-[#e7e4dc] pb-3">
                    <img
                      src={curLead.img}
                      alt={curLead.name}
                      className="h-9 w-9 rounded-full border border-[#d6d2c7] object-cover"
                    />
                    <div>
                      <h3 className="text-sm font-bold text-[#171614]">{curLead.subject}</h3>
                      <p className="text-xs text-[#5d5b55]">
                        {curLead.name} &lt;{curLead.email}&gt;
                      </p>
                    </div>
                  </div>
                  <p className="text-sm text-[#36342f]">
                    <strong>Quick summary:</strong> {curLead.summary}
                  </p>
                  <div className="rounded-xl border border-[#e7e4dc] bg-[#faf9f6] p-4 text-xs leading-relaxed text-[#36342f]">
                    <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#8c8980]">
                      Ready-to-send reply
                    </p>
                    {curLead.draft}
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid min-h-[340px] md:grid-cols-2">
                <div className="border-b border-[#e7e4dc] p-6 md:border-b-0 md:border-r">
                  <span className="rounded-full bg-[#bae6fd] px-2.5 py-0.5 text-[10px] font-bold text-[#0369a1]">
                    Drop-in compatible
                  </span>
                  <h3 className="mt-3 text-lg font-bold text-[#171614]">
                    Keep every field. Change one URL.
                  </h3>
                  <pre className="mt-4 overflow-x-auto rounded-xl bg-[#171614] p-4 font-mono text-xs leading-relaxed text-[#f6f4ef]">
{`- <form action="https://api.web3forms.com/submit">
+ <form action="https://api.getformkit.com/submit">
    <input name="access_key" value="YOUR_KEY" />
    <input name="subject" value="Lead: {{name}}" />
    <input type="checkbox" name="botcheck" hidden />
  </form>`}
                  </pre>
                </div>
                <div className="bg-[#faf9f6] p-6">
                  <span className="rounded-full bg-[#e9d5ff] px-2.5 py-0.5 text-[10px] font-bold text-[#6b21a8]">
                    Cloudflare Workers · D1 · R2
                  </span>
                  <h3 className="mt-3 text-lg font-bold text-[#171614]">
                    Zero duplicates. Full replay.
                  </h3>
                  <pre className="mt-4 overflow-x-auto rounded-xl bg-[#171614] p-4 font-mono text-xs leading-relaxed text-[#f6f4ef]">
{`{
  "success": true,
  "deduplicated": false,
  "spamScore": 3,
  "emailProvider": "resend (postmark standby)",
  "webhook": "200 OK · v1=7c4a…e90b"
}`}
                  </pre>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 2. BRAND LOGOS MARQUEE */}
      <section className="gk-row overflow-hidden bg-white py-6">
        <div className="gk-marquee-track items-center gap-10 px-6">
          {[...LOGOS, ...LOGOS].map(([slug, label, hex], i) => (
            <span
              key={`${slug}-${i}`}
              className="flex shrink-0 items-center gap-2 text-sm font-semibold text-[#5d5b55]"
            >
              <BrandLogo slug={slug} label={label} hex={hex} className="h-[18px] w-[18px]" />
              {label}
            </span>
          ))}
        </div>
      </section>

      {/* 3. PASTEL FEATURE GRID */}
      <section className="gk-row">
        <Reveal className="px-6 py-16 sm:px-10">
          <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#5d5b55]">
            Why people switch
          </span>
          <h2 className="mt-2.5 max-w-2xl text-[clamp(30px,4vw,46px)] font-bold leading-[1.07] text-[#171614]">
            Everything you actually need,{" "}
            <span className="gk-serif gk-hl gk-hl-mint">built right in.</span>
          </h2>
        </Reveal>
        <div className="grid border-t border-[#e7e4dc] md:grid-cols-3">
          {[
            { icon: Wand2, bg: "bg-[#fef08a]", title: "No-code visual builder", desc: "Pick a template, edit fields like a doc, and share a direct link—works even without a website." },
            { icon: ShieldCheck, bg: "bg-[#bbf7d0]", title: "Stops junk automatically", desc: "Blocks bots and fake promos across our network without forcing visitors to solve traffic-light puzzles." },
            { icon: Sparkles, bg: "bg-[#bae6fd]", title: "AI summary & reply drafts", desc: "Spot hot sales leads instantly, read a 1-line summary, and copy a polite reply in one click." },
            { icon: Users, bg: "bg-[#e9d5ff]", title: "Private client portals", desc: "Give every agency client their own clean inbox link—no passwords shared and no extra $9/mo fee." },
            { icon: MailCheck, bg: "bg-[#fed7aa]", title: "Backup email delivery", desc: "Automatic Resend → Postmark failover, multiple recipients, CC emails, and {{name}} variables." },
            { icon: CopyCheck, bg: "bg-[#fecdd3]", title: "Zero duplicate messages", desc: "Double-clicks on slow mobile networks are saved once, with a full delivery audit timeline." },
          ].map((item) => (
            <div
              key={item.title}
              className="border-b border-[#e7e4dc] p-8 transition hover:bg-[#faf9f6] md:border-r md:[&:nth-child(3n)]:border-r-0"
            >
              <div
                className={`mb-5 flex h-11 w-11 items-center justify-center rounded-xl border border-[#171614]/10 ${item.bg}`}
              >
                <item.icon className="h-5 w-5 text-[#171614]" strokeWidth={1.7} />
              </div>
              <h3 className="text-lg font-bold text-[#171614]">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#5d5b55]">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 3b. COMPLETE FEATURE DIRECTORY (PLAIN-ENGLISH BREAKDOWN) */}
      <section className="gk-row bg-[#faf9f6] px-6 py-16 sm:px-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#5d5b55]">
              Full Feature List · {ALL_FEATURES.length} Built-in Capabilities
            </span>
            <h2 className="mt-2.5 max-w-2xl text-[clamp(28px,3.6vw,42px)] font-bold leading-[1.08] text-[#171614]">
              Every single feature,{" "}
              <span className="gk-serif gk-hl gk-hl-butter">clearly explained.</span>
            </h2>
            <p className="mt-2 max-w-xl text-sm text-[#5d5b55]">
              No hidden add-ons or confusing jargon. Filter by category to see exactly what runs
              under the hood for your forms, clients, and team.
            </p>
          </div>
          <button type="button" onClick={onOpenDashboard} className="gk-btn-dark">
            Try it free →
          </button>
        </div>

        <div className="mt-7 flex flex-wrap gap-1.5">
          {FEATURE_CATEGORIES.map((cat) => {
            const active = featureCat === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setFeatureCat(cat)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "border-[#171614] bg-[#171614] text-white"
                    : "border-[#e7e4dc] bg-white text-[#5d5b55] hover:border-[#171614] hover:text-[#171614]"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ALL_FEATURES.filter((f) => featureCat === "All" || f.cat === featureCat)
            .slice(0, featureCat === "All" ? 9 : 12)
            .map((feat) => (
            <button
              key={feat.title}
              type="button"
              onClick={() => onOpenFeaturePage(CATEGORY_TO_SLUG[feat.cat])}
              className="group rounded-xl border border-[#e7e4dc] bg-white p-5 text-left transition hover:border-[#171614]/50"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className={`h-2 w-2 rounded-full ${feat.dot}`} />
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#8c8980]">
                    {feat.cat}
                  </span>
                </div>
                <span className="text-[11px] font-semibold text-[#8c8980] transition group-hover:text-[#171614]">
                  View →
                </span>
              </div>
              <h3 className="mt-2 text-sm font-bold text-[#171614]">{feat.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#5d5b55]">{feat.desc}</p>
            </button>
          ))}
        </div>

        <div className="mt-6 flex justify-center">
          <button
            type="button"
            onClick={() => onOpenFeaturePage("forms-pages")}
            className="gk-btn-line"
          >
            View all {ALL_FEATURES.length} features in detail →
          </button>
        </div>
      </section>

      {/* 3c. FORM TEMPLATES SECTION (COPY-PASTE READY) */}
      {(() => {
        const templates = [
          {
            name: "Contact Form",
            dot: "bg-[#fef08a]",
            desc: "Classic name, email, and message form with honeypot protection.",
            fields: ["Name (text)", "Email (email)", "Message (textarea)", "Botcheck (hidden)"],
            code: `<form action="https://api.getformkit.com/submit" method="POST">
  <input type="hidden" name="access_key" value="YOUR_KEY" />
  <input type="checkbox" name="botcheck" style="display:none" />
  <input type="text" name="name" placeholder="Your name" required />
  <input type="email" name="email" placeholder="you@company.com" required />
  <textarea name="message" placeholder="How can we help?" required></textarea>
  <button type="submit">Send Message</button>
</form>`,
          },
          {
            name: "Waitlist Signup",
            dot: "bg-[#bbf7d0]",
            desc: "Single-input launch waitlist with optional role/company tag.",
            fields: ["Email (email)", "Company (text)", "UTM attribution (auto)"],
            code: `<form action="https://api.getformkit.com/submit" method="POST">
  <input type="hidden" name="access_key" value="YOUR_KEY" />
  <input type="hidden" name="subject" value="New Waitlist Signup" />
  <input type="email" name="email" placeholder="you@domain.com" required />
  <button type="submit">Join Waitlist</button>
</form>`,
          },
          {
            name: "Support Ticket",
            dot: "bg-[#bae6fd]",
            desc: "Priority selector + screenshot attachment ready for R2.",
            fields: ["Email", "Priority (select)", "Issue details", "Attachment (file)"],
            code: `<form action="https://api.getformkit.com/submit" method="POST" enctype="multipart/form-data">
  <input type="hidden" name="access_key" value="YOUR_KEY" />
  <select name="priority"><option>Low</option><option>High</option><option>Urgent</option></select>
  <input type="email" name="email" required />
  <textarea name="message" required></textarea>
  <input type="file" name="screenshot" />
  <button type="submit">Submit Ticket</button>
</form>`,
          },
          {
            name: "Quote Request",
            dot: "bg-[#e9d5ff]",
            desc: "Qualify agency or B2B leads with budget and project scope.",
            fields: ["Name", "Company", "Budget (select)", "Project brief"],
            code: `<form action="https://api.getformkit.com/submit" method="POST">
  <input type="hidden" name="access_key" value="YOUR_KEY" />
  <input type="hidden" name="subject" value="Quote Request: {{company}}" />
  <input type="text" name="company" placeholder="Company" required />
  <select name="budget"><option>$1k–$5k</option><option>$5k–$15k</option><option>$15k+</option></select>
  <input type="email" name="email" required />
  <textarea name="scope" placeholder="Project details" required></textarea>
  <button type="submit">Request Quote</button>
</form>`,
          },
          {
            name: "Job Application",
            dot: "bg-[#fed7aa]",
            desc: "Collect applicant links and PDF resumes with safe extension checks.",
            fields: ["Full name", "Email", "Portfolio URL", "Resume PDF (file)"],
            code: `<form action="https://api.getformkit.com/submit" method="POST" enctype="multipart/form-data">
  <input type="hidden" name="access_key" value="YOUR_KEY" />
  <input type="text" name="name" placeholder="Full name" required />
  <input type="email" name="email" required />
  <input type="url" name="portfolio" placeholder="https://..." />
  <input type="file" name="resume" accept=".pdf" required />
  <button type="submit">Apply Now</button>
</form>`,
          },
          {
            name: "Feedback Widget",
            dot: "bg-[#fecdd3]",
            desc: "Quick product rating and comment box for docs or SaaS apps.",
            fields: ["Rating (select)", "Email (optional)", "Comment"],
            code: `<form action="https://api.getformkit.com/submit" method="POST">
  <input type="hidden" name="access_key" value="YOUR_KEY" />
  <select name="rating"><option>5 - Loved it</option><option>3 - Okay</option><option>1 - Needs work</option></select>
  <textarea name="comment" placeholder="What could be better?" required></textarea>
  <button type="submit">Send Feedback</button>
</form>`,
          },
        ];
        const tpl = templates[activeTemplate] ?? templates[0]!;
        return (
          <section className="gk-row bg-white px-6 py-16 sm:px-10">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#5d5b55]">
                  Ready-Made Form Templates
                </span>
                <h2 className="mt-2.5 text-[clamp(28px,3.6vw,42px)] font-bold leading-[1.08] text-[#171614]">
                  Copy a template,{" "}
                  <span className="gk-serif gk-hl gk-hl-mint">ship in seconds.</span>
                </h2>
              </div>
              <button type="button" onClick={onOpenDashboard} className="gk-btn-dark">
                Customize in Builder →
              </button>
            </div>

            <div className="mt-7 grid gap-6 lg:grid-cols-12">
              <div className="grid gap-2.5 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
                {templates.map((t, idx) => (
                  <button
                    key={t.name}
                    type="button"
                    onClick={() => setActiveTemplate(idx)}
                    className={`rounded-xl border p-4 text-left transition ${
                      idx === activeTemplate
                        ? "border-[#171614] bg-[#fefce8]"
                        : "border-[#e7e4dc] bg-[#faf9f6] hover:border-[#171614]/40 hover:bg-white"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className={`h-2 w-2 rounded-full ${t.dot}`} />
                      <strong className="text-sm text-[#171614]">{t.name}</strong>
                    </div>
                    <p className="mt-1 text-xs text-[#5d5b55]">{t.desc}</p>
                  </button>
                ))}
              </div>

              <div className="flex flex-col overflow-hidden rounded-2xl border border-[#e7e4dc] bg-[#faf9f6] lg:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e7e4dc] bg-white px-5 py-3">
                  <div className="flex items-center gap-1 rounded-lg bg-[#f3f1ec] p-0.5">
                    <button
                      type="button"
                      onClick={() => setTplTab("preview")}
                      className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
                        tplTab === "preview"
                          ? "bg-white text-[#171614] shadow-xs"
                          : "text-[#5d5b55] hover:text-[#171614]"
                      }`}
                    >
                      Visual Preview
                    </button>
                    <button
                      type="button"
                      onClick={() => setTplTab("code")}
                      className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
                        tplTab === "code"
                          ? "bg-white text-[#171614] shadow-xs"
                          : "text-[#5d5b55] hover:text-[#171614]"
                      }`}
                    >
                      HTML Code
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(tpl.code);
                      setCopiedTpl(true);
                      setTimeout(() => setCopiedTpl(false), 1500);
                    }}
                    className="gk-btn-line !h-8 !px-3 !text-xs"
                  >
                    {copiedTpl ? "Copied!" : "Copy HTML"}
                  </button>
                </div>

                {tplTab === "preview" ? (
                  <div key={tpl.name} className="gk-pop-in flex flex-1 items-center justify-center p-6 sm:p-8">
                    <div className="w-full max-w-md rounded-2xl border border-[#e7e4dc] bg-white p-6 shadow-[0_18px_45px_-26px_rgba(23,22,20,0.2)]">
                      <div className="mb-4 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className={`h-2.5 w-2.5 rounded-full ${tpl.dot}`} />
                          <strong className="text-base text-[#171614]">{tpl.name}</strong>
                        </div>
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#86efac] bg-[#bbf7d0]/60 px-2 py-0.5 font-mono text-[9px] font-bold text-[#14532d]">
                          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#15803d]" />
                          Live Ready
                        </span>
                      </div>
                      <div className="space-y-3">
                        {tpl.fields
                          .filter((f) => !f.toLowerCase().includes("botcheck") && !f.toLowerCase().includes("utm"))
                          .map((f) => (
                            <div key={f}>
                              <label className="block text-[11px] font-semibold text-[#36342f]">
                                {f.split(" (")[0]}
                              </label>
                              {f.toLowerCase().includes("message") ||
                              f.toLowerCase().includes("brief") ||
                              f.toLowerCase().includes("comment") ||
                              f.toLowerCase().includes("details") ? (
                                <div className="mt-1 h-16 w-full rounded-lg border border-[#e7e4dc] bg-[#faf9f6]" />
                              ) : (
                                <div className="mt-1 h-9 w-full rounded-lg border border-[#e7e4dc] bg-[#faf9f6]" />
                              )}
                            </div>
                          ))}
                        <button
                          type="button"
                          onClick={onOpenDashboard}
                          className="gk-btn-dark mt-2 w-full"
                        >
                          Use This Template →
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <pre className="flex-1 overflow-x-auto bg-[#171614] p-5 font-mono text-xs leading-relaxed text-[#f6f4ef]">
                    {tpl.code}
                  </pre>
                )}
              </div>
            </div>
          </section>
        );
      })()}

      {/* 4. INTEGRATIONS & AI-ERA ECOSYSTEM */}
      <section className="gk-row bg-white px-6 py-16 sm:px-10">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#5d5b55]">
              Integrations &amp; AI Agents
            </span>
            <h2 className="mt-2.5 text-[clamp(28px,3.6vw,42px)] font-bold leading-[1.08] text-[#171614]">
              Send leads into your{" "}
              <span className="gk-serif gk-hl gk-hl-lav">favorite tools &amp; AI.</span>
            </h2>
            <p className="mt-2 max-w-xl text-sm text-[#5d5b55]">
              Built-in Slack, Discord, Telegram, Resend, and Gemini AI—plus native MCP for
              Claude/Cursor/ChatGPT and webhook guides for Notion, Google Sheets, Airtable, and Zapier.
            </p>
          </div>
          <button type="button" onClick={onOpenIntegrations} className="gk-btn-line">
            Explore all 17 integrations →
          </button>
        </div>

        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { name: "Claude & Cursor", slug: "anthropic", hex: "171614", tag: "MCP Native", desc: "Ask AI to summarize leads, star hot buyers, or create forms." },
            { name: "Notion", slug: "notion", hex: "171614", tag: "Built-in", desc: "Save every lead as a row in your CRM or task database." },
            { name: "Google Sheets", slug: "googlesheets", hex: "34A853", tag: "Via Webhook", desc: "Auto-log every submission to a live shared spreadsheet." },
            { name: "Slack", slug: "slack", hex: "4A154B", tag: "Built-in", desc: "Instant team channel alerts with spam filtered out first." },
            { name: "ChatGPT & OpenAI", slug: "openai", hex: "171614", tag: "MCP Native", desc: "Connect AI assistants directly to your form workspace." },
            { name: "n8n AI Workflows", slug: "n8n", hex: "EA4B71", tag: "Via Webhook", desc: "Trigger custom AI agents and follow-up flows on submit." },
            { name: "HubSpot", slug: "hubspot", hex: "FF7A59", tag: "Via Webhook", desc: "Create contacts and sales deals automatically." },
            { name: "Zapier & Make", slug: "zapier", hex: "FF4A00", tag: "Via Webhook", desc: "Connect forms to 6,000+ apps with signed webhooks." },
          ].map((it) => (
            <button
              key={it.name}
              type="button"
              onClick={onOpenIntegrations}
              className="group rounded-xl border border-[#e7e4dc] bg-[#faf9f6] p-4 text-left transition hover:border-[#171614] hover:bg-white"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-sm font-bold text-[#171614]">
                  <BrandLogo slug={it.slug} label={it.name} hex={it.hex} className="h-4 w-4" />
                  {it.name}
                </span>
                <span className="font-mono text-[9px] font-semibold uppercase text-[#8c8980]">
                  {it.tag}
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#5d5b55]">{it.desc}</p>
            </button>
          ))}
        </div>
      </section>

      {/* 4b. REPLACING TOP 8 TOOLS */}
      <section className="gk-row px-6 py-16 sm:px-10">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#5d5b55]">
              One Switch, Any Platform
            </span>
            <h2 className="mt-2.5 text-[clamp(28px,3.6vw,42px)] font-bold leading-[1.08] text-[#171614]">
              Built to beat the <span className="gk-serif gk-hl gk-hl-sky">top 8</span> form tools.
            </h2>
          </div>
          <button type="button" onClick={onOpenCompare} className="gk-btn-line">
            Open full comparison →
          </button>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            "Web3Forms",
            "Formspree",
            "Getform",
            "Formspark",
            "Basin",
            "Tally",
            "Typeform",
            "Jotform",
          ].map((tool) => (
            <button
              key={tool}
              type="button"
              onClick={onOpenCompare}
              className="rounded-xl border border-[#e7e4dc] bg-[#faf9f6] px-4 py-3 text-left text-sm font-semibold text-[#171614] transition hover:border-[#171614] hover:bg-white"
            >
              vs {tool} →
            </button>
          ))}
        </div>
      </section>

      {/* 5. PHOTO SPREAD */}
      <section className="gk-row grid md:grid-cols-2">
        <div className="relative min-h-[320px] overflow-hidden bg-[#f3f1ec]">
          <img
            src="https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1200&q=80"
            alt="Team collaborating"
            className="h-full w-full object-cover transition duration-700 hover:scale-105"
            loading="lazy"
          />
        </div>
        <div className="flex flex-col justify-center gap-4 border-t border-[#e7e4dc] p-8 sm:p-12 md:border-l md:border-t-0">
          <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#5d5b55]">
            Privacy First
          </span>
          <h2 className="text-3xl font-bold leading-tight text-[#171614]">
            Your leads stay <span className="gk-serif gk-hl gk-hl-lav">yours alone.</span>
          </h2>
          <p className="text-sm leading-relaxed text-[#5d5b55]">
            We never sell or share customer contact details. Behind the scenes, one-way anonymous
            hashes block repeat spammers across the network while keeping every message strictly
            private inside your workspace.
          </p>
          <div className="pt-2 flex flex-wrap gap-2.5">
            <button type="button" onClick={onOpenDashboard} className="gk-btn-dark">
              Create your free form
            </button>
            <button type="button" onClick={onOpenMigrate} className="gk-btn-line">
              Live migration tester
            </button>
          </div>
        </div>
      </section>

      {/* 6. HONEST SAVINGS CALCULATOR */}
      <section className="gk-row">
        <div className="px-6 py-14 sm:px-10">
          <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#5d5b55]">
            Cost Calculator
          </span>
          <h2 className="mt-2.5 text-[clamp(28px,3.6vw,42px)] font-bold text-[#171614]">
            Stop paying surprise <span className="gk-serif gk-hl gk-hl-butter">add-on fees.</span>
          </h2>
        </div>
        <div className="grid border-t border-[#e7e4dc] md:grid-cols-12">
          <div className="space-y-6 p-8 sm:p-10 md:col-span-7 md:border-r md:border-[#e7e4dc]">
            <div>
              <div className="flex justify-between text-sm font-semibold">
                <span>Team members</span>
                <span className="font-mono">{seats} seats</span>
              </div>
              <input
                type="range"
                min={1}
                max={20}
                value={seats}
                onChange={(e) => setSeats(Number(e.target.value))}
                className="mt-2 w-full accent-[#171614]"
              />
            </div>
            <div>
              <div className="flex justify-between text-sm font-semibold">
                <span>File upload storage</span>
                <span className="font-mono">{gb} GB</span>
              </div>
              <input
                type="range"
                min={0}
                max={50}
                step={5}
                value={gb}
                onChange={(e) => setGb(Number(e.target.value))}
                className="mt-2 w-full accent-[#171614]"
              />
            </div>
            <label className="flex cursor-pointer items-center gap-2.5 text-sm">
              <input
                type="checkbox"
                checked={whitelabel}
                onChange={(e) => setWhitelabel(e.target.checked)}
                className="h-4 w-4 accent-[#171614]"
              />
              Remove branding / White-label (+$9/mo on Web3Forms)
            </label>
          </div>
          <div className="flex flex-col justify-center gap-4 bg-[#fefce8] p-8 sm:p-10 md:col-span-5">
            <div className="flex items-baseline justify-between border-b border-[#171614]/15 pb-3">
              <span className="text-sm text-[#5d5b55]">Web3Forms + add-ons</span>
              <strong className="font-mono text-2xl text-[#be123c]">${competitorBill}/mo</strong>
            </div>
            <div className="flex items-baseline justify-between border-b border-[#171614]/15 pb-3">
              <span className="text-sm font-semibold text-[#171614]">GetFormKit all-in</span>
              <strong className="font-mono text-2xl text-[#15803d]">${gfkBill}/mo</strong>
            </div>
            <p className="text-xs text-[#5d5b55]">
              {savings > 0
                ? `You save $${savings}/mo ($${savings * 12}/year) with white-label portals & seats included.`
                : "Flat, predictable pricing—no surprise add-on fees."}
            </p>
          </div>
        </div>
      </section>

      {/* 7. PRICING */}
      <section className="gk-row">
        <div className="px-6 py-14 sm:px-10">
          <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#5d5b55]">
            Pricing
          </span>
          <h2 className="mt-2.5 text-[clamp(28px,3.6vw,42px)] font-bold text-[#171614]">
            Start free. Grow <span className="gk-serif gk-hl gk-hl-mint">comfortably.</span>
          </h2>
        </div>
        <div className="grid border-t border-[#e7e4dc] sm:grid-cols-2 lg:grid-cols-4">
          {[
            { name: "Free", price: "$0", sub: "Forever free", feat: false, items: ["500 messages/mo", "90-day history & CSV", "Visual builder + link", "Turnstile + 1 webhook"] },
            { name: "Pro", price: "$12", sub: "/mo yearly ($15 monthly)", feat: false, items: ["15,000 messages/mo", "2-year history + 10 GB", "Auto-replies & CC emails", "10 webhooks + replay"] },
            { name: "AI Lead", price: "$23", sub: "/mo yearly ($29 monthly)", feat: true, items: ["25,000 messages/mo", "AI urgency & summary", "1-click reply drafts", "Slack, Discord, Telegram"] },
            { name: "Agency", price: "$47", sub: "/mo yearly ($59 monthly)", feat: false, items: ["50,000 messages/mo", "White-label portals included", "25 GB · 15 team seats", "24h priority support"] },
          ].map((p) => (
            <div
              key={p.name}
              className={`flex flex-col border-b border-[#e7e4dc] p-7 lg:border-b-0 lg:border-r lg:last:border-r-0 ${
                p.feat ? "bg-[#171614] text-white" : "bg-white text-[#171614]"
              }`}
            >
              <div className="flex items-center justify-between">
                <strong className="text-base">{p.name}</strong>
                {p.feat && (
                  <span className="rounded-full bg-[#fef08a] px-2.5 py-0.5 text-[10px] font-bold text-[#171614]">
                    Popular
                  </span>
                )}
              </div>
              <div className="mt-3 text-4xl font-bold tracking-tight">{p.price}</div>
              <p className={`text-xs ${p.feat ? "text-[#c9c6be]" : "text-[#5d5b55]"}`}>{p.sub}</p>
              <ul className="my-6 flex-1 space-y-2 text-xs">
                {p.items.map((it) => (
                  <li key={it} className={p.feat ? "text-[#e5e2db]" : "text-[#36342f]"}>
                    ✓ {it}
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={onOpenDashboard}
                className={
                  p.feat
                    ? "rounded-lg bg-[#fef08a] px-4 py-2.5 text-sm font-bold text-[#171614] transition hover:bg-white"
                    : "gk-btn-line w-full"
                }
              >
                Choose {p.name}
              </button>
            </div>
          ))}
        </div>

        {/* Full Pricing & Feature Comparison Matrix */}
        <div className="border-t border-[#e7e4dc] bg-[#faf9f6] px-6 py-10 sm:px-10">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-[#171614]">Compare plans &amp; features</h3>
              <p className="text-xs text-[#5d5b55]">
                Every plan includes spam protection, CSV/JSON exports, analytics, and the built-in MCP server.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenFeaturePage("forms-pages")}
              className="text-xs font-semibold text-[#171614] underline underline-offset-4"
            >
              Browse all feature pages →
            </button>
          </div>
          <div className="overflow-x-auto rounded-xl border border-[#e7e4dc] bg-white">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead className="border-b border-[#e7e4dc] bg-[#faf9f6] text-[11px] uppercase tracking-wider text-[#5d5b55]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Feature</th>
                  <th className="px-4 py-3 font-semibold">Free ($0)</th>
                  <th className="px-4 py-3 font-semibold">Pro ($15)</th>
                  <th className="px-4 py-3 font-semibold text-[#171614]">AI Lead ($29)</th>
                  <th className="px-4 py-3 font-semibold">Agency ($59)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e7e4dc] text-[#36342f]">
                {[
                  ["Monthly submissions", "500", "15,000", "25,000", "50,000"],
                  ["Max forms", "10", "100", "250", "1,000"],
                  ["Submission history", "90 days", "2 years", "2 years", "3 years"],
                  ["Max email recipients / form", "1", "5", "10", "20"],
                  ["Webhook endpoints", "1", "10", "25", "100"],
                  ["Honeypot + Turnstile / hCaptcha / reCAPTCHA", "✓", "✓", "✓", "✓"],
                  ["Built-in Thank-You page & CSV/JSON export", "✓", "✓", "✓", "✓"],
                  ["Inbox Star, Internal Notes & 14d Analytics", "✓", "✓", "✓", "✓"],
                  ["Built-in Remote MCP Server (POST /mcp)", "✓", "✓", "✓", "✓"],
                  ["File uploads (R2 storage)", "—", "✓", "✓", "✓"],
                  ["Autoresponder confirmations", "—", "✓", "✓", "✓"],
                  ["AI Lead Triage & Reply Drafts", "—", "—", "✓", "✓"],
                  ["White-label Client Portals", "—", "—", "—", "✓"],
                ].map(([label, free, pro, ai, agency]) => (
                  <tr key={label} className="hover:bg-[#faf9f6]">
                    <td className="px-4 py-2.5 font-medium text-[#171614]">{label}</td>
                    <td className="px-4 py-2.5">{free}</td>
                    <td className="px-4 py-2.5">{pro}</td>
                    <td className="bg-[#fefce8]/50 px-4 py-2.5 font-semibold text-[#171614]">{ai}</td>
                    <td className="px-4 py-2.5">{agency}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 8. FAQ */}
      <section>
        <div className="px-6 py-12 sm:px-10">
          <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#5d5b55]">
            FAQ
          </span>
          <h2 className="mt-2 text-3xl font-bold text-[#171614]">
            Quick <span className="gk-serif">answers.</span>
          </h2>
        </div>
        {FAQS.map((item, idx) => (
          <div key={item.q} className="border-t border-[#e7e4dc]">
            <button
              type="button"
              onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
              className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left text-sm font-semibold text-[#171614] sm:px-10"
            >
              <span>{item.q}</span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-[#5d5b55] transition-transform ${
                  openFaq === idx ? "rotate-180" : ""
                }`}
              />
            </button>
            {openFaq === idx && (
              <p className="max-w-3xl px-6 pb-5 text-sm leading-relaxed text-[#5d5b55] sm:px-10">
                {item.a}
              </p>
            )}
          </div>
        ))}
      </section>
    </div>
  );
}
