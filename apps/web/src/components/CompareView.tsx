import { useState } from "react";
import { Check, X } from "lucide-react";

const COMPETITORS = {
  web3forms: {
    name: "Web3Forms",
    headline: "GetFormKit vs Web3Forms",
    summary:
      "Web3Forms charges extra add-ons for white-label (+$9/mo), seats (+$5/seat/mo), and storage (+$3/10GB/mo), and gates Turnstile and webhooks behind paid plans. GetFormKit keeps your exact field names while doubling your free quota and adding AI triage + visual builder.",
    rows: [
      ["Free monthly submissions", "500 / mo", "250 / mo"],
      ["Free history retention", "90 days", "30 days"],
      ["Cloudflare Turnstile (free)", true, false],
      ["reCAPTCHA v3 & hCaptcha", true, true],
      ["Visual no-code builder + hosted link", true, false],
      ["Cross-site SHA-256 spam firewall", true, false],
      ["Signed webhooks + 1-click replay", true, false],
      ["AI lead summary & reply drafts", true, false],
      ["White-label / remove branding", "Included (Agency)", "+$9/mo add-on"],
    ],
  },
  formspree: {
    name: "Formspree",
    headline: "GetFormKit vs Formspree",
    summary:
      "Formspree caps its free tier at just 50 submissions/month and gets pricey fast for growing teams. GetFormKit gives 10× more free submissions with global edge speed and AI reply drafts.",
    rows: [
      ["Free monthly submissions", "500 / mo", "50 / mo"],
      ["Visual builder + hosted link", true, false],
      ["1-click webhook replay", true, "Paid only"],
      ["AI spam & urgency scoring", true, false],
      ["Agency white-label portals", true, "Enterprise"],
    ],
  },
  getform: {
    name: "Getform (Forminit)",
    headline: "GetFormKit vs Getform",
    summary:
      "Getform is a strong developer endpoint. GetFormKit adds a no-code visual builder, AI lead triage & reply drafts, multi-provider email failover, and white-label client portals.",
    rows: [
      ["Visual no-code builder", true, false],
      ["AI lead summary & drafts", true, false],
      ["Resend → Postmark failover", true, false],
      ["Agency magic-link portals", true, false],
      ["Web3Forms 1-line swap", true, false],
    ],
  },
  formspark: {
    name: "Formspark",
    headline: "GetFormKit vs Formspark",
    summary:
      "Formspark offers a one-time 250 submission trial instead of a recurring free plan. GetFormKit gives 500 free submissions every month, Turnstile, webhooks, and AI triage.",
    rows: [
      ["Recurring free allowance", "500 / mo", "250 total trial"],
      ["AI intent & urgency scoring", true, false],
      ["1-click webhook replay", true, false],
      ["Visual builder + hosted link", true, false],
      ["White-label client portals", true, false],
    ],
  },
  basin: {
    name: "Basin",
    headline: "GetFormKit vs Basin",
    summary:
      "Basin has no permanent free tier and focuses primarily on backend form endpoints. GetFormKit ships both a visual builder for non-developers and senior-grade edge APIs.",
    rows: [
      ["Free monthly submissions", "500 / mo", "Trial only"],
      ["No-code hosted forms", true, false],
      ["AI spam shield & reply drafts", true, false],
      ["Idempotency & audit timeline", true, false],
      ["White-label client portals", true, "Paid"],
    ],
  },
  tally: {
    name: "Tally",
    headline: "GetFormKit vs Tally",
    summary:
      "Tally is great for visual forms, but it's not a headless API backend for custom HTML/React sites with HMAC webhooks, replay logs, or AI lead reply drafts.",
    rows: [
      ["Headless HTML/React form API", true, false],
      ["Web3Forms 1-line migration", true, false],
      ["HMAC webhook replay & logs", true, false],
      ["AI lead summary & reply drafts", true, false],
      ["Visual builder + hosted link", true, true],
    ],
  },
  typeform: {
    name: "Typeform",
    headline: "GetFormKit vs Typeform",
    summary:
      "Typeform limits free accounts to just 10 responses/month and starts around $29+/mo. GetFormKit gives 50× more free responses plus both visual and custom-coded forms.",
    rows: [
      ["Free monthly submissions", "500 / mo", "10 / mo"],
      ["Custom HTML/React API", true, false],
      ["Remove branding included", "Agency ($47/yr mo)", "High-tier plans"],
      ["Cross-site SHA-256 spam shield", true, false],
      ["Multi-provider email failover", true, false],
    ],
  },
  jotform: {
    name: "Jotform",
    headline: "GetFormKit vs Jotform",
    summary:
      "Jotform caps free accounts at 100 submissions/month and feels heavy for modern Jamstack/agency workflows. GetFormKit is fast, minimal, and built for modern teams.",
    rows: [
      ["Free monthly submissions", "500 / mo", "100 / mo"],
      ["Headless API + custom design", true, "Limited"],
      ["AI lead scoring & drafts", true, false],
      ["1-click webhook replay", true, false],
      ["White-label client portals", true, "Enterprise"],
    ],
  },
} as const;

export function CompareView() {
  const [selected, setSelected] = useState<keyof typeof COMPETITORS>("web3forms");
  const comp = COMPETITORS[selected];

  return (
    <div className="space-y-8 px-6 py-12 sm:px-10">
      <div>
        <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#5d5b55]">
          Honest Benchmarks · Top 8 Platforms
        </span>
        <h1 className="mt-2.5 text-[clamp(32px,4.4vw,48px)] font-bold tracking-[-0.035em] text-[#171614]">
          Compare <span className="gk-serif gk-hl gk-hl-butter">every alternative.</span>
        </h1>
        <p className="mt-2 text-sm text-[#5d5b55]">
          See how GetFormKit stacks up against the top form backends and builders on the internet.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {(Object.keys(COMPETITORS) as Array<keyof typeof COMPETITORS>).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setSelected(key)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              selected === key
                ? "bg-[#171614] text-white"
                : "border border-[#e7e4dc] bg-white text-[#5d5b55] hover:border-[#171614] hover:text-[#171614]"
            }`}
          >
            vs {COMPETITORS[key].name}
          </button>
        ))}
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#e7e4dc] bg-white">
        <div className="border-b border-[#e7e4dc] bg-[#faf9f6] p-6">
          <h2 className="text-2xl font-bold text-[#171614]">{comp.headline}</h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#5d5b55]">{comp.summary}</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#f3f1ec] text-xs font-semibold uppercase tracking-wider text-[#5d5b55]">
              <tr>
                <th className="px-6 py-3">Capability</th>
                <th className="px-6 py-3 text-[#171614]">GetFormKit</th>
                <th className="px-6 py-3">{comp.name}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e7e4dc]">
              {comp.rows.map(([label, gfk, other]) => (
                <tr key={String(label)} className="hover:bg-[#faf9f6]">
                  <td className="px-6 py-3.5 font-medium text-[#171614]">{label}</td>
                  <td className="px-6 py-3.5 font-semibold text-[#15803d]">
                    {gfk === true ? <Check className="h-4 w-4 text-[#15803d]" /> : gfk}
                  </td>
                  <td className="px-6 py-3.5 text-[#5d5b55]">
                    {other === false ? (
                      <X className="h-4 w-4 text-[#c4b9a8]" />
                    ) : other === true ? (
                      <Check className="h-4 w-4 text-[#8c8980]" />
                    ) : (
                      other
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
