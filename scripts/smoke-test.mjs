// End-to-end smoke test against a running GetFormKit API Worker.
// Usage: node scripts/smoke-test.mjs [http://127.0.0.1:8787]

const baseUrl = (process.argv[2] || "http://127.0.0.1:8787").replace(/\/$/, "");

function assert(cond, msg) {
  if (!cond) {
    throw new Error(`SMOKE TEST FAILED: ${msg}`);
  }
}

async function req(path, opts = {}) {
  const res = await fetch(`${baseUrl}${path}`, opts);
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    // non-JSON response (e.g. CSV)
  }
  return { res, status: res.status, text, json };
}

async function run() {
  console.log(`Running GetFormKit smoke test against ${baseUrl}...`);

  // 1. Health + Security headers
  const health = await req("/health");
  assert(health.status === 200 && health.json?.ok === true, "/health returned ok");
  assert(health.res.headers.get("x-content-type-options") === "nosniff", "security header missing");
  console.log("  [OK] /health & security headers");

  // 2. Signup (<60s onboarding)
  const email = `smoke-${Date.now()}@example.com`;
  const signup = await req("/auth/signup", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ name: "Smoke Test", email, password: "Password123!" }),
  });
  assert(signup.status === 201 && signup.json?.token, "signup creates session token");
  const token = signup.json.token;
  const authHeaders = { authorization: `Bearer ${token}`, "content-type": "application/json" };
  console.log("  [OK] POST /auth/signup");

  // 3. Create form
  const form = await req("/v1/forms", {
    method: "POST",
    headers: authHeaders,
    body: JSON.stringify({
      name: "Smoke Contact Form",
      notifyEmail: email,
      turnstileEnabled: false,
      honeypotEnabled: true,
    }),
  });
  assert(form.status === 201 && form.json?.accessKey, "create form returns accessKey");
  const { id: formId, accessKey } = form.json;
  console.log("  [OK] POST /v1/forms");

  // 4. Submit valid lead + idempotent duplicate + honeypot spam
  const validSub = await req("/submit", {
    method: "POST",
    headers: { "content-type": "application/json", "idempotency-key": "idem-smoke-1" },
    body: JSON.stringify({
      access_key: accessKey,
      subject: "Smoke Lead",
      from_name: "Tester",
      email: "buyer@example.com",
      message: "Want to buy Agency plan",
    }),
  });
  assert(validSub.status === 200 && validSub.json?.success === true, "valid submit accepted");

  const dupSub = await req("/submit", {
    method: "POST",
    headers: { "content-type": "application/json", "idempotency-key": "idem-smoke-1" },
    body: JSON.stringify({
      access_key: accessKey,
      subject: "Smoke Lead",
      from_name: "Tester",
      email: "buyer@example.com",
      message: "Want to buy Agency plan",
    }),
  });
  assert(
    dupSub.status === 200 && dupSub.json?.deduplicated === true && dupSub.json?.id === validSub.json.id,
    "idempotent duplicate deduplicated"
  );

  const spamSub = await req("/submit", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ access_key: accessKey, botcheck: "yes", message: "buy backlinks" }),
  });
  assert(spamSub.status === 200 && spamSub.json?.success === true, "spam silently accepted");
  console.log("  [OK] POST /submit (valid + idempotency + honeypot spam)");

  // 4b. Verify privacy-safe hash & audit timeline
  const timeline = await req(`/v1/submissions/${validSub.json.id}/timeline`, { headers: authHeaders });
  assert(
    timeline.status === 200 &&
      typeof timeline.json?.emailHash === "string" &&
      timeline.json.emailHash.length === 64 &&
      Array.isArray(timeline.json?.events),
    "timeline returns SHA-256 contact hash and lifecycle events"
  );
  console.log("  [OK] GET /v1/submissions/:id/timeline (hashes + audit events)");

  // 5. Read submissions
  const list = await req("/v1/submissions", { headers: authHeaders });
  assert(list.status === 200 && list.json?.data?.length === 2, "2 submissions stored");
  const statuses = list.json.data.map((s) => s.status).sort();
  assert(statuses[0] === "inbox" && statuses[1] === "spam", "statuses are inbox + spam");
  console.log("  [OK] GET /v1/submissions");

  // 6. Agency magic-link client portal
  const portalCreate = await req(`/v1/forms/${formId}/portal`, {
    method: "POST",
    headers: authHeaders,
  });
  assert(portalCreate.status === 200 && portalCreate.json?.portalToken, "portal token created");
  const portalRead = await req(`/portal/${portalCreate.json.portalToken}`);
  assert(
    portalRead.status === 200 && portalRead.json?.submissions?.length === 1,
    "portal returns only non-spam inbox submission"
  );
  console.log("  [OK] Agency White-Label Portal");

  // 7. CSV export
  const csv = await req("/v1/submissions/export?format=csv", { headers: authHeaders });
  assert(csv.status === 200 && csv.text.includes("id,formName,status"), "CSV export valid");
  console.log("  [OK] GET /v1/submissions/export?format=csv");

  // 7b. Star + Internal Note + Attribution Analytics + Remote MCP
  const patched = await req(`/v1/submissions/${validSub.json.id}`, {
    method: "PATCH",
    headers: authHeaders,
    body: JSON.stringify({ starred: true, internalNote: "High priority lead" }),
  });
  assert(
    patched.status === 200 &&
      patched.json?.starred === true &&
      patched.json?.internalNote === "High priority lead",
    "PATCH /v1/submissions/:id persists starred and internalNote"
  );

  const analytics = await req("/v1/analytics/overview", { headers: authHeaders });
  assert(
    analytics.status === 200 &&
      analytics.json?.totals?.starred === 1 &&
      analytics.json?.totals?.submissions === 2 &&
      Array.isArray(analytics.json?.byDay) &&
      analytics.json.byDay.length === 14,
    "GET /v1/analytics/overview returns aggregated totals and 14-day trend"
  );

  // 7c. Team invite + list + delete
  const invite = await req("/v1/team/invite", {
    method: "POST",
    headers: authHeaders,
    body: JSON.stringify({ email: "member@example.com", role: "editor" }),
  });
  assert(invite.status === 201 && invite.json?.id, "POST /v1/team/invite creates member");
  const teamList = await req("/v1/team", { headers: authHeaders });
  assert(
    teamList.status === 200 && teamList.json?.data?.length === 1,
    "GET /v1/team lists invited member"
  );
  const rmMember = await req(`/v1/team/${invite.json.id}`, {
    method: "DELETE",
    headers: authHeaders,
  });
  assert(rmMember.status === 200 && rmMember.json?.deleted === true, "DELETE /v1/team/:id removes member");

  // 7d. Built-in Thank-You Page for browser HTML form submits
  const htmlRes = await req("/submit", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", accept: "text/html" },
    body: `access_key=${encodeURIComponent(accessKey)}&name=Browser+User`,
  });
  assert(
    htmlRes.status === 200 &&
      htmlRes.text.includes("<!doctype html>") &&
      htmlRes.text.includes("Thank you!"),
    "POST /submit returns built-in HTML Thank-You page for browser submits"
  );

  const mcpList = await req("/mcp", {
    method: "POST",
    headers: authHeaders,
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
  });
  assert(
    mcpList.status === 200 && mcpList.json?.result?.tools?.length === 5,
    "POST /mcp tools/list returns 5 tools"
  );

  const mcpForms = await req("/mcp", {
    method: "POST",
    headers: authHeaders,
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 2,
      method: "tools/call",
      params: { name: "list_forms", arguments: {} },
    }),
  });
  assert(
    mcpForms.status === 200 &&
      mcpForms.json?.result?.content?.[0]?.text?.includes(accessKey),
    "POST /mcp list_forms returns workspace form"
  );
  console.log("  [OK] Star/Notes + /v1/analytics/overview + POST /mcp");

  // 8. Cleanup test form
  const del = await req(`/v1/forms/${formId}`, { method: "DELETE", headers: authHeaders });
  assert(del.status === 200 && del.json?.deleted === true, "form deleted");
  console.log("  [OK] DELETE /v1/forms/:id");

  console.log("\nALL SMOKE TESTS PASSED!");
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
