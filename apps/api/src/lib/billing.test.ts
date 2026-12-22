import { describe, expect, it } from "vitest";
import { signHmacSha256 } from "./crypto.js";
import { mapPaddlePriceToPlan, verifyPaddleSignature } from "./billing.js";

describe("Paddle billing helpers", () => {
  it("verifies a valid Paddle-Signature header and rejects tampering", async () => {
    const secret = "pdl_ntfset_test_secret";
    const body = '{"event_type":"subscription.activated"}';
    const ts = "1700000000";
    const h1 = await signHmacSha256(secret, `${ts}:${body}`);
    const header = `ts=${ts};h1=${h1}`;

    expect(await verifyPaddleSignature(body, header, secret)).toBe(true);
    expect(await verifyPaddleSignature(`${body} `, header, secret)).toBe(false);
    expect(await verifyPaddleSignature(body, `ts=${ts};h1=bad`, secret)).toBe(false);
  });

  it("maps configured Paddle price IDs to plan IDs", () => {
    const env = {
      PADDLE_PRICE_PRO: "pri_pro",
      PADDLE_PRICE_AI: "pri_ai",
      PADDLE_PRICE_AGENCY: "pri_agency",
    };
    expect(mapPaddlePriceToPlan("pri_pro", env)).toBe("pro");
    expect(mapPaddlePriceToPlan("pri_ai", env)).toBe("ai");
    expect(mapPaddlePriceToPlan("pri_agency", env)).toBe("agency");
    expect(mapPaddlePriceToPlan("pri_unknown", env)).toBeNull();
  });
});
