import { describe, expect, it } from "vitest";
import { classifyStatus, getProductId, mapProductToPlan, verifyDodoSignature } from "./billing.js";

const keyBytes = new TextEncoder().encode("a-test-signing-key-of-some-length");
const secret = `whsec_${btoa(String.fromCharCode(...keyBytes))}`;

async function sign(content: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", keyBytes, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(content));
  return btoa(String.fromCharCode(...new Uint8Array(mac)));
}

describe("Dodo Payments billing helpers", () => {
  it("accepts a valid signature and rejects tampering, replays, and junk", async () => {
    const body = '{"type":"subscription.active"}';
    const timestamp = "1700000000";
    const now = 1700000000_000;
    const good = `v1,${await sign(`msg_1.${timestamp}.${body}`)}`;
    const headers = { id: "msg_1", timestamp, signature: good };

    expect(await verifyDodoSignature(body, headers, secret, now)).toBe(true);
    expect(await verifyDodoSignature(body, { ...headers, signature: `v1,AAAA ${good}` }, secret, now)).toBe(true);
    expect(await verifyDodoSignature(`${body} `, headers, secret, now)).toBe(false);
    expect(await verifyDodoSignature(body, { ...headers, id: "msg_2" }, secret, now)).toBe(false);
    expect(await verifyDodoSignature(body, headers, secret, now + 301_000)).toBe(false);
    expect(await verifyDodoSignature(body, { ...headers, signature: "v1,%%%" }, secret, now)).toBe(false);
    expect(await verifyDodoSignature(body, { id: "msg_1", timestamp }, secret, now)).toBe(false);
  });

  it("maps products to plans in both directions", () => {
    const env = { DODO_PRODUCT_PRO: "pdt_pro", DODO_PRODUCT_PRO_YEARLY: "pdt_pro_y", DODO_PRODUCT_AI: "pdt_ai" };
    expect(mapProductToPlan("pdt_pro", env)).toBe("pro");
    expect(mapProductToPlan("pdt_pro_y", env)).toBe("pro");
    expect(mapProductToPlan("pdt_ai", env)).toBe("ai");
    expect(mapProductToPlan("pdt_unknown", env)).toBeNull();
    expect(mapProductToPlan("", env)).toBeNull();
    expect(getProductId("pro", "yearly", env)).toBe("pdt_pro_y");
    expect(getProductId("agency", "monthly", env)).toBeNull();
  });

  it("classifies subscription statuses", () => {
    expect(classifyStatus("active")).toBe("paid");
    expect(classifyStatus("past_due")).toBe("paid");
    expect(classifyStatus("on_hold")).toBe("blocked");
    expect(classifyStatus("cancelled")).toBe("ended");
    expect(classifyStatus("pending")).toBe("ignore");
  });
});
