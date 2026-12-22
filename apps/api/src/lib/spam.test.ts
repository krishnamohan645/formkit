import { describe, expect, it } from "vitest";
import { parseSubmissionPayload } from "@getformkit/shared";
import { evaluateHeuristicSpam } from "./spam.js";

describe("parseSubmissionPayload (Web3Forms compatibility)", () => {
  it("extracts reserved fields and keeps custom fields in data", () => {
    const parsed = parseSubmissionPayload({
      access_key: "abc-123",
      subject: "Hello",
      from_name: "Portfolio",
      email: "lead@example.com",
      botcheck: "",
      message: "Need a website",
      budget: "$5,000",
    });

    expect(parsed.accessKey).toBe("abc-123");
    expect(parsed.subject).toBe("Hello");
    expect(parsed.fromName).toBe("Portfolio");
    expect(parsed.replyToEmail).toBe("lead@example.com");
    expect(parsed.honeypotTriggered).toBe(false);
    expect(parsed.data).toEqual({
      email: "lead@example.com",
      message: "Need a website",
      budget: "$5,000",
    });
  });

  it("detects honeypot trigger", () => {
    const parsed = parseSubmissionPayload({
      access_key: "abc-123",
      botcheck: "on",
    });
    expect(parsed.honeypotTriggered).toBe(true);
  });
});

describe("evaluateHeuristicSpam", () => {
  it("blocks honeypot submissions with score 100", () => {
    const result = evaluateHeuristicSpam({
      honeypotTriggered: true,
      formLoadedAtMs: null,
      subject: "Hi",
      data: { message: "Normal text" },
    });
    expect(result.isSpam).toBe(true);
    expect(result.spamScore).toBe(100);
  });

  it("flags fast submissions with SEO spam keywords and excessive links", () => {
    const now = 10_000;
    const result = evaluateHeuristicSpam({
      honeypotTriggered: false,
      formLoadedAtMs: now - 500,
      subject: "Best SEO services",
      data: {
        message:
          "Buy backlinks https://a.com https://b.com https://c.com rank #1 on google",
      },
      nowMs: now,
    });
    expect(result.isSpam).toBe(true);
    expect(result.spamScore).toBeGreaterThanOrEqual(70);
  });

  it("allows legitimate lead submissions", () => {
    const now = 60_000;
    const result = evaluateHeuristicSpam({
      honeypotTriggered: false,
      formLoadedAtMs: now - 15_000,
      subject: "Project inquiry",
      data: { message: "We need a Next.js landing page next month." },
      nowMs: now,
    });
    expect(result.isSpam).toBe(false);
    expect(result.spamScore).toBe(0);
  });
});
