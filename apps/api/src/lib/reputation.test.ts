import { describe, expect, it } from "vitest";
import {
  extractEmailDomain,
  hashClientIp,
  hashContactEmail,
  hashSubmissionContent,
  isDisposableEmail,
} from "./reputation.js";

describe("privacy-safe spam reputation hashing", () => {
  it("normalizes and hashes contact emails deterministically without storing raw PII", async () => {
    const h1 = await hashContactEmail("  Alice@Example.COM ");
    const h2 = await hashContactEmail("alice@example.com");
    expect(h1).toBeTruthy();
    expect(h1).toBe(h2);
    expect(h1).not.toContain("alice");
    expect(h1).toHaveLength(64);
  });

  it("hashes IPs and ignores unknown", async () => {
    const ipHash = await hashClientIp("203.0.113.10");
    expect(ipHash).toHaveLength(64);
    expect(await hashClientIp("unknown")).toBeNull();
  });

  it("detects identical content regardless of spacing or case", async () => {
    const c1 = await hashSubmissionContent("SEO Offer", { message: "Buy   backlinks NOW" });
    const c2 = await hashSubmissionContent("seo offer", { message: "buy backlinks now" });
    expect(c1).toBe(c2);
  });

  it("identifies disposable burner email domains", () => {
    expect(extractEmailDomain("bot@MAILINATOR.com")).toBe("mailinator.com");
    expect(isDisposableEmail("bot@mailinator.com")).toBe(true);
    expect(isDisposableEmail("lead@yopmail.com")).toBe(true);
    expect(isDisposableEmail("founder@venizor.com")).toBe(false);
  });
});
