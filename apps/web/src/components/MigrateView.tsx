import { useState } from "react";
import { AlertCircle, CheckCircle2, Copy, Check, Send } from "lucide-react";
import { loadApiConfig, sendTestSubmission } from "../api.js";

const DIFF_CODE = `- <form action="https://api.web3forms.com/submit" method="POST">
+ <form action="https://api.getformkit.com/submit" method="POST">
    <input type="hidden" name="access_key" value="YOUR_ACCESS_KEY" />
    <input type="hidden" name="subject" value="New Website Lead" />
    <input type="hidden" name="from_name" value="My Site" />
    <input type="hidden" name="redirect" value="https://yoursite.com/thanks" />
    <input type="checkbox" name="botcheck" style="display:none" />
    ...
  </form>`;

export function MigrateView() {
  const initialConfig = loadApiConfig();
  const [apiUrl, setApiUrl] = useState(initialConfig.apiUrl);
  const [accessKey, setAccessKey] = useState("demo-key-123");
  const [email, setEmail] = useState("lead@example.com");
  const [message, setMessage] = useState("Testing migration from Web3Forms to GetFormKit!");
  const [testing, setTesting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; status: number; body: string } | null>(null);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(DIFF_CODE);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const handleLiveTest = async (e: React.FormEvent) => {
    e.preventDefault();
    setTesting(true);
    setResult(null);
    try {
      const res = await sendTestSubmission(apiUrl, {
        access_key: accessKey.trim(),
        subject: "Live Migration Test",
        from_name: "GetFormKit Migration Tester",
        email: email.trim(),
        message: message.trim(),
      });
      setResult({ ok: res.ok, status: res.status, body: JSON.stringify(res.data, null, 2) });
    } catch (err) {
      setResult({
        ok: false,
        status: 0,
        body: err instanceof Error ? err.message : "Network error (is wrangler dev running?)",
      });
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="min-h-[calc(100dvh-160px)]">
      {/* Header Band */}
      <section className="gk-row bg-[#faf9f6] px-6 py-14 sm:px-10">
        <span className="inline-flex items-center gap-2 rounded-full border border-[#86efac] bg-[#bbf7d0]/70 px-3 py-1 font-mono text-[11px] font-semibold text-[#14532d]">
          60-second switch · Zero field rewrites
        </span>
        <h1 className="mt-4 max-w-3xl text-[clamp(32px,4.5vw,50px)] font-bold leading-[1.06] text-[#171614]">
          Migrate from Web3Forms in{" "}
          <span className="gk-serif gk-hl gk-hl-mint">one line.</span>
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#5d5b55] sm:text-base">
          GetFormKit accepts the exact same field names (
          <code className="rounded bg-[#f3f1ec] px-1.5 py-0.5 text-xs text-[#171614]">access_key</code>,{" "}
          <code className="rounded bg-[#f3f1ec] px-1.5 py-0.5 text-xs text-[#171614]">subject</code>,{" "}
          <code className="rounded bg-[#f3f1ec] px-1.5 py-0.5 text-xs text-[#171614]">from_name</code>,{" "}
          <code className="rounded bg-[#f3f1ec] px-1.5 py-0.5 text-xs text-[#171614]">redirect</code>,{" "}
          <code className="rounded bg-[#f3f1ec] px-1.5 py-0.5 text-xs text-[#171614]">botcheck</code>
          ). Swap the endpoint URL and keep every existing form.
        </p>
      </section>

      {/* 3-Step Hairline Strip */}
      <section className="gk-row grid divide-y divide-[#e7e4dc] bg-white md:grid-cols-3 md:divide-x md:divide-y-0">
        {[
          { num: "01", dot: "bg-[#fef08a]", title: "Swap the form action", desc: "Change api.web3forms.com/submit to api.getformkit.com/submit — nothing else breaks." },
          { num: "02", dot: "bg-[#bae6fd]", title: "Keep every HTML field", desc: "All reserved fields, honeypots, redirects, and Turnstile/hCaptcha/reCAPTCHA tokens work identically." },
          { num: "03", dot: "bg-[#bbf7d0]", title: "Upgrade automatically", desc: "Get 3× longer free history, Resend→Postmark failover, HMAC replay, and MCP out of the box." },
        ].map((step) => (
          <div key={step.num} className="p-7 sm:p-8">
            <div className="flex items-center gap-2">
              <span className={`h-2 w-2 rounded-full ${step.dot}`} />
              <span className="font-mono text-xs font-bold text-[#8c8980]">STEP {step.num}</span>
            </div>
            <h2 className="mt-3 text-base font-bold text-[#171614]">{step.title}</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#5d5b55]">{step.desc}</p>
          </div>
        ))}
      </section>

      {/* Clean 1-line diff */}
      <section className="gk-row bg-white px-6 py-10 sm:px-10">
        <div className="overflow-hidden rounded-xl border border-[#e7e4dc]">
          <div className="flex items-center justify-between border-b border-[#e7e4dc] bg-[#faf9f6] px-4 py-2.5">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#5d5b55]">
              1-line HTML diff
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#d6d2c7] bg-white px-2.5 py-1 text-xs font-semibold text-[#171614] hover:bg-[#f3f1ec]"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-[#15803d]" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "Copied" : "Copy diff"}
            </button>
          </div>
          <pre className="overflow-x-auto bg-[#171614] p-5 font-mono text-xs leading-relaxed text-[#f6f4ef]">
            {DIFF_CODE}
          </pre>
        </div>
      </section>

      {/* Live Test Form */}
      <section className="bg-[#faf9f6] px-6 py-12 sm:px-10">
        <div className="rounded-2xl border border-[#e7e4dc] bg-white p-6 sm:p-8">
          <h2 className="text-xl font-bold text-[#171614]">
            Live Migration <span className="gk-serif gk-hl gk-hl-butter">Tester</span>
          </h2>
          <p className="mt-1 text-sm text-[#5d5b55]">
            Send a real <code className="rounded bg-[#f3f1ec] px-1.5 py-0.5 text-xs text-[#171614]">POST /submit</code> from your browser to verify your local or deployed Worker.
          </p>

          <form onSubmit={handleLiveTest} className="mt-6 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#36342f]">API Base URL</label>
              <input
                value={apiUrl}
                onChange={(e) => setApiUrl(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#d6d2c7] bg-[#faf9f6] px-3.5 py-2 text-sm text-[#171614] outline-none focus:border-[#171614] focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#36342f]">access_key</label>
              <input
                required
                value={accessKey}
                onChange={(e) => setAccessKey(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#d6d2c7] bg-[#faf9f6] px-3.5 py-2 text-sm text-[#171614] outline-none focus:border-[#171614] focus:bg-white"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#36342f]">email</label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#d6d2c7] bg-[#faf9f6] px-3.5 py-2 text-sm text-[#171614] outline-none focus:border-[#171614] focus:bg-white"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#36342f]">message</label>
              <textarea
                required
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#d6d2c7] bg-[#faf9f6] px-3.5 py-2 text-sm text-[#171614] outline-none focus:border-[#171614] focus:bg-white"
              />
            </div>
            <div className="sm:col-span-2">
              <button type="submit" disabled={testing} className="gk-btn-dark disabled:opacity-60">
                <Send className="h-4 w-4" />
                {testing ? "Sending..." : "Send Test Submission"}
              </button>
            </div>
          </form>

          {result && (
            <div
              className={`mt-6 rounded-xl border p-4 text-sm ${
                result.ok
                  ? "border-[#86efac] bg-[#bbf7d0]/40 text-[#14532d]"
                  : "border-[#fda4af] bg-[#fecdd3]/40 text-[#881337]"
              }`}
            >
              <div className="flex items-center gap-2 font-semibold">
                {result.ok ? (
                  <CheckCircle2 className="h-4 w-4 text-[#15803d]" />
                ) : (
                  <AlertCircle className="h-4 w-4 text-[#be123c]" />
                )}
                {result.ok ? `Success (HTTP ${result.status})` : `Failed (HTTP ${result.status || "ERR"})`}
              </div>
              <pre className="mt-2 overflow-x-auto rounded-lg bg-[#171614] p-3 font-mono text-xs text-[#f6f4ef]">
                {result.body}
              </pre>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
