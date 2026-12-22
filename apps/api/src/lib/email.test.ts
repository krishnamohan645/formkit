import { describe, expect, it } from "vitest";
import { interpolateTemplate, renderAutoresponderEmail } from "./email.js";

describe("dynamic email template variables", () => {
  it("replaces {{field}} placeholders safely and drops missing keys", () => {
    const out = interpolateTemplate("New lead from {{name}} ({{company}}) {{missing}}", {
      name: "Rohan",
      company: "Venizor",
    });
    expect(out).toBe("New lead from Rohan (Venizor) ");
  });

  it("interpolates variables inside autoresponder subject and body", () => {
    const msg = renderAutoresponderEmail({
      formName: "Contact",
      customSubject: "Thanks {{name}}!",
      customBody: "We got your inquiry about {{topic}}.",
      fromName: "Rohan",
      data: { name: "Rohan", topic: "Agency Plan" },
    });
    expect(msg.subject).toBe("Thanks Rohan!");
    expect(msg.text).toContain("We got your inquiry about Agency Plan.");
  });
});
