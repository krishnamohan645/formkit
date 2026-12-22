import type { PlanId } from "@getformkit/shared";
import { signHmacSha256 } from "./crypto.js";

/**
 * Verifies a Paddle Billing webhook `Paddle-Signature` header.
 * Format: `ts=1671552777;h1=<hex_hmac_sha256>`
 */
export async function verifyPaddleSignature(
  rawBody: string,
  signatureHeader: string,
  secret: string
): Promise<boolean> {
  const parts = Object.fromEntries(
    signatureHeader.split(";").map((kv) => {
      const idx = kv.indexOf("=");
      if (idx === -1) return ["", ""];
      return [kv.slice(0, idx).trim(), kv.slice(idx + 1).trim()];
    })
  );

  const ts = parts["ts"];
  const h1 = parts["h1"];
  if (!ts || !h1) return false;

  const expected = await signHmacSha256(secret, `${ts}:${rawBody}`);
  if (expected.length !== h1.length) return false;

  let diff = 0;
  for (let i = 0; i < expected.length; i++) {
    diff |= expected.charCodeAt(i) ^ h1.charCodeAt(i);
  }
  return diff === 0;
}

export function mapPaddlePriceToPlan(
  priceId: string | undefined,
  env: {
    PADDLE_PRICE_PRO?: string;
    PADDLE_PRICE_AI?: string;
    PADDLE_PRICE_AGENCY?: string;
  }
): PlanId | null {
  if (!priceId) return null;
  if (env.PADDLE_PRICE_AGENCY && priceId === env.PADDLE_PRICE_AGENCY) return "agency";
  if (env.PADDLE_PRICE_AI && priceId === env.PADDLE_PRICE_AI) return "ai";
  if (env.PADDLE_PRICE_PRO && priceId === env.PADDLE_PRICE_PRO) return "pro";
  return null;
}
