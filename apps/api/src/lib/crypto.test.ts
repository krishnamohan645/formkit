import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "./crypto.js";

describe("PBKDF2 password hashing", () => {
  it("verifies a matching password and rejects a wrong one", async () => {
    const hash = await hashPassword("super-secret-123");
    expect(hash.startsWith("pbkdf2$")).toBe(true);
    expect(await verifyPassword("super-secret-123", hash)).toBe(true);
    expect(await verifyPassword("wrong-password", hash)).toBe(false);
  });
});
