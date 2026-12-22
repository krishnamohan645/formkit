import { useState } from "react";
import { ArrowRight, Check, ChevronDown } from "lucide-react";

const PLANS = [
  {
    name: "Free",
    monthly: 0,
    yearly: 0,
    desc: "For side projects, portfolios, and testing.",
    feat: false,
    items: [
      "500 submissions / month",
      "10 forms · 90-day history",
      "Built-in Thank-You page & CSV/JSON export",
      "Honeypot + Turnstile / hCaptcha / reCAPTCHA",
      "Inbox Star, notes & 14-day analytics",
      "1 webhook + built-in Remote MCP server",
    ],
  },
  {
    name: "Pro",
    monthly: 15,
    yearly: 12,
    desc: "For growing websites, creators, and freelancers.",
    feat: false,
    items: [
      "15,000 submissions / month",
      "100 forms · 2-year history",
      "File uploads (R2 storage, 10 MB/file)",
      "Autoresponder confirmation emails",
      "5 recipients + CC emails per form",
      "10 HMAC webhooks with auto-retry & replay",
    ],
  },
  {
    name: "AI Lead",
    monthly: 29,
    yearly: 23,
    desc: "For startups and teams closing inbound leads fast.",
    feat: true,
    items: [
      "25,000 submissions / month",
      "250 forms · 2-year history",
      "AI Lead Triage, intent & urgency (1–10)",
      "One-click AI reply drafts in inbox",
      "Slack, Discord & Telegram instant alerts",
      "25 webhooks + routing rules engine",
    ],
  },
  {
    name: "Agency",
    monthly: 59,
    yearly: 47,
    desc: "For agencies managing multiple client websites.",
    feat: false,
    items: [
      "50,000 submissions / month",
      "1,000 forms · 3-year history",
      "White-label magic-link Client Portals",
      "Remove 'Powered by GetFormKit' branding",
      "Up to 20 recipients / form + team roles",
      "100 webhooks + priority email support",
    ],
  },
];

const MATRIX_ROWS = [
  ["Monthly submissions", "500", "15,000", "25,000", "50,000"],
  ["Max forms", "10", "100", "250", "1,000"],
  ["Submission history", "90 days", "2 years", "2 years", "3 years"],
  ["Email recipients / form", "1", "5", "10", "20"],
  ["Webhook endpoints", "1", "10", "25", "100"],
  ["No-code builder & hosted links", "✓", "✓", "✓", "✓"],
  ["Built-in Thank-You page", "✓", "✓", "✓", "✓"],
  ["Turnstile / hCaptcha / reCAPTCHA", "✓", "✓", "✓", "✓"],
  ["Cross-site SHA-256 spam shield", "✓", "✓", "✓", "✓"],
  ["Inbox Star, Notes & 14d Analytics", "✓", "✓", "✓", "✓"],
  ["CSV & JSON exports", "✓", "✓", "✓", "✓"],
  ["Built-in Remote MCP Server (POST /mcp)", "✓", "✓", "✓", "✓"],
  ["R2 File uploads", "—", "✓", "✓", "✓"],
  ["Autoresponder emails", "—", "✓", "✓", "✓"],
  ["AI Lead Triage & Reply Drafts", "—", "—", "✓", "✓"],
  ["White-label Client Portals", "—", "—", "—", "✓"],
];

const PRICING_FAQS = [
  {
    q: "Are there hidden fees for team seats or white-label portals?",
    a: "No. Unlike tools that charge $9/mo extra for branding removal or $5/seat/mo for teammates, GetFormKit bundles white-label portals and generous limits right inside the Agency plan.",
  },
  {
    q: "What happens if I hit my monthly submission limit?",
    a: "New submissions return HTTP 429 until the next billing month or until you upgrade. We never silently lose leads or bill surprise overage charges.",
  },
  {
    q: "Do I get the MCP server and exports on the Free plan?",
    a: "Yes. Every plan—including Free—includes CSV/JSON exports, 14-day attribution analytics, spam filtering, and our native POST /mcp endpoint for Claude, Cursor, and ChatGPT.",
  },
  {
    q: "Can I migrate from Web3Forms or Formspree before upgrading?",
    a: "Yes. Start on the Free plan, swap one URL using our Migrate page, verify everything works live, and upgrade only when your volume grows.",
  },
];

interface PricingViewProps {
  onOpenDashboard: () => void;
  onOpenCompare: () => void;
}

export function PricingView({ onOpenDashboard, onOpenCompare }: PricingViewProps) {
  const [yearly, setYearly] = useState(true);
  const [seats, setSeats] = useState(3);
  const [gb, setGb] = useState(10);
  const [whitelabel, setWhitelabel] = useState(true);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const competitorBill =
    19 + Math.max(0, seats - 3) * 5 + Math.ceil(gb / 10) * 3 + (whitelabel ? 9 : 0);
  const gfkBill = yearly ? (seats > 5 || whitelabel ? 47 : 23) : seats > 5 || whitelabel ? 59 : 29;
  const savings = Math.max(0, competitorBill - gfkBill);

  return (
    <div className="min-h-[calc(100dvh-160px)]">
      {/* Header */}
      <section className="gk-row bg-[#faf9f6] px-6 py-14 text-center sm:px-10">
        <span className="inline-flex items-center rounded-full border border-[#e7e4dc] bg-white px-3 py-1 font-mono text-[11px] font-semibold text-[#5d5b55]">
          Simple, Transparent Pricing
        </span>
        <h1 className="mx-auto mt-4 max-w-2xl text-[clamp(32px,4.5vw,50px)] font-bold leading-[1.06] text-[#171614]">
          Start free. Scale without{" "}
          <span className="gk-serif gk-hl gk-hl-mint">surprise add-ons.</span>
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-sm text-[#5d5b55] sm:text-base">
          No hidden branding fees. No extra charges for CSV exports, analytics, or AI agent MCP access.
        </p>

        <div className="mt-7 inline-flex items-center gap-1 rounded-full border border-[#e7e4dc] bg-white p-1">
          <button
            type="button"
            onClick={() => setYearly(false)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              !yearly ? "bg-[#171614] text-white" : "text-[#5d5b55] hover:text-[#171614]"
            }`}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setYearly(true)}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              yearly ? "bg-[#171614] text-white" : "text-[#5d5b55] hover:text-[#171614]"
            }`}
          >
            Yearly
            <span className="rounded-full bg-[#bbf7d0] px-1.5 py-0.5 text-[10px] font-bold text-[#14532d]">
              -20%
            </span>
          </button>
        </div>
      </section>

      {/* Plan Cards */}
      <section className="gk-row grid border-t-0 sm:grid-cols-2 lg:grid-cols-4">
        {PLANS.map((p) => {
          const price = yearly ? p.yearly : p.monthly;
          return (
            <div
              key={p.name}
              className={`flex flex-col border-b border-[#e7e4dc] p-7 lg:border-b-0 lg:border-r lg:last:border-r-0 ${
                p.feat ? "bg-[#171614] text-white" : "bg-white text-[#171614]"
              }`}
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold">{p.name}</h2>
                {p.feat && (
                  <span className="rounded-full bg-[#fef08a] px-2.5 py-0.5 text-[10px] font-bold text-[#171614]">
                    Most Popular
                  </span>
                )}
              </div>
              <p className={`mt-1 text-xs ${p.feat ? "text-[#c9c6be]" : "text-[#5d5b55]"}`}>
                {p.desc}
              </p>
              <div className="mt-4 flex items-baseline gap-1">
                <span className="text-4xl font-bold tracking-tight">${price}</span>
                <span className={`text-xs ${p.feat ? "text-[#c9c6be]" : "text-[#5d5b55]"}`}>
                  /mo{yearly && price > 0 ? " billed yearly" : ""}
                </span>
              </div>
              <ul className="my-6 flex-1 space-y-2.5 text-xs">
                {p.items.map((it) => (
                  <li key={it} className="flex items-start gap-2">
                    <Check
                      className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                        p.feat ? "text-[#fef08a]" : "text-[#15803d]"
                      }`}
                    />
                    <span className={p.feat ? "text-[#e5e2db]" : "text-[#36342f]"}>{it}</span>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={onOpenDashboard}
                className={
                  p.feat
                    ? "inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-[#fef08a] px-4 text-xs font-bold text-[#171614] transition hover:bg-white"
                    : "gk-btn-line !h-10 w-full !text-xs"
                }
              >
                Start with {p.name}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </section>

      {/* Savings Calculator */}
      <section className="gk-row grid md:grid-cols-12">
        <div className="space-y-5 bg-white p-8 sm:p-10 md:col-span-7 md:border-r md:border-[#e7e4dc]">
          <div>
            <h2 className="text-xl font-bold text-[#171614]">Estimate your annual savings</h2>
            <p className="mt-1 text-xs text-[#5d5b55]">
              Compare against typical form backends that charge extra for seats, storage, and white-labeling.
            </p>
          </div>
          <div>
            <div className="flex justify-between text-xs font-semibold">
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
            <div className="flex justify-between text-xs font-semibold">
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
          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[#36342f]">
            <input
              type="checkbox"
              checked={whitelabel}
              onChange={(e) => setWhitelabel(e.target.checked)}
              className="h-4 w-4 accent-[#171614]"
            />
            Remove branding / White-label client portals
          </label>
        </div>
        <div className="flex flex-col justify-center gap-4 bg-[#fefce8] p-8 sm:p-10 md:col-span-5">
          <div className="flex items-baseline justify-between border-b border-[#171614]/15 pb-3">
            <span className="text-xs text-[#5d5b55]">Typical add-on bill</span>
            <strong className="font-mono text-2xl text-[#be123c]">${competitorBill}/mo</strong>
          </div>
          <div className="flex items-baseline justify-between border-b border-[#171614]/15 pb-3">
            <span className="text-xs font-semibold text-[#171614]">GetFormKit all-in</span>
            <strong className="font-mono text-2xl text-[#15803d]">${gfkBill}/mo</strong>
          </div>
          <p className="text-xs text-[#5d5b55]">
            {savings > 0
              ? `Save ~$${savings}/mo ($${savings * 12}/year) with predictable flat pricing.`
              : "Predictable flat pricing on every tier."}
          </p>
        </div>
      </section>

      {/* Full Feature Matrix */}
      <section className="gk-row bg-[#faf9f6] px-6 py-12 sm:px-10">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[#171614]">Full feature comparison</h2>
            <p className="text-xs text-[#5d5b55]">Every limit and capability side by side.</p>
          </div>
          <button type="button" onClick={onOpenCompare} className="gk-btn-line !h-9 !text-xs">
            Compare vs 8 competitors →
          </button>
        </div>
        <div className="overflow-x-auto rounded-xl border border-[#e7e4dc] bg-white">
          <table className="w-full min-w-[640px] text-left text-xs">
            <thead className="border-b border-[#e7e4dc] bg-[#faf9f6] text-[11px] uppercase tracking-wider text-[#5d5b55]">
              <tr>
                <th className="px-4 py-3 font-semibold">Feature</th>
                <th className="px-4 py-3 font-semibold">Free</th>
                <th className="px-4 py-3 font-semibold">Pro</th>
                <th className="px-4 py-3 font-semibold text-[#171614]">AI Lead</th>
                <th className="px-4 py-3 font-semibold">Agency</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e7e4dc] text-[#36342f]">
              {MATRIX_ROWS.map(([label, free, pro, ai, agency]) => (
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
      </section>

      {/* FAQ */}
      <section className="bg-white">
        <div className="px-6 py-10 sm:px-10">
          <h2 className="text-2xl font-bold text-[#171614]">Pricing FAQ</h2>
        </div>
        {PRICING_FAQS.map((item, idx) => (
          <div key={item.q} className="border-t border-[#e7e4dc]">
            <button
              type="button"
              onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
              className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left text-sm font-semibold text-[#171614] sm:px-10"
            >
              <span>{item.q}</span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-[#5d5b55] transition-transform ${
                  openFaq === idx ? "rotate-180" : ""
                }`}
              />
            </button>
            {openFaq === idx && (
              <p className="max-w-3xl px-6 pb-5 text-xs leading-relaxed text-[#5d5b55] sm:px-10">
                {item.a}
              </p>
            )}
          </div>
        ))}
      </section>
    </div>
  );
}
