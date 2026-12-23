import type { PlanId } from "@getformkit/shared";

export type PaidPlan = Exclude<PlanId, "free">;
export type BillingInterval = "monthly" | "yearly";

export interface BillingEnv {
  DODO_API_KEY?: string;
  DODO_WEBHOOK_KEY?: string;
  DODO_ENVIRONMENT?: string; // "live_mode" | "test_mode" (default)
  DODO_PRODUCT_PRO?: string;
  DODO_PRODUCT_AI?: string;
  DODO_PRODUCT_AGENCY?: string;
  DODO_PRODUCT_PRO_YEARLY?: string;
  DODO_PRODUCT_AI_YEARLY?: string;
  DODO_PRODUCT_AGENCY_YEARLY?: string;
}

/** The fields we use from Dodo's subscription object. */
export interface DodoSubscription {
  subscription_id: string;
  product_id: string;
  status: string; // pending | active | past_due | on_hold | paused | cancelled | failed | expired
  created_at: string;
  cancel_at_next_billing_date?: boolean;
  customer: { customer_id: string };
  metadata?: Record<string, string>;
}

const WEBHOOK_TOLERANCE_SECONDS = 300;
const PAID_PLANS: PaidPlan[] = ["pro", "ai", "agency"];

export function getProductId(plan: PaidPlan, interval: BillingInterval, env: BillingEnv): string | null {
  const products: Record<PaidPlan, Record<BillingInterval, string | undefined>> = {
    pro: { monthly: env.DODO_PRODUCT_PRO, yearly: env.DODO_PRODUCT_PRO_YEARLY },
    ai: { monthly: env.DODO_PRODUCT_AI, yearly: env.DODO_PRODUCT_AI_YEARLY },
    agency: { monthly: env.DODO_PRODUCT_AGENCY, yearly: env.DODO_PRODUCT_AGENCY_YEARLY },
  };
  return products[plan][interval] || null;
}

export function mapProductToPlan(productId: string, env: BillingEnv): PaidPlan | null {
  if (!productId) return null;
  return (
    PAID_PLANS.find(
      (plan) =>
        getProductId(plan, "monthly", env) === productId || getProductId(plan, "yearly", env) === productId
    ) ?? null
  );
}

/**
 * What a subscription status means for access.
 * - paid: full access (past_due is Dodo's grace period while it retries the card)
 * - blocked: no paid access, but the customer can still fix it, so keep the subscription linked
 * - ended: the subscription is over
 */
export function classifyStatus(status: string): "paid" | "blocked" | "ended" | "ignore" {
  if (status === "active" || status === "past_due") return "paid";
  if (status === "on_hold" || status === "paused") return "blocked";
  if (status === "cancelled" || status === "expired" || status === "failed") return "ended";
  return "ignore";
}

function decodeBase64(value: string): Uint8Array<ArrayBuffer> | null {
  try {
    return Uint8Array.from(atob(value), (ch) => ch.charCodeAt(0));
  } catch {
    return null;
  }
}

/** Verifies a Standard Webhooks signature: HMAC-SHA256 over `${id}.${timestamp}.${rawBody}`. */
export async function verifyDodoSignature(
  rawBody: string,
  headers: { id?: string; timestamp?: string; signature?: string },
  secret: string,
  nowMs = Date.now()
): Promise<boolean> {
  const { id, timestamp, signature } = headers;
  if (!id || !timestamp || !signature) return false;
  const age = Math.abs(nowMs / 1000 - Number(timestamp));
  if (!Number.isFinite(age) || age > WEBHOOK_TOLERANCE_SECONDS) return false;

  const keyBytes = decodeBase64(secret.trim().replace(/^whsec_/, ""));
  if (!keyBytes?.length) return false;
  const key = await crypto.subtle.importKey("raw", keyBytes, { name: "HMAC", hash: "SHA-256" }, false, [
    "verify",
  ]);
  const signed = new TextEncoder().encode(`${id}.${timestamp}.${rawBody}`);

  // The header can hold several space-separated signatures while a secret is being rotated
  for (const entry of signature.split(" ")) {
    const [version, encoded] = entry.split(",");
    const candidate = version === "v1" && encoded ? decodeBase64(encoded) : null;
    if (candidate && (await crypto.subtle.verify("HMAC", key, candidate, signed))) return true;
  }
  return false;
}

export class DodoError extends Error {
  constructor(
    public status: number,
    public body: string
  ) {
    super(`Dodo Payments returned ${status}`);
  }
}

async function dodoRequest<T>(env: BillingEnv, method: string, path: string, body?: unknown): Promise<T> {
  const host = env.DODO_ENVIRONMENT === "live_mode" ? "live" : "test";
  const res = await fetch(`https://${host}.dodopayments.com${path}`, {
    method,
    headers: { authorization: `Bearer ${env.DODO_API_KEY}`, "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  if (!res.ok) {
    console.error(
      JSON.stringify({ level: "error", event: "dodo.request_failed", method, status: res.status, body: text.slice(0, 300) })
    );
    throw new DodoError(res.status, text);
  }
  return (text ? JSON.parse(text) : {}) as T;
}

export function createCheckout(
  env: BillingEnv,
  params: { productId: string; email: string; name: string; workspaceId: string; returnUrl: string }
) {
  return dodoRequest<{ session_id: string; checkout_url: string | null }>(env, "POST", "/checkouts", {
    product_cart: [{ product_id: params.productId, quantity: 1 }],
    customer: { email: params.email, name: params.name },
    metadata: { workspaceId: params.workspaceId },
    return_url: params.returnUrl,
  });
}

export function getSubscription(env: BillingEnv, id: string) {
  return dodoRequest<DodoSubscription>(env, "GET", `/subscriptions/${encodeURIComponent(id)}`);
}

export function changeSubscriptionPlan(env: BillingEnv, id: string, productId: string) {
  return dodoRequest<unknown>(env, "POST", `/subscriptions/${encodeURIComponent(id)}/change-plan`, {
    product_id: productId,
    quantity: 1,
    proration_billing_mode: "prorated_immediately",
    // Keep the current plan when the card is declined
    on_payment_failure: "prevent_change",
  });
}

export function cancelAtPeriodEnd(env: BillingEnv, id: string) {
  return dodoRequest<unknown>(env, "PATCH", `/subscriptions/${encodeURIComponent(id)}`, {
    cancel_at_next_billing_date: true,
  });
}

export function createPortalSession(env: BillingEnv, customerId: string, returnUrl: string) {
  return dodoRequest<{ link: string }>(
    env,
    "POST",
    `/customers/${encodeURIComponent(customerId)}/customer-portal/session?return_url=${encodeURIComponent(returnUrl)}`
  );
}
