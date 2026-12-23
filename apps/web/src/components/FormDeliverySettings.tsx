import { useState } from "react";
import type { RoutingRule } from "@getformkit/shared";
import type { BillingStatus, FormItem } from "../types.js";

const INPUT = "w-full rounded-lg border border-[#d6d2c7] bg-white px-3 py-1.5 text-xs";
const CARD = "space-y-3 rounded-xl border border-[#e7e4dc] bg-[#faf9f6] p-3.5 text-xs text-[#36342f]";

const ACTIONS: Array<{ value: RoutingRule["action"]; label: string }> = [
  { value: "route_email", label: "also email" },
  { value: "send_slack", label: "alert Slack" },
  { value: "send_discord", label: "alert Discord" },
  { value: "tag_urgent", label: "mark urgent" },
  { value: "mark_spam", label: "mark as spam" },
];

interface ListInputProps {
  label: string;
  hint?: string;
  placeholder: string;
  value: string[];
  disabled?: boolean;
  normalize?: (item: string) => string;
  onChange: (items: string[]) => void;
}

/** Comma or line separated list. Keeps the raw text so typing a separator is not swallowed. */
function ListInput({ label, hint, placeholder, value, disabled, normalize, onChange }: ListInputProps) {
  const [text, setText] = useState(value.join(", "));
  return (
    <label className="block">
      <span className="font-semibold">{label}</span>
      <input
        value={text}
        disabled={disabled}
        placeholder={placeholder}
        onChange={(e) => {
          setText(e.target.value);
          const items = e.target.value
            .split(/[,\n]/)
            .map((item) => (normalize ? normalize(item.trim()) : item.trim()))
            .filter(Boolean);
          onChange(Array.from(new Set(items)));
        }}
        className={`${INPUT} mt-1 disabled:opacity-60`}
      />
      {hint && <span className="mt-1 block text-[11px] text-[#8c8980]">{hint}</span>}
    </label>
  );
}

interface FormDeliverySettingsProps {
  form: FormItem;
  limits: BillingStatus["limits"] | undefined;
  onChange: (patch: Partial<FormItem>) => void;
}

export function FormDeliverySettings({ form, limits, onChange }: FormDeliverySettingsProps) {
  const rules = form.routingRules ?? [];
  const maxRecipients = limits?.maxRecipients ?? 1;
  const canAddRecipients = maxRecipients > 1;

  const updateRule = (id: string, patch: Partial<RoutingRule>) =>
    onChange({ routingRules: rules.map((r) => (r.id === id ? { ...r, ...patch } : r)) });

  return (
    <>
      <div className={CARD}>
        <p className="font-semibold text-[#171614]">Recipients</p>
        <ListInput
          label="Extra recipients"
          placeholder="sales@acme.com, support@acme.com"
          value={form.extraRecipients ?? []}
          disabled={!canAddRecipients && !form.extraRecipients?.length}
          onChange={(extraRecipients) => onChange({ extraRecipients })}
          hint={
            canAddRecipients
              ? `Up to ${maxRecipients} addresses in total, including the notification email.`
              : "Extra recipients and CC need the Pro plan or higher."
          }
        />
        <ListInput
          label="CC"
          placeholder="manager@acme.com"
          value={form.ccEmails ?? []}
          disabled={!canAddRecipients && !form.ccEmails?.length}
          onChange={(ccEmails) => onChange({ ccEmails })}
        />
      </div>

      <div className={CARD}>
        <p className="font-semibold text-[#171614]">Filters &amp; Retention</p>
        <ListInput
          label="Allowed domains"
          placeholder="acme.com"
          value={form.allowedDomains}
          normalize={(d) => d.toLowerCase().replace(/^https?:\/\//, "").replace(/[/:].*$/, "")}
          onChange={(allowedDomains) => onChange({ allowedDomains })}
          hint="Only these sites and their subdomains can submit. Leave empty to allow any site."
        />
        <ListInput
          label="Blocked keywords"
          placeholder="casino, crypto giveaway"
          value={form.blockedKeywords ?? []}
          onChange={(blockedKeywords) => onChange({ blockedKeywords })}
          hint="Submissions containing any of these go to Spam."
        />
        <label className="block">
          <span className="font-semibold">Custom honeypot field name</span>
          <input
            value={form.customHoneypotField ?? ""}
            maxLength={64}
            placeholder="e.g. company_fax"
            onChange={(e) => onChange({ customHoneypotField: e.target.value })}
            className={`${INPUT} mt-1`}
          />
        </label>
        <label className="block">
          <span className="font-semibold">Delete submissions after (days)</span>
          <input
            type="number"
            min={1}
            max={limits?.retentionDays ?? 3650}
            value={form.retentionDaysOverride ?? ""}
            placeholder={`Plan default: ${limits?.retentionDays ?? 90}`}
            onChange={(e) =>
              onChange({ retentionDaysOverride: e.target.value ? Number(e.target.value) : null })
            }
            className={`${INPUT} mt-1`}
          />
          <span className="mt-1 block text-[11px] text-[#8c8980]">
            Older submissions and their files are permanently deleted soon after you save.
          </span>
        </label>
      </div>

      <div className={CARD}>
        <div className="flex items-center justify-between">
          <p className="font-semibold text-[#171614]">If / Then Rules</p>
          <button
            type="button"
            disabled={rules.length >= 25}
            onClick={() =>
              onChange({
                routingRules: [
                  ...rules,
                  {
                    id: crypto.randomUUID(),
                    field: "",
                    operator: "contains",
                    value: "",
                    action: "route_email",
                    target: "",
                  },
                ],
              })
            }
            className="font-semibold text-[#171614] underline underline-offset-2"
          >
            Add rule
          </button>
        </div>
        <p className="text-[11px] text-[#8c8980]">
          Adding a Slack or Discord rule limits that channel to matching submissions.
          {!canAddRecipients && " Emailing another address needs the Pro plan or higher."}
        </p>
        {rules.map((rule) => (
          <div key={rule.id} className="space-y-1.5 rounded-lg border border-[#e7e4dc] bg-white p-2.5">
            <div className="grid grid-cols-2 gap-1.5">
              <input
                required
                maxLength={64}
                aria-label="Field name"
                placeholder="Field, e.g. budget"
                value={rule.field}
                onChange={(e) => updateRule(rule.id, { field: e.target.value })}
                className={INPUT}
              />
              <select
                aria-label="Condition"
                value={rule.operator}
                onChange={(e) =>
                  updateRule(rule.id, { operator: e.target.value as RoutingRule["operator"] })
                }
                className={INPUT}
              >
                <option value="contains">contains</option>
                <option value="equals">equals</option>
                <option value="starts_with">starts with</option>
                <option value="exists">is filled in</option>
              </select>
            </div>
            {rule.operator !== "exists" && (
              <input
                required
                maxLength={200}
                aria-label="Value"
                placeholder="Value, e.g. enterprise"
                value={rule.value}
                onChange={(e) => updateRule(rule.id, { value: e.target.value })}
                className={INPUT}
              />
            )}
            <div className="flex items-center gap-1.5">
              <select
                aria-label="Action"
                value={rule.action}
                onChange={(e) =>
                  updateRule(rule.id, { action: e.target.value as RoutingRule["action"] })
                }
                className={INPUT}
              >
                {ACTIONS.map((a) => (
                  <option key={a.value} value={a.value}>
                    {a.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => onChange({ routingRules: rules.filter((r) => r.id !== rule.id) })}
                className="shrink-0 font-semibold text-[#881337] hover:underline"
              >
                Remove
              </button>
            </div>
            {rule.action === "route_email" && (
              <input
                required
                type="email"
                aria-label="Email address"
                placeholder="sales@acme.com"
                value={rule.target}
                onChange={(e) => updateRule(rule.id, { target: e.target.value })}
                className={INPUT}
              />
            )}
          </div>
        ))}
      </div>
    </>
  );
}
