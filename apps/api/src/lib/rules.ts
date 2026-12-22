import type { RoutingRule } from "@getformkit/shared";

export interface RuleEvaluationResult {
  matchedRuleIds: string[];
  extraEmails: string[];
  forceSpam: boolean;
  spamReason: string | null;
  forceUrgent: boolean;
  sendSlack: boolean;
  sendDiscord: boolean;
}

export function findBlockedKeyword(
  keywords: string[],
  subject: string | null,
  data: Record<string, unknown>
): string | null {
  if (!keywords.length) return null;
  const text = `${subject ?? ""} ${JSON.stringify(data)}`.toLowerCase();
  for (const raw of keywords) {
    const kw = raw.trim().toLowerCase();
    if (kw && text.includes(kw)) return raw;
  }
  return null;
}

export function evaluateRoutingRules(
  rules: RoutingRule[],
  context: {
    subject: string | null;
    email: string | null;
    fromName: string | null;
    data: Record<string, unknown>;
  }
): RuleEvaluationResult {
  const result: RuleEvaluationResult = {
    matchedRuleIds: [],
    extraEmails: [],
    forceSpam: false,
    spamReason: null,
    forceUrgent: false,
    sendSlack: false,
    sendDiscord: false,
  };

  if (!rules.length) return result;

  const lookup = (field: string): string => {
    const key = field.trim();
    if (key === "subject") return context.subject ?? "";
    if (key === "email") return context.email ?? "";
    if (key === "from_name") return context.fromName ?? "";
    const val = context.data[key];
    return val === undefined || val === null ? "" : String(val);
  };

  for (const rule of rules) {
    const actual = lookup(rule.field).trim();
    const actualLower = actual.toLowerCase();
    const expectedLower = (rule.value ?? "").trim().toLowerCase();

    let matched = false;
    switch (rule.operator) {
      case "exists":
        matched = actual.length > 0;
        break;
      case "equals":
        matched = actualLower === expectedLower;
        break;
      case "contains":
        matched = expectedLower.length > 0 && actualLower.includes(expectedLower);
        break;
      case "starts_with":
        matched = expectedLower.length > 0 && actualLower.startsWith(expectedLower);
        break;
    }

    if (!matched) continue;
    result.matchedRuleIds.push(rule.id);

    switch (rule.action) {
      case "route_email":
        if (rule.target && rule.target.includes("@")) {
          result.extraEmails.push(rule.target.trim());
        }
        break;
      case "mark_spam":
        result.forceSpam = true;
        result.spamReason = `Blocked by custom rule (${rule.field} ${rule.operator} "${rule.value}")`;
        break;
      case "tag_urgent":
        result.forceUrgent = true;
        break;
      case "send_slack":
        result.sendSlack = true;
        break;
      case "send_discord":
        result.sendDiscord = true;
        break;
    }
  }

  return result;
}
