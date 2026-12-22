import { describe, expect, it } from "vitest";
import { evaluateRoutingRules, findBlockedKeyword } from "./rules.js";

describe("Rules Engine & custom spam rules", () => {
  it("matches custom blocked keywords case-insensitively", () => {
    const match = findBlockedKeyword(["guest post", "crypto"], "Need Guest Post!", {
      message: "Hello",
    });
    expect(match).toBe("guest post");
    expect(findBlockedKeyword(["crypto"], "Hi", { message: "Normal inquiry" })).toBeNull();
  });

  it("evaluates contains, equals, starts_with, and exists routing rules", () => {
    const res = evaluateRoutingRules(
      [
        {
          id: "r1",
          field: "budget",
          operator: "equals",
          value: "$15k+",
          action: "tag_urgent",
          target: "",
        },
        {
          id: "r2",
          field: "subject",
          operator: "contains",
          value: "partnership",
          action: "route_email",
          target: "bizdev@venizor.com",
        },
        {
          id: "r3",
          field: "message",
          operator: "starts_with",
          value: "buy ",
          action: "mark_spam",
          target: "",
        },
      ],
      {
        subject: "Agency Partnership Inquiry",
        email: "ceo@acme.co",
        fromName: "Alex",
        data: { budget: "$15k+", message: "Let's work together" },
      }
    );

    expect(res.matchedRuleIds).toEqual(["r1", "r2"]);
    expect(res.forceUrgent).toBe(true);
    expect(res.extraEmails).toEqual(["bizdev@venizor.com"]);
    expect(res.forceSpam).toBe(false);
  });
});
