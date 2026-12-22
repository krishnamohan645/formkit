import { describe, expect, it } from "vitest";
import {
  checkRateLimit,
  isAllowedUploadFilename,
  isSafeExternalUrl,
  isSafeRedirectUrl,
  resetRateLimitBucketsForTest,
  sanitizeHeaderValue,
} from "./security.js";

describe("security helpers", () => {
  it("enforces sliding-window rate limits per key", () => {
    resetRateLimitBucketsForTest();
    expect(checkRateLimit("ip:1", 2, 1000, 100).allowed).toBe(true);
    expect(checkRateLimit("ip:1", 2, 1000, 200).allowed).toBe(true);
    const blocked = checkRateLimit("ip:1", 2, 1000, 300);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThanOrEqual(1);
    expect(checkRateLimit("ip:1", 2, 1000, 1200).allowed).toBe(true);
  });

  it("blocks SSRF private/loopback/metadata/non-https webhook URLs", () => {
    expect(isSafeExternalUrl("https://hooks.slack.com/services/T0/B0/XX")).toBe(true);
    expect(isSafeExternalUrl("http://hooks.slack.com/services/T0/B0/XX")).toBe(false);
    expect(isSafeExternalUrl("https://127.0.0.1/hook")).toBe(false);
    expect(isSafeExternalUrl("https://localhost:3000/hook")).toBe(false);
    expect(isSafeExternalUrl("https://169.254.169.254/latest/meta-data")).toBe(false);
    expect(isSafeExternalUrl("https://10.0.0.5/internal")).toBe(false);
    expect(isSafeExternalUrl("https://192.168.1.1/admin")).toBe(false);
    expect(isSafeExternalUrl("https://service.internal/api")).toBe(false);
  });

  it("blocks dangerous redirect protocols", () => {
    expect(isSafeRedirectUrl("https://example.com/thanks")).toBe(true);
    expect(isSafeRedirectUrl("http://localhost:5173/thanks")).toBe(true);
    expect(isSafeRedirectUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeRedirectUrl("data:text/html,<script>alert(1)</script>")).toBe(false);
  });

  it("blocks executable and active web script uploads", () => {
    expect(isAllowedUploadFilename("resume.pdf")).toBe(true);
    expect(isAllowedUploadFilename("photo.png")).toBe(true);
    expect(isAllowedUploadFilename("invoice.csv")).toBe(true);
    expect(isAllowedUploadFilename("xss.svg")).toBe(false);
    expect(isAllowedUploadFilename("evil.html")).toBe(false);
    expect(isAllowedUploadFilename("shell.php")).toBe(false);
    expect(isAllowedUploadFilename("payload.exe")).toBe(false);
  });

  it("strips CRLF header injection characters", () => {
    expect(sanitizeHeaderValue("Hello\r\nBcc: attacker@evil.com")).toBe(
      "Hello Bcc: attacker@evil.com"
    );
  });
});
