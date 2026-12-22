import { useState } from "react";

// Google Apps Script web app URL (see scripts/waitlist-google-sheet.gs).
const WAITLIST_URL = (import.meta.env.VITE_WAITLIST_URL as string | undefined)?.trim() || "";

export function WaitlistForm() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "error">("idle");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("sending");
    try {
      if (!WAITLIST_URL) throw new Error("VITE_WAITLIST_URL is not set");
      const res = await fetch(WAITLIST_URL, {
        method: "POST",
        // text/plain avoids a CORS preflight, which Apps Script cannot answer.
        headers: { "content-type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ email: email.trim(), source: "coming-soon" }),
      });
      const data = (await res.json()) as { ok?: boolean };
      if (!res.ok || !data.ok) throw new Error(`Waitlist request failed (${res.status})`);
      setStatus("done");
    } catch (err) {
      console.error(err);
      setStatus("error");
    }
  };

  if (status === "done") {
    return (
      <p role="status" className="rounded-lg border border-[#e7e4dc] bg-[#faf9f6] px-3.5 py-3 text-sm font-medium text-[#171614]">
        Thanks! We&apos;ll email you when signups open.
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3.5">
      <div>
        <label htmlFor="waitlist-email" className="block text-xs font-semibold text-[#36342f]">
          Email address
        </label>
        <input
          id="waitlist-email"
          required
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@company.com"
          className="mt-1 w-full rounded-lg border border-[#d6d2c7] bg-[#faf9f6] px-3.5 py-2.5 text-sm text-[#171614] outline-none transition focus:border-[#171614] focus:bg-white"
        />
      </div>
      {status === "error" && (
        <p role="alert" className="rounded-lg border border-[#fda4af] bg-[#fecdd3]/40 px-3 py-2 text-xs font-medium text-[#881337]">
          Something went wrong and your email wasn&apos;t saved. Please try again.
        </p>
      )}
      <button type="submit" disabled={status === "sending"} className="gk-btn-dark w-full disabled:opacity-60">
        {status === "sending" ? "Saving..." : "Notify me"}
      </button>
    </form>
  );
}
