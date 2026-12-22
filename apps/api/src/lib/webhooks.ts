import { eq } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import * as schema from "@getformkit/db/schema";
import { signHmacSha256 } from "./crypto.js";

const RETRY_DELAYS_MS = [
  60_000, // 1 min
  5 * 60_000, // 5 min
  30 * 60_000, // 30 min
  2 * 60 * 60_000, // 2 hr
  12 * 60 * 60_000, // 12 hr
];

export interface WebhookPayload {
  id: string;
  event: string;
  createdAt: string;
  formId: string;
  data: Record<string, unknown>;
}

export async function deliverWebhookAttempt(params: {
  db: DrizzleD1Database<typeof schema>;
  deliveryId: string;
  endpointUrl: string;
  signingSecret: string;
  payload: WebhookPayload;
  attemptCount: number;
}): Promise<{ ok: boolean; httpStatus: number | null }> {
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const body = JSON.stringify(params.payload);
  const signature = await signHmacSha256(params.signingSecret, `${timestamp}.${body}`);

  const nowMs = Date.now();
  const nextAttempt = params.attemptCount + 1;

  try {
    const res = await fetch(params.endpointUrl, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-getformkit-event": params.payload.event,
        "x-getformkit-delivery": params.deliveryId,
        "x-getformkit-timestamp": timestamp,
        "x-getformkit-signature": `v1=${signature}`,
      },
      body,
    });

    const responseText = (await res.text()).slice(0, 500);
    const ok = res.ok;
    const retryDelay = RETRY_DELAYS_MS[nextAttempt - 1];

    await params.db
      .update(schema.webhookDeliveries)
      .set({
        status: ok ? "success" : retryDelay ? "pending" : "failed",
        httpStatus: res.status,
        responseBody: responseText,
        attemptCount: nextAttempt,
        lastAttemptAt: nowMs,
        nextRetryAt: ok || !retryDelay ? null : nowMs + retryDelay,
      })
      .where(eq(schema.webhookDeliveries.id, params.deliveryId));

    return { ok, httpStatus: res.status };
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    const retryDelay = RETRY_DELAYS_MS[nextAttempt - 1];

    await params.db
      .update(schema.webhookDeliveries)
      .set({
        status: retryDelay ? "pending" : "failed",
        httpStatus: null,
        responseBody: errorMsg.slice(0, 500),
        attemptCount: nextAttempt,
        lastAttemptAt: nowMs,
        nextRetryAt: retryDelay ? nowMs + retryDelay : null,
      })
      .where(eq(schema.webhookDeliveries.id, params.deliveryId));

    return { ok: false, httpStatus: null };
  }
}
