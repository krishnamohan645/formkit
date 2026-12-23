import { useState } from "react";
import { ArrowRight, Check, Copy } from "lucide-react";
import { BrandLogo } from "./BrandLogo.js";

type IntGroup = "All" | "AI & Agents" | "Built-in" | "Apps & CRMs";

interface IntegrationItem {
  name: string;
  slug: string;
  hex: string;
  group: Exclude<IntGroup, "All">;
  badge: "Built-in" | "MCP Native" | "Via Webhook";
  badgeCls: string;
  purpose: string;
  setup: string;
  /** Block id of the step-by-step guide in integrationDocs.ts */
  guide: string;
}

const INTEGRATIONS: IntegrationItem[] = [
  // AI & Agents
  {
    name: "Claude Code & Desktop",
    slug: "anthropic",
    hex: "171614",
    group: "AI & Agents",
    badge: "MCP Native",
    badgeCls: "bg-[#bae6fd] text-[#0c4a6e]",
    purpose: "Ask Claude to create forms, summarize unread leads, star hot buyers, or read daily analytics.",
    setup: "Run one command in Claude Code, or add a short config to Claude Desktop, with your API key.",
    guide: "connect-claude",
  },
  {
    name: "Cursor",
    slug: "cursor",
    hex: "171614",
    group: "AI & Agents",
    badge: "MCP Native",
    badgeCls: "bg-[#bae6fd] text-[#0c4a6e]",
    purpose: "Let your coding assistant generate forms and wire endpoints straight into your codebase.",
    setup: "Add GetFormKit to your Cursor MCP config using your Bearer API key.",
    guide: "connect-cursor",
  },
  {
    name: "ChatGPT & OpenAI",
    slug: "openai",
    hex: "171614",
    group: "AI & Agents",
    badge: "MCP Native",
    badgeCls: "bg-[#bae6fd] text-[#0c4a6e]",
    purpose: "Connect AI assistants to inspect submissions, answer support questions, and draft replies.",
    setup: "Use our MCP server from the OpenAI API, or a custom GPT Action inside ChatGPT.",
    guide: "connect-openai",
  },
  {
    name: "Google Gemini AI",
    slug: "googlegemini",
    hex: "4285F4",
    group: "AI & Agents",
    badge: "Built-in",
    badgeCls: "bg-[#bbf7d0] text-[#14532d]",
    purpose: "Automatically detects spam, scores buyer urgency (1–10), summarizes leads, and drafts replies.",
    setup: "Turn on AI Triage inside Forms → Settings (AI Lead plan and up).",
    guide: "connect-gemini",
  },
  {
    name: "n8n AI Workflows",
    slug: "n8n",
    hex: "EA4B71",
    group: "AI & Agents",
    badge: "Via Webhook",
    badgeCls: "bg-[#fef08a] text-[#713f12]",
    purpose: "Trigger automated AI agents, CRM enrichments, and custom follow-up chains on every lead.",
    setup: "Paste your n8n Webhook node URL under Webhooks in the dashboard (HMAC signed).",
    guide: "connect-n8n",
  },
  // Built-in
  {
    name: "Slack",
    slug: "slack",
    hex: "4A154B",
    group: "Built-in",
    badge: "Built-in",
    badgeCls: "bg-[#bbf7d0] text-[#14532d]",
    purpose: "Alert your sales or support channel the second a real lead submits—spam filtered out first.",
    setup: "Paste your Slack Incoming Webhook URL inside Forms → Settings.",
    guide: "connect-slack",
  },
  {
    name: "Discord",
    slug: "discord",
    hex: "5865F2",
    group: "Built-in",
    badge: "Built-in",
    badgeCls: "bg-[#bbf7d0] text-[#14532d]",
    purpose: "Get clean formatted submission cards right inside your team or community Discord server.",
    setup: "Paste your Discord channel Webhook URL inside Forms → Settings.",
    guide: "connect-discord",
  },
  {
    name: "Telegram",
    slug: "telegram",
    hex: "26A5E4",
    group: "Built-in",
    badge: "Built-in",
    badgeCls: "bg-[#bbf7d0] text-[#14532d]",
    purpose: "Receive instant lead pings straight on your phone via a private Telegram bot.",
    setup: "Add your Telegram Bot Token and Chat ID inside Forms → Settings.",
    guide: "connect-telegram",
  },
  {
    name: "Resend & Postmark",
    slug: "resend",
    hex: "171614",
    group: "Built-in",
    badge: "Built-in",
    badgeCls: "bg-[#bbf7d0] text-[#14532d]",
    purpose: "Reliable email alerts and autoresponders with automatic backup failover if one provider drops.",
    setup: "Already set up for you: just verify your notification email. Self-hosters add their own keys.",
    guide: "connect-email",
  },
  {
    name: "Cloudflare Turnstile",
    slug: "cloudflare",
    hex: "F38020",
    group: "Built-in",
    badge: "Built-in",
    badgeCls: "bg-[#bbf7d0] text-[#14532d]",
    purpose: "Block bots silently without annoying traffic-light CAPTCHA puzzles that kill conversions.",
    setup: "Turn on Turnstile and paste your Secret Key inside Forms → Settings, then add the widget.",
    guide: "connect-turnstile",
  },
  // Apps & CRMs
  {
    name: "Notion",
    slug: "notion",
    hex: "171614",
    group: "Apps & CRMs",
    badge: "Built-in",
    badgeCls: "bg-[#bbf7d0] text-[#14532d]",
    purpose: "Turn every form submission into a new page inside your Notion CRM, roadmap, or content tracker.",
    setup: "Add your Notion token and database link inside Forms → Settings. No Zapier needed.",
    guide: "connect-notion",
  },
  {
    name: "Google Sheets",
    slug: "googlesheets",
    hex: "34A853",
    group: "Apps & CRMs",
    badge: "Via Webhook",
    badgeCls: "bg-[#fef08a] text-[#713f12]",
    purpose: "Keep a live spreadsheet backup of every inquiry, RSVP, or order for easy sharing and formulas.",
    setup: "Use our free Apps Script, or a Google Sheets 'Create Row' step in Zapier or Make.",
    guide: "connect-google-sheets",
  },
  {
    name: "Airtable",
    slug: "airtable",
    hex: "18BFFF",
    group: "Apps & CRMs",
    badge: "Via Webhook",
    badgeCls: "bg-[#fef08a] text-[#713f12]",
    purpose: "Organize leads, hiring applicants, or client requests in a visual Kanban or calendar view.",
    setup: "Point a webhook to Airtable Automations (When webhook received → Create record).",
    guide: "connect-airtable",
  },
  {
    name: "HubSpot",
    slug: "hubspot",
    hex: "FF7A59",
    group: "Apps & CRMs",
    badge: "Via Webhook",
    badgeCls: "bg-[#fef08a] text-[#713f12]",
    purpose: "Automatically create contacts and sales pipeline deals when someone submits your pricing form.",
    setup: "Route HMAC-signed webhooks via Make/Zapier/n8n into HubSpot Create Contact.",
    guide: "connect-hubspot",
  },
  {
    name: "Linear",
    slug: "linear",
    hex: "5E6AD2",
    group: "Apps & CRMs",
    badge: "Via Webhook",
    badgeCls: "bg-[#fef08a] text-[#713f12]",
    purpose: "Turn bug reports and customer feedback forms straight into triaged engineering issues.",
    setup: "Connect your form webhook to Linear's Create Issue action via Zapier, Make, or n8n.",
    guide: "connect-linear",
  },
  {
    name: "Zapier",
    slug: "zapier",
    hex: "FF4A00",
    group: "Apps & CRMs",
    badge: "Via Webhook",
    badgeCls: "bg-[#fef08a] text-[#713f12]",
    purpose: "Connect your forms to 6,000+ apps without writing backend glue code.",
    setup: "Create a Catch Hook in Zapier and paste the URL in Dashboard → Webhooks.",
    guide: "connect-zapier",
  },
  {
    name: "Make",
    slug: "make",
    hex: "6D00CC",
    group: "Apps & CRMs",
    badge: "Via Webhook",
    badgeCls: "bg-[#fef08a] text-[#713f12]",
    purpose: "Build visual multi-step automations (filters, routers, AI steps, CRM syncs) on every lead.",
    setup: "Create a Custom Webhook module in Make and paste its URL in Dashboard → Webhooks.",
    guide: "connect-make",
  },
];

const MCP_CONFIG = `{
  "mcpServers": {
    "getformkit": {
      "url": "https://api.getformkit.com/mcp",
      "headers": {
        "Authorization": "Bearer gfk_live_YOUR_API_KEY"
      }
    }
  }
}`;

interface IntegrationsViewProps {
  onOpenDashboard: () => void;
  onOpenDocs: (blockId: string) => void;
}

export function IntegrationsView({ onOpenDashboard, onOpenDocs }: IntegrationsViewProps) {
  const [group, setGroup] = useState<IntGroup>("All");
  const [copied, setCopied] = useState(false);

  const visible = INTEGRATIONS.filter((i) => group === "All" || i.group === group);

  const copyConfig = async () => {
    await navigator.clipboard.writeText(MCP_CONFIG);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="min-h-[calc(100dvh-160px)]">
      {/* Header */}
      <section className="gk-row bg-[#faf9f6] px-6 py-14 sm:px-10">
        <span className="inline-flex items-center gap-2 rounded-full border border-[#e7e4dc] bg-white px-3 py-1 font-mono text-[11px] font-semibold text-[#5d5b55]">
          {INTEGRATIONS.length} Integrations · Native + MCP + Webhooks
        </span>
        <h1 className="mt-4 max-w-3xl text-[clamp(32px,4.5vw,50px)] font-bold leading-[1.06] text-[#171614]">
          Connect every form to your{" "}
          <span className="gk-serif gk-hl gk-hl-sky">apps &amp; AI agents.</span>
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#5d5b55] sm:text-base">
          Every integration below explains <strong>what it&apos;s for</strong> in plain English—and
          whether it&apos;s <strong>Built-in</strong>, connected via our native{" "}
          <strong>MCP server</strong>, or wired in minutes using HMAC-signed{" "}
          <strong>Webhooks</strong>.
        </p>

        <div className="mt-7 flex flex-wrap gap-1.5">
          {(["All", "AI & Agents", "Built-in", "Apps & CRMs"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setGroup(tab)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                group === tab
                  ? "border-[#171614] bg-[#171614] text-white"
                  : "border-[#e7e4dc] bg-white text-[#5d5b55] hover:border-[#171614] hover:text-[#171614]"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </section>

      {/* Integration Cards */}
      <section className="gk-row bg-white px-6 py-12 sm:px-10">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((item) => (
            <div
              key={item.name}
              className="flex flex-col justify-between rounded-xl border border-[#e7e4dc] bg-[#faf9f6] p-5 transition hover:border-[#171614]/40 hover:bg-white"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#e7e4dc] bg-white">
                      <BrandLogo slug={item.slug} label={item.name} hex={item.hex} className="h-4 w-4" />
                    </span>
                    <h2 className="text-sm font-bold text-[#171614]">{item.name}</h2>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${item.badgeCls}`}
                  >
                    {item.badge}
                  </span>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-[#36342f]">
                  <strong>What it&apos;s for:</strong> {item.purpose}
                </p>
              </div>
              <div className="mt-3 border-t border-[#e7e4dc] pt-3 text-[11px] leading-relaxed text-[#5d5b55]">
                <p>
                  <strong>Setup:</strong> {item.setup}
                </p>
                <button
                  type="button"
                  onClick={() => onOpenDocs(item.guide)}
                  aria-label={`${item.name} setup guide`}
                  className="mt-2 inline-flex items-center gap-1 font-semibold text-[#171614] underline underline-offset-2"
                >
                  Setup guide
                  <ArrowRight className="h-3 w-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Native MCP Quick Setup */}
      <section className="bg-[#faf9f6] px-6 py-12 sm:px-10">
        <div className="grid gap-8 rounded-2xl border border-[#e7e4dc] bg-white p-6 sm:p-8 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <span className="rounded-full bg-[#bae6fd] px-2.5 py-0.5 text-[10px] font-bold text-[#0c4a6e]">
              AI-Era Ready · POST /mcp
            </span>
            <h2 className="mt-3 text-2xl font-bold text-[#171614]">
              One server connects <span className="gk-serif gk-hl gk-hl-butter">your AI tools.</span>
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#5d5b55]">
              Our built-in remote MCP server lets Claude, Cursor, and the OpenAI API securely
              manage your workspace using 5 live tools: <code className="text-xs">list_forms</code>,{" "}
              <code className="text-xs">create_form</code>, <code className="text-xs">list_submissions</code>,{" "}
              <code className="text-xs">update_submission</code>, and{" "}
              <code className="text-xs">get_analytics</code>.
            </p>
            <button type="button" onClick={onOpenDashboard} className="gk-btn-dark mt-5">
              Get your API key
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-xl border border-[#e7e4dc]">
              <div className="flex items-center justify-between border-b border-[#e7e4dc] bg-[#faf9f6] px-4 py-2">
                <span className="font-mono text-[11px] font-semibold text-[#5d5b55]">
                  mcp.json
                </span>
                <button
                  type="button"
                  onClick={copyConfig}
                  className="inline-flex items-center gap-1 rounded border border-[#d6d2c7] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#171614]"
                >
                  {copied ? <Check className="h-3 w-3 text-[#15803d]" /> : <Copy className="h-3 w-3" />}
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>
              <pre className="overflow-x-auto bg-[#171614] p-4 font-mono text-xs leading-relaxed text-[#f6f4ef]">
                {MCP_CONFIG}
              </pre>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
