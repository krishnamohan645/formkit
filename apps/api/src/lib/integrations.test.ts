import { describe, expect, it } from "vitest";
import { escapeCsvCell, submissionsToCsv } from "./integrations.js";

describe("CSV export helpers", () => {
  it("escapes quotes, commas, and newlines safely", () => {
    expect(escapeCsvCell('Hello, "world"\nline2')).toBe('"Hello, ""world""\nline2"');
  });

  it("serializes submission rows into RFC-4180 CSV", () => {
    const csv = submissionsToCsv([
      {
        id: "sub_1",
        formName: "Contact",
        status: "inbox",
        subject: "Hi",
        fromName: "Alex",
        replyToEmail: "alex@example.com",
        spamScore: 0,
        aiIntent: "lead",
        aiUrgency: 8,
        createdAt: "2026-12-19T00:00:00Z",
        data: { message: "Need help" },
      },
    ]);
    const lines = csv.split("\n");
    expect(lines).toHaveLength(2);
    expect(lines[0]).toContain("id,formName,status");
    expect(lines[1]).toContain('"sub_1","Contact","inbox"');
  });
});
