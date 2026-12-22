import { useEffect, useState } from "react";
import { Inbox, Sparkles } from "lucide-react";
import { loadApiConfig } from "../api.js";

interface PortalSubmission {
  id: string;
  subject: string;
  fromName: string;
  replyToEmail: string;
  aiIntent: string | null;
  aiUrgency: number | null;
  aiSummary: string | null;
  data: Record<string, unknown>;
  createdAt: string;
}

export function ClientPortalView({ token }: { token: string }) {
  const { apiUrl } = loadApiConfig();
  const [formName, setFormName] = useState("Client Inbox");
  const [submissions, setSubmissions] = useState<PortalSubmission[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void (async () => {
      try {
        const res = await fetch(`${apiUrl.replace(/\/$/, "")}/portal/${encodeURIComponent(token)}`);
        if (!res.ok) throw new Error("This client portal link is invalid or has been revoked.");
        const json = (await res.json()) as {
          formName: string;
          submissions: PortalSubmission[];
        };
        setFormName(json.formName);
        setSubmissions(json.submissions);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not load portal.");
      } finally {
        setLoading(false);
      }
    })();
  }, [apiUrl, token]);

  return (
    <div className="min-h-screen bg-slate-50 px-6 py-10 text-slate-900">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex items-center justify-between border-b border-slate-200 pb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-950 text-white">
              <Inbox className="h-4 w-4" />
            </span>
            <div>
              <h1 className="text-xl font-bold text-slate-950">{formName}</h1>
              <p className="text-xs text-slate-500">Read-only client submission portal</p>
            </div>
          </div>
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
            {submissions.length} submissions
          </span>
        </div>

        {loading && (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            Loading submissions...
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
            {error}
          </div>
        )}

        {!loading && !error && submissions.length === 0 && (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
            No leads received yet.
          </div>
        )}

        <div className="space-y-4">
          {submissions.map((sub) => (
            <div key={sub.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-slate-950">{sub.subject}</h2>
                  <p className="text-xs text-slate-500">
                    {sub.fromName} {sub.replyToEmail ? `<${sub.replyToEmail}>` : ""} ·{" "}
                    {new Date(sub.createdAt).toLocaleString()}
                  </p>
                </div>
                {sub.aiIntent && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-medium text-indigo-700">
                    <Sparkles className="h-3 w-3" />
                    {sub.aiIntent}
                    {sub.aiUrgency ? ` · ${sub.aiUrgency}/10` : ""}
                  </span>
                )}
              </div>
              {sub.aiSummary && (
                <p className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700">
                  {sub.aiSummary}
                </p>
              )}
              <dl className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-100 text-xs">
                {Object.entries(sub.data).map(([k, v]) => (
                  <div key={k} className="grid grid-cols-3 gap-2 px-3 py-2">
                    <dt className="font-medium capitalize text-slate-500">{k}</dt>
                    <dd className="col-span-2 whitespace-pre-wrap text-slate-900">
                      {String(v ?? "")}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
