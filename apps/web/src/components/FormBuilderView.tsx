import { useState } from "react";
import { ArrowDown, ArrowUp, Plus, Save, Trash2, Copy, Check, ExternalLink } from "lucide-react";
import type { FormField } from "@getformkit/shared";
import type { FormItem } from "../types.js";
import { CodeBlock } from "./CodeBlock.js";

const TEMPLATES: Record<string, { label: string; fields: FormField[] }> = {
  contact: {
    label: "Contact Us",
    fields: [
      { id: "t_name", type: "text", label: "Full Name", name: "name", placeholder: "Your name", required: true, options: [] },
      { id: "t_email", type: "email", label: "Email Address", name: "email", placeholder: "you@company.com", required: true, options: [] },
      { id: "t_msg", type: "textarea", label: "Message", name: "message", placeholder: "How can we help?", required: true, options: [] },
    ],
  },
  quote: {
    label: "Quote / Lead Request",
    fields: [
      { id: "q_name", type: "text", label: "Your Name", name: "name", placeholder: "Alex Smith", required: true, options: [] },
      { id: "q_email", type: "email", label: "Work Email", name: "email", placeholder: "alex@company.com", required: true, options: [] },
      { id: "q_phone", type: "tel", label: "Phone / WhatsApp", name: "phone", placeholder: "+91 98765 43210", required: false, options: [] },
      { id: "q_budget", type: "select", label: "Estimated Budget", name: "budget", placeholder: "Choose range", required: true, options: ["Under $1,000", "$1,000 - $5,000", "$5,000 - $15,000", "$15,000+"] },
      { id: "q_details", type: "textarea", label: "Project Details", name: "message", placeholder: "Tell us what you need...", required: true, options: [] },
    ],
  },
  waitlist: {
    label: "Waitlist / Newsletter",
    fields: [
      { id: "w_email", type: "email", label: "Email Address", name: "email", placeholder: "you@domain.com", required: true, options: [] },
      { id: "w_updates", type: "checkbox", label: "Send me launch updates and early-access offers", name: "updates_opt_in", placeholder: "", required: false, options: [] },
    ],
  },
  support: {
    label: "Support Ticket",
    fields: [
      { id: "s_email", type: "email", label: "Account Email", name: "email", placeholder: "you@company.com", required: true, options: [] },
      { id: "s_topic", type: "select", label: "Issue Type", name: "topic", placeholder: "Select issue", required: true, options: ["Billing", "Bug Report", "Feature Request", "Other"] },
      { id: "s_desc", type: "textarea", label: "Describe the issue", name: "message", placeholder: "What happened?", required: true, options: [] },
    ],
  },
};

interface FormBuilderViewProps {
  forms: FormItem[];
  apiUrl: string;
  onSaveFields: (formId: string, fields: FormField[]) => Promise<void>;
}

export function FormBuilderView({ forms, apiUrl, onSaveFields }: FormBuilderViewProps) {
  const [selectedFormId, setSelectedFormId] = useState(forms[0]?.id || "");
  const activeForm = forms.find((f) => f.id === selectedFormId) || forms[0] || null;
  const [fields, setFields] = useState<FormField[]>(
    activeForm?.fields && activeForm.fields.length > 0
      ? activeForm.fields
      : TEMPLATES.contact!.fields
  );
  const [saving, setSaving] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  if (!activeForm) {
    return (
      <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
        Create a form first, then customize it visually here with zero coding.
      </div>
    );
  }

  const hostedUrl = `${window.location.origin}/?form=${activeForm.accessKey}`;
  const iframeSnippet = `<iframe src="${hostedUrl}" width="100%" height="520" frameborder="0" style="border:0;border-radius:12px;"></iframe>`;
  const htmlFields = fields
    .map((f) => {
      if (f.type === "textarea") {
        return `  <textarea name="${f.name}" placeholder="${f.placeholder}"${f.required ? " required" : ""}></textarea>`;
      }
      if (f.type === "checkbox") {
        return `  <label><input type="checkbox" name="${f.name}"${f.required ? " required" : ""} /> ${f.label}</label>`;
      }
      if (f.type === "select") {
        const opts = (f.options || []).map((o) => `    <option value="${o}">${o}</option>`).join("\n");
        return `  <select name="${f.name}"${f.required ? " required" : ""}>\n${opts}\n  </select>`;
      }
      return `  <input type="${f.type}" name="${f.name}" placeholder="${f.placeholder}"${f.required ? " required" : ""} />`;
    })
    .join("\n");
  const devHtml = `<form action="${apiUrl.replace(/\/$/, "")}/submit" method="POST">\n  <input type="hidden" name="access_key" value="${activeForm.accessKey}" />\n  <input type="checkbox" name="botcheck" style="display:none" />\n${htmlFields}\n  <button type="submit">Submit</button>\n</form>`;

  const copy = async (text: string, id: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(id);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  const addField = (type: FormField["type"]) => {
    const id = `f_${Date.now().toString(36)}`;
    setFields((prev) => [
      ...prev,
      {
        id,
        type,
        label: type === "textarea" ? "Message" : type === "email" ? "Email" : type === "tel" ? "Phone" : type === "select" ? "Choose Option" : type === "checkbox" ? "I agree to terms" : "New Field",
        name: `${type}_${prev.length + 1}`,
        placeholder: type === "checkbox" ? "" : "Enter value...",
        required: false,
        options: type === "select" ? ["Option 1", "Option 2"] : [],
      },
    ]);
  };

  const move = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= fields.length) return;
    setFields((prev) => {
      const next = [...prev];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item!);
      return next;
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSaveFields(activeForm.id, fields);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Compact Single-Row Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e7e4dc] bg-[#faf9f6] p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={activeForm.id}
            onChange={(e) => {
              const next = forms.find((f) => f.id === e.target.value);
              setSelectedFormId(e.target.value);
              setFields(
                next?.fields && next.fields.length > 0 ? next.fields : TEMPLATES.contact!.fields
              );
            }}
            className="rounded-lg border border-[#d6d2c7] bg-white px-3 py-1.5 text-xs font-semibold text-[#171614] outline-none focus:border-[#171614]"
          >
            {forms.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>

          <div className="flex flex-wrap gap-1">
            {Object.entries(TEMPLATES).map(([key, tpl]) => (
              <button
                key={key}
                type="button"
                onClick={() =>
                  setFields(
                    tpl.fields.map((f) => ({
                      ...f,
                      id: `${key}_${Math.random().toString(36).slice(2, 7)}`,
                    }))
                  )
                }
                className="rounded-md border border-[#e7e4dc] bg-white px-2.5 py-1 text-[11px] font-medium text-[#5d5b55] transition hover:border-[#171614] hover:text-[#171614]"
              >
                {tpl.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <a
            href={hostedUrl}
            target="_blank"
            rel="noreferrer"
            className="gk-btn-line !h-8 !px-3 !text-xs whitespace-nowrap"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Live Link
          </a>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="gk-btn-dark !h-8 !px-3.5 !text-xs whitespace-nowrap disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? "Saving..." : "Save Form"}
          </button>
        </div>
      </div>

      {/* Editor + Live Preview */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-6">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#8c8980]">
              Add:
            </span>
            {(["text", "email", "tel", "textarea", "select", "checkbox"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => addField(t)}
                className="inline-flex items-center gap-1 rounded-md border border-[#e7e4dc] bg-[#faf9f6] px-2.5 py-1 text-[11px] font-semibold text-[#171614] transition hover:border-[#171614] hover:bg-white"
              >
                <Plus className="h-3 w-3" />
                {t}
              </button>
            ))}
          </div>

          {fields.map((field, idx) => (
            <div key={field.id} className="space-y-2 rounded-xl border border-[#e7e4dc] bg-white p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded bg-[#f3f1ec] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#5d5b55]">
                  {field.type}
                </span>
                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => move(idx, -1)} className="rounded p-1 text-[#5d5b55] hover:bg-[#f3f1ec]">
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button type="button" onClick={() => move(idx, 1)} className="rounded p-1 text-[#5d5b55] hover:bg-[#f3f1ec]">
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setFields((prev) => prev.filter((f) => f.id !== field.id))}
                    className="rounded p-1 text-[#be123c] hover:bg-[#fecdd3]/40"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  value={field.label}
                  onChange={(e) =>
                    setFields((prev) => prev.map((f) => (f.id === field.id ? { ...f, label: e.target.value } : f)))
                  }
                  placeholder="Label"
                  className="rounded-lg border border-[#e7e4dc] bg-[#faf9f6] px-2.5 py-1.5 text-xs outline-none focus:border-[#171614] focus:bg-white"
                />
                <input
                  value={field.name}
                  onChange={(e) =>
                    setFields((prev) =>
                      prev.map((f) =>
                        f.id === field.id
                          ? { ...f, name: e.target.value.replace(/[^a-zA-Z0-9_]/g, "_") }
                          : f
                      )
                    )
                  }
                  placeholder="field_name"
                  className="rounded-lg border border-[#e7e4dc] bg-[#faf9f6] px-2.5 py-1.5 font-mono text-xs outline-none focus:border-[#171614] focus:bg-white"
                />
              </div>
              {field.type !== "checkbox" && (
                <input
                  value={field.placeholder}
                  onChange={(e) =>
                    setFields((prev) => prev.map((f) => (f.id === field.id ? { ...f, placeholder: e.target.value } : f)))
                  }
                  placeholder="Placeholder text"
                  className="w-full rounded-lg border border-[#e7e4dc] bg-[#faf9f6] px-2.5 py-1.5 text-xs outline-none focus:border-[#171614] focus:bg-white"
                />
              )}
              {field.type === "select" && (
                <input
                  value={(field.options || []).join(", ")}
                  onChange={(e) =>
                    setFields((prev) =>
                      prev.map((f) =>
                        f.id === field.id
                          ? { ...f, options: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) }
                          : f
                      )
                    )
                  }
                  placeholder="Options separated by commas"
                  className="w-full rounded-lg border border-[#e7e4dc] bg-[#faf9f6] px-2.5 py-1.5 text-xs outline-none focus:border-[#171614] focus:bg-white"
                />
              )}
              <label className="inline-flex items-center gap-1.5 text-xs text-[#5d5b55]">
                <input
                  type="checkbox"
                  checked={Boolean(field.required)}
                  onChange={(e) =>
                    setFields((prev) => prev.map((f) => (f.id === field.id ? { ...f, required: e.target.checked } : f)))
                  }
                  className="accent-[#171614]"
                />
                Required field
              </label>
            </div>
          ))}
        </div>

        {/* Live Preview */}
        <div className="lg:col-span-6">
          <div className="sticky top-20 rounded-xl border border-[#e7e4dc] bg-[#faf9f6] p-6">
            <div className="mb-4 flex items-center justify-between border-b border-[#e7e4dc] pb-3">
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#8c8980]">
                Live Preview
              </span>
              <span className="text-xs font-medium text-[#5d5b55]">{activeForm.name}</span>
            </div>
            <div className="space-y-4">
              {fields.map((f) => (
                <div key={f.id}>
                  {f.type === "checkbox" ? (
                    <label className="flex items-center gap-2 text-sm text-[#36342f]">
                      <input type="checkbox" disabled className="accent-[#171614]" /> {f.label}
                    </label>
                  ) : (
                    <>
                      <label className="block text-xs font-semibold text-[#36342f]">
                        {f.label} {f.required && <span className="text-[#be123c]">*</span>}
                      </label>
                      {f.type === "textarea" ? (
                        <textarea disabled rows={3} placeholder={f.placeholder} className="mt-1 w-full rounded-lg border border-[#e7e4dc] bg-white px-3 py-2 text-sm" />
                      ) : f.type === "select" ? (
                        <select disabled className="mt-1 w-full rounded-lg border border-[#e7e4dc] bg-white px-3 py-2 text-sm">
                          <option>{f.placeholder || "Select..."}</option>
                          {(f.options || []).map((o) => <option key={o}>{o}</option>)}
                        </select>
                      ) : (
                        <input disabled type={f.type} placeholder={f.placeholder} className="mt-1 w-full rounded-lg border border-[#e7e4dc] bg-white px-3 py-2 text-sm" />
                      )}
                    </>
                  )}
                </div>
              ))}
              <button disabled className="w-full rounded-lg bg-[#171614] px-4 py-2.5 text-sm font-semibold text-white">
                Submit
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 3 Simple Ways to Share */}
      <div className="space-y-4 rounded-xl border border-[#e7e4dc] bg-white p-5">
        <h3 className="text-sm font-bold text-[#171614]">Publish &amp; Share</h3>
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#e7e4dc] bg-[#faf9f6] px-4 py-3 text-xs">
          <div className="min-w-0">
            <p className="font-semibold text-[#171614]">1. Share Direct Link (no website required)</p>
            <code className="block truncate text-[#5d5b55]">{hostedUrl}</code>
          </div>
          <button
            type="button"
            onClick={() => void copy(hostedUrl, "hosted")}
            className="gk-btn-line !h-8 !px-3 !text-xs shrink-0"
          >
            {copiedKey === "hosted" ? <Check className="h-3.5 w-3.5 text-[#15803d]" /> : <Copy className="h-3.5 w-3.5" />}
            {copiedKey === "hosted" ? "Copied" : "Copy Link"}
          </button>
        </div>
        <CodeBlock label="2. Embed on Wix / Squarespace / WordPress / Webflow (1-line iframe)" code={iframeSnippet} />
        <CodeBlock label="3. For Developers (clean HTML form)" code={devHtml} />
      </div>
    </div>
  );
}
