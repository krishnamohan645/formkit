export type LegalDoc = "terms" | "privacy" | "abuse";

const DOCS: Record<
  LegalDoc,
  { title: string; subtitle: string; updated: string; sections: Array<[string, string]> }
> = {
  terms: {
    title: "Terms of Service",
    subtitle: "Clear rules governing your use of GetFormKit, operated by Venizor.",
    updated: "December 22, 2026",
    sections: [
      [
        "1. Service Overview",
        "GetFormKit provides serverless form submission ingestion, spam filtering, email notifications, HMAC-signed webhook delivery, built-in Thank-You pages, optional AI lead triage, attribution analytics, remote MCP access, and agency client portals.",
      ],
      [
        "2. Accounts, Keys & Security",
        "You are responsible for maintaining the confidentiality of your login credentials, Bearer API keys (gfk_live_...), webhook signing secrets (whsec_...), and third-party tokens (such as Slack, Telegram, or Notion). Public form access_key values are designed to appear in frontend HTML and should be paired with domain allowlists and CAPTCHAs for high-traffic sites.",
      ],
      [
        "3. Plans, Quotas & Rate Limits",
        "Monthly submission limits, form counts, retention windows, recipient caps, and feature entitlements follow your active plan (Free, Pro, AI Lead, or Agency). Exceeded limits return HTTP 429 with a Retry-After header; we do not silently bill surprise overages.",
      ],
      [
        "4. Billing, Renewals & Cancellation",
        "Paid subscriptions are processed by Dodo Payments as our Merchant of Record, which manages global VAT/GST, invoicing, and payment compliance. Subscriptions renew automatically unless canceled before the renewal date. When canceled, access remains active through the end of the current billing period and then reverts to Free.",
      ],
      [
        "5. Data Ownership & Exports",
        "You retain full ownership of all form configurations and submitted lead data inside your workspace. You may export submissions as CSV or JSON anytime on any plan and delete forms or submissions permanently from your Dashboard.",
      ],
      [
        "6. Acceptable Use & Suspension",
        "We may suspend or terminate workspaces immediately if we detect phishing, credential harvesting, spam relaying, malware distribution, SSRF attacks, or attempts to circumvent rate limits or platform security controls.",
      ],
      [
        "7. Availability & Limitation of Liability",
        "GetFormKit runs on Cloudflare edge infrastructure with multi-provider email failover where configured, but no cloud service can guarantee 100% uninterrupted delivery. To the maximum extent permitted by law, GetFormKit and Venizor are not liable for indirect, incidental, or consequential damages.",
      ],
      [
        "8. Contact & Changes",
        "We may update these Terms as features evolve and will update the effective date above. Questions: support@getformkit.com or abuse@getformkit.com.",
      ],
    ],
  },
  privacy: {
    title: "Privacy Policy",
    subtitle: "We never sell or share customer contact details. Period.",
    updated: "December 22, 2026",
    sections: [
      [
        "1. Account Data We Collect",
        "When you create an account, we store your name, email address, workspace name, and a PBKDF2-SHA256 salted password hash (never plaintext passwords). If you sign in with Google or GitHub OAuth, we receive only your verified email address and display name.",
      ],
      [
        "2. Form Submission Data",
        "We process payloads sent to your forms—including custom fields, subject, sender name/email, origin/referrer, user agent, device class, country code (cf-ipcountry), UTM parameters, and optional file attachments stored privately in Cloudflare R2.",
      ],
      [
        "3. One-Way SHA-256 Spam Hashing (No PII Selling)",
        "We never sell, rent, or broker contact details to third parties. To protect all users against repeat spammers, our cross-site spam reputation table stores only one-way SHA-256 hashes (ip_hash, content_hash, domain_hash)—never raw email addresses or message contents across workspaces.",
      ],
      [
        "4. Optional Third-Party AI Processing",
        "When AI Lead Triage is explicitly enabled on a form (AI Lead or Agency plan) and GEMINI_API_KEY is configured, submission text is processed by Google Gemini API solely to score spam, classify intent/urgency, summarize the lead, and draft a reply. AI processing is off by default.",
      ],
      [
        "5. Infrastructure & Sub-Processors",
        "GetFormKit runs on Cloudflare (Workers, D1 database, R2 object storage, Turnstile). Transactional email alerts and autoresponders are sent via Resend (primary) and Postmark (optional failover). Subscriptions and invoicing are handled by Dodo Payments. User-configured integrations (Slack, Discord, Telegram, Notion, webhooks) send data only to endpoints you explicitly configure.",
      ],
      [
        "6. Browser Storage & Cookies",
        "The GetFormKit app uses strictly necessary localStorage keys to keep you signed in, remember your API URL, and record your cookie banner preference. We do not use third-party advertising trackers or cross-site ad cookies.",
      ],
      [
        "7. Data Retention & Deletion",
        "Submissions are automatically purged by scheduled cron after your plan's retention limit (90 days Free, 2 years Pro/AI Lead, 3 years Agency) or shorter per-form retentionDaysOverride. You may delete any form or submission immediately from the Dashboard.",
      ],
      [
        "8. Your Privacy Rights",
        "Depending on your region (including GDPR/UK GDPR/CCPA), you may request access, export, correction, or deletion of your account data by emailing privacy@getformkit.com or using the self-serve Export/Delete controls in the Dashboard.",
      ],
    ],
  },
  abuse: {
    title: "Anti-Abuse Policy",
    subtitle: "Protecting email deliverability, visitors, and platform integrity.",
    updated: "December 22, 2026",
    sections: [
      [
        "1. Prohibited Content & Activity",
        "You may not use GetFormKit to collect passwords, banking credentials, or credit card numbers (phishing); send unsolicited bulk email or spam; distribute malware or executable uploads; impersonate brands; or launch automated floods against any endpoint.",
      ],
      [
        "2. Built-In Technical Safeguards",
        "Every new form requires recipient email verification before outbound notifications are enabled. Outbound alerts enforce per-form hourly caps, blocked dangerous file extensions, SSRF URL filtering, CRLF email header sanitization, per-IP sliding-window rate limits, and optional domain allowlists + Turnstile/hCaptcha/reCAPTCHA.",
      ],
      [
        "3. Enforcement & Appeals",
        "Reported phishing or spam workspaces may be suspended without prior notice to protect domain reputation and innocent recipients. If you believe your workspace was suspended in error, email support@getformkit.com with your workspace email and site URL.",
      ],
      [
        "4. Responsible Disclosure & Abuse Reports",
        "To report unwanted emails, phishing forms, or security vulnerabilities, email abuse@getformkit.com with the form access_key, page URL, or full email headers. We review all abuse and security reports promptly.",
      ],
    ],
  },
};

export function LegalView({ doc }: { doc: LegalDoc }) {
  const content = DOCS[doc];
  return (
    <div className="mx-auto max-w-3xl px-6 py-12 sm:py-16">
      <div className="border-b border-[#e7e4dc] pb-6">
        <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#8c8980]">
          Legal &amp; Compliance
        </span>
        <h1 className="mt-2 text-3xl font-bold tracking-[-0.03em] text-[#171614] sm:text-4xl">
          {content.title}
        </h1>
        <p className="mt-2 text-sm text-[#5d5b55]">{content.subtitle}</p>
        <p className="mt-2 font-mono text-[11px] text-[#8c8980]">
          Last updated: {content.updated}
        </p>
      </div>
      <div className="mt-8 space-y-6">
        {content.sections.map(([heading, body]) => (
          <section key={heading} className="space-y-2">
            <h2 className="text-base font-bold text-[#171614]">{heading}</h2>
            <p className="text-sm leading-relaxed text-[#36342f]">{body}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
