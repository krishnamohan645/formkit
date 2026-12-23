import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Send, AlertCircle } from "lucide-react";
import type { FormField } from "@getformkit/shared";
import { loadApiConfig, sendTestSubmission } from "../api.js";

const TURNSTILE_SITE_KEY =
  (import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined)?.trim() || "";

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          callback?: (token: string) => void;
          "expired-callback"?: () => void;
          "error-callback"?: () => void;
        }
      ) => string;
      reset: (widgetId?: string) => void;
      remove: (widgetId: string) => void;
    };
  }
}

const DEFAULT_FIELDS: FormField[] = [
  { id: "f_name", type: "text", label: "Full Name", name: "name", placeholder: "Jane Doe", required: true, options: [] },
  { id: "f_email", type: "email", label: "Email Address", name: "email", placeholder: "jane@company.com", required: true, options: [] },
  { id: "f_msg", type: "textarea", label: "Message", name: "message", placeholder: "How can we help you?", required: true, options: [] },
];

export function HostedFormView({ accessKey }: { accessKey: string }) {
  const { apiUrl } = loadApiConfig();
  const [name, setName] = useState("Contact Form");
  const [fields, setFields] = useState<FormField[]>(DEFAULT_FIELDS);
  const [redirectUrl, setRedirectUrl] = useState<string | null>(null);
  const [turnstileEnabled, setTurnstileEnabled] = useState(false);
  const [showBranding, setShowBranding] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [values, setValues] = useState<Record<string, string | boolean>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const turnstileContainerRef = useRef<HTMLDivElement | null>(null);
  const turnstileWidgetIdRef = useRef<string | null>(null);

  const shouldRenderTurnstile = turnstileEnabled && Boolean(TURNSTILE_SITE_KEY);

  useEffect(() => {
    void (async () => {
      try {
        const res = await fetch(`${apiUrl.replace(/\/$/, "")}/public/form/${encodeURIComponent(accessKey)}`);
        if (!res.ok) throw new Error("This form does not exist or is currently unavailable.");
        const data = (await res.json()) as {
          name: string;
          redirectUrl: string | null;
          turnstileEnabled?: boolean;
          hideBranding?: boolean;
          fields: FormField[];
        };
        setName(data.name);
        setRedirectUrl(data.redirectUrl);
        setTurnstileEnabled(Boolean(data.turnstileEnabled));
        setShowBranding(!data.hideBranding);
        if (Array.isArray(data.fields) && data.fields.length > 0) {
          setFields(data.fields);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not load form.");
      } finally {
        setLoading(false);
      }
    })();
  }, [apiUrl, accessKey]);

  useEffect(() => {
    if (!shouldRenderTurnstile || submitted || loading) return;

    let cancelled = false;

    const renderWidget = () => {
      if (cancelled || !turnstileContainerRef.current || !window.turnstile) return;
      if (turnstileWidgetIdRef.current) {
        window.turnstile.remove(turnstileWidgetIdRef.current);
        turnstileWidgetIdRef.current = null;
      }
      turnstileWidgetIdRef.current = window.turnstile.render(turnstileContainerRef.current, {
        sitekey: TURNSTILE_SITE_KEY,
        callback: (token: string) => setTurnstileToken(token),
        "expired-callback": () => setTurnstileToken(null),
        "error-callback": () => setTurnstileToken(null),
      });
    };

    if (window.turnstile) {
      renderWidget();
    } else {
      const existingScript = document.querySelector<HTMLScriptElement>(
        'script[src^="https://challenges.cloudflare.com/turnstile/v0/api.js"]'
      );
      if (existingScript) {
        existingScript.addEventListener("load", renderWidget, { once: true });
      } else {
        const script = document.createElement("script");
        script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async = true;
        script.defer = true;
        script.addEventListener("load", renderWidget, { once: true });
        document.head.appendChild(script);
      }
    }

    return () => {
      cancelled = true;
      if (turnstileWidgetIdRef.current && window.turnstile) {
        window.turnstile.remove(turnstileWidgetIdRef.current);
        turnstileWidgetIdRef.current = null;
      }
    };
  }, [shouldRenderTurnstile, submitted, loading]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (shouldRenderTurnstile && !turnstileToken) {
      setError("Please complete the spam verification check before submitting.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const res = await sendTestSubmission(apiUrl, {
        access_key: accessKey,
        subject: `New submission: ${name}`,
        from_name: String(values["name"] || "Website Visitor"),
        ...(turnstileToken ? { "cf-turnstile-response": turnstileToken } : {}),
        ...values,
      });
      if (!res.ok) {
        const message =
          res.data && typeof res.data === "object" && "message" in res.data
            ? String((res.data as { message?: unknown }).message || "")
            : "";
        throw new Error(message || "Could not submit form. Please try again.");
      }
      if (redirectUrl) {
        window.location.href = redirectUrl;
        return;
      }
      setTurnstileToken(null);
      setSubmitted(true);
    } catch (err) {
      if (shouldRenderTurnstile && window.turnstile && turnstileWidgetIdRef.current) {
        window.turnstile.reset(turnstileWidgetIdRef.current);
        setTurnstileToken(null);
      }
      setError(err instanceof Error ? err.message : "Submission failed.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 text-sm text-slate-500">
        Loading form...
      </div>
    );
  }

  return (
    <div className="vz-hero-glow flex min-h-screen items-center justify-center px-4 py-12 text-[#052447]">
      <div className="vz-card w-full max-w-lg p-7 sm:p-9">
        {submitted ? (
          <div className="py-8 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
            <h1 className="mt-4 text-2xl font-bold text-slate-950">Thank you!</h1>
            <p className="mt-2 text-sm text-slate-600">
              Your response has been received. We&apos;ll get back to you soon.
            </p>
            <button
              type="button"
              onClick={() => {
                setValues({});
                setSubmitted(false);
              }}
              className="mt-6 rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Send another response
            </button>
          </div>
        ) : (
          <>
            <h1 className="text-2xl font-bold tracking-tight text-slate-950">{name}</h1>
            {showBranding && (
              <p className="mt-1 text-xs text-slate-500">
                <a
                  href={`${apiUrl.replace(/\/$/, "")}/go/powered-by?from=hosted-form`}
                  target="_blank"
                  rel="noopener"
                  className="underline-offset-2 hover:underline"
                >
                  Powered by GetFormKit
                </a>
              </p>
            )}

            {error && (
              <div className="mt-4 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {/* Invisible honeypot */}
              <input type="checkbox" name="botcheck" style={{ display: "none" }} tabIndex={-1} />

              {fields.map((field) => (
                <div key={field.id}>
                  {field.type === "checkbox" ? (
                    <label className="flex items-center gap-2 text-sm text-slate-700">
                      <input
                        type="checkbox"
                        required={field.required}
                        checked={Boolean(values[field.name])}
                        onChange={(e) => setValues((v) => ({ ...v, [field.name]: e.target.checked }))}
                        className="rounded border-slate-300"
                      />
                      {field.label}
                    </label>
                  ) : (
                    <>
                      <label className="block text-xs font-medium text-slate-700">
                        {field.label}
                        {field.required && <span className="ml-0.5 text-rose-500">*</span>}
                      </label>
                      {field.type === "textarea" ? (
                        <textarea
                          rows={4}
                          required={field.required}
                          placeholder={field.placeholder}
                          value={String(values[field.name] ?? "")}
                          onChange={(e) => setValues((v) => ({ ...v, [field.name]: e.target.value }))}
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                        />
                      ) : field.type === "select" ? (
                        <select
                          required={field.required}
                          value={String(values[field.name] ?? "")}
                          onChange={(e) => setValues((v) => ({ ...v, [field.name]: e.target.value }))}
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
                        >
                          <option value="">{field.placeholder || "Select an option"}</option>
                          {(field.options || []).map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type={field.type}
                          required={field.required}
                          placeholder={field.placeholder}
                          value={String(values[field.name] ?? "")}
                          onChange={(e) => setValues((v) => ({ ...v, [field.name]: e.target.value }))}
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                        />
                      )}
                    </>
                  )}
                </div>
              ))}

              {shouldRenderTurnstile && (
                <div ref={turnstileContainerRef} className="pt-1" />
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
                {submitting ? "Sending..." : "Submit"}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
