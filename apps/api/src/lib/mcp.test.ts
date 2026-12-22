import { describe, expect, it } from "vitest";
import { extractAttribution, handleMcpRequest, parseDeviceType } from "./mcp.js";

describe("attribution helpers", () => {
  it("classifies mobile, tablet, and desktop user agents", () => {
    expect(parseDeviceType("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile")).toBe("mobile");
    expect(parseDeviceType("Mozilla/5.0 (iPad; CPU OS 16_0 like Mac OS X)")).toBe("tablet");
    expect(parseDeviceType("Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0")).toBe("desktop");
    expect(parseDeviceType(null)).toBe("desktop");
  });

  it("extracts UTM params from payload first, then referer URL, and ignores unknown countries", () => {
    const data = extractAttribution({
      rawPayload: { utm_source: "newsletter" },
      refererOrOrigin: "https://example.com/pricing?utm_source=google&utm_medium=cpc&utm_campaign=q1",
      userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile",
      countryHeader: "in",
    });
    expect(data).toEqual({
      utmSource: "newsletter",
      utmMedium: "cpc",
      utmCampaign: "q1",
      country: "IN",
      device: "mobile",
    });

    const anon = extractAttribution({
      rawPayload: {},
      refererOrOrigin: null,
      userAgent: null,
      countryHeader: "XX",
    });
    expect(anon.country).toBeNull();
    expect(anon.device).toBe("desktop");
  });
});

describe("MCP JSON-RPC handler", () => {
  const fakeDb = {} as Parameters<typeof handleMcpRequest>[0]["db"];

  it("handles initialize and tools/list", async () => {
    const initRes = await handleMcpRequest({
      db: fakeDb,
      workspaceId: "ws_1",
      appUrl: "http://localhost:5173",
      body: { jsonrpc: "2.0", id: 1, method: "initialize" },
    });
    expect("result" in initRes && initRes.result).toMatchObject({
      serverInfo: { name: "getformkit-mcp" },
    });

    const listRes = await handleMcpRequest({
      db: fakeDb,
      workspaceId: "ws_1",
      appUrl: "http://localhost:5173",
      body: { jsonrpc: "2.0", id: 2, method: "tools/list" },
    });
    expect("result" in listRes && (listRes.result as { tools: unknown[] }).tools.length).toBe(5);
  });

  it("returns method-not-found error for unknown methods", async () => {
    const res = await handleMcpRequest({
      db: fakeDb,
      workspaceId: "ws_1",
      appUrl: "http://localhost:5173",
      body: { jsonrpc: "2.0", id: 9, method: "does/not/exist" },
    });
    expect("error" in res && res.error.code).toBe(-32601);
  });
});
