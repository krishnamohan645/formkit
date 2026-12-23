import { describe, expect, it } from "vitest";
import { hasRole, requiredRoleForWrite } from "./access.js";
import { decryptSecret, encryptSecret, isEncrypted } from "./secrets.js";

describe("team roles", () => {
  it("requires the right role for each write", () => {
    expect(requiredRoleForWrite("POST", "/v1/workspaces/switch")).toBe("viewer");
    expect(requiredRoleForWrite("PATCH", "/v1/submissions/abc")).toBe("editor");
    expect(requiredRoleForWrite("DELETE", "/v1/forms/abc")).toBe("admin");
    expect(requiredRoleForWrite("DELETE", "/v1/forms/abc/portal")).toBe("editor");
    expect(requiredRoleForWrite("POST", "/v1/team/invite")).toBe("admin");
    expect(requiredRoleForWrite("POST", "/v1/billing/checkout")).toBe("admin");
  });

  it("ranks roles", () => {
    expect(hasRole("viewer", "editor")).toBe(false);
    expect(hasRole("editor", "editor")).toBe(true);
    expect(hasRole("owner", "admin")).toBe(true);
  });
});

describe("secret encryption", () => {
  const env = { SECRETS_ENCRYPTION_KEY: "test-key" };

  it("round-trips a value without storing it in plain text", async () => {
    const sealed = await encryptSecret(env, "https://hooks.slack.com/é");
    expect(isEncrypted(sealed)).toBe(true);
    expect(sealed).not.toContain("slack");
    expect(await decryptSecret(env, sealed)).toBe("https://hooks.slack.com/é");
  });

  it("reads old plain text values and returns null for a wrong key", async () => {
    expect(await decryptSecret(env, "whsec_old")).toBe("whsec_old");
    const sealed = await encryptSecret(env, "value");
    expect(await decryptSecret({ SECRETS_ENCRYPTION_KEY: "other" }, sealed)).toBeNull();
  });
});
