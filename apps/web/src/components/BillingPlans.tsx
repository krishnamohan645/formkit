import { useState } from "react";
import { changePlanRemote, openBillingPortalRemote, startCheckoutRemote } from "../api.js";
import type { BillingStatus } from "../types.js";

const PLANS = [
  { id: "free", name: "Free", monthly: 0, yearly: 0, quota: "500/mo · 90d history" },
  { id: "pro", name: "Pro", monthly: 15, yearly: 12, quota: "15K/mo · Uploads & Autoresponder" },
  { id: "ai", name: "AI Lead", monthly: 29, yearly: 23, quota: "25K/mo · AI Triage & Drafts" },
  { id: "agency", name: "Agency", monthly: 59, yearly: 47, quota: "50K/mo · White-Label Portals" },
] as const;

interface BillingPlansProps {
  apiUrl: string;
  token: string;
  isLive: boolean;
  billing: BillingStatus | null;
  onToast: (message: string) => void;
  onChanged: () => void;
}

export function BillingPlans({ apiUrl, token, isLive, billing, onToast, onChanged }: BillingPlansProps) {
  const [yearly, setYearly] = useState(false);
  const [busy, setBusy] = useState(false);
  const subscribed = Boolean(billing?.hasSubscription);

  const run = async (action: () => Promise<void>) => {
    if (!isLive || !token.trim()) {
      onToast("Sign in to manage billing");
      return;
    }
    setBusy(true);
    try {
      await action();
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Billing request failed");
    } finally {
      setBusy(false);
    }
  };

  const openPortal = () =>
    run(async () => {
      window.location.assign(await openBillingPortalRemote(apiUrl, token));
    });

  const choosePlan = (plan: (typeof PLANS)[number]) => {
    if (plan.id === "free" || billing?.paymentIssue) return openPortal();
    const planId = plan.id;
    const interval = yearly ? "yearly" : "monthly";
    return run(async () => {
      if (!subscribed) {
        window.location.assign(await startCheckoutRemote(apiUrl, token, planId, interval));
        return;
      }
      const price = yearly ? `$${plan.yearly}/mo, billed yearly` : `$${plan.monthly}/mo`;
      const confirmed = window.confirm(
        `Switch to ${plan.name} (${price})?\n\nThe change is immediate. Your saved payment method is charged now, minus credit for unused time on your current plan.`
      );
      if (!confirmed) return;
      await changePlanRemote(apiUrl, token, planId, interval);
      onToast("Plan change requested. It appears here once the payment goes through.");
      setTimeout(onChanged, 5000);
    });
  };

  return (
    <>
      {billing?.paymentIssue && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#fda4af] bg-[#fecdd3]/40 p-4 text-sm text-[#881337]"
        >
          <span>Your subscription is on hold or paused, so this workspace is on Free limits.</span>
          <button type="button" disabled={busy} onClick={() => void openPortal()} className="font-semibold underline">
            Fix billing
          </button>
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-xs font-semibold text-[#171614]">
          <input
            type="checkbox"
            checked={yearly}
            onChange={(e) => setYearly(e.target.checked)}
            className="accent-[#171614]"
          />
          Pay yearly and save 20%
        </label>
        {subscribed && (
          <button
            type="button"
            disabled={busy}
            onClick={() => void openPortal()}
            className="text-xs font-semibold text-[#171614] underline underline-offset-2"
          >
            Invoices, payment method &amp; cancellation
          </button>
        )}
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {PLANS.map((p) => {
          const isCurrent = (billing?.plan ?? "ai") === p.id;
          // The same plan can still be moved to yearly billing
          const canGoYearly = isCurrent && yearly && subscribed && p.id !== "free";
          const disabled = busy || (isCurrent && !canGoYearly) || (p.id === "free" && !subscribed);
          return (
            <div
              key={p.id}
              className={`rounded-xl border p-5 ${
                isCurrent ? "border-indigo-600 bg-indigo-50/40" : "border-slate-200 bg-white"
              }`}
            >
              <p className="text-sm font-semibold text-slate-950">{p.name}</p>
              <p className="mt-1 text-2xl font-bold text-slate-950">
                ${yearly ? p.yearly : p.monthly}
                <span className="text-xs font-normal text-slate-500">
                  /mo{yearly && p.yearly > 0 ? " billed yearly" : ""}
                </span>
              </p>
              <p className="mt-2 text-xs text-slate-600">{p.quota}</p>
              <button
                type="button"
                disabled={disabled}
                onClick={() => void choosePlan(p)}
                className={`mt-4 w-full rounded-lg px-3 py-2 text-xs font-semibold transition ${
                  disabled ? "bg-indigo-100 text-indigo-700" : "bg-slate-950 text-white hover:bg-slate-800"
                }`}
              >
                {canGoYearly
                  ? "Switch to yearly"
                  : isCurrent
                    ? "Current Plan"
                    : p.id === "free"
                      ? "Cancel subscription"
                      : `Switch to ${p.name}`}
              </button>
            </div>
          );
        })}
      </div>
    </>
  );
}
