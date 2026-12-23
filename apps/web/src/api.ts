import type { FormItem, SubmissionItem, WebhookDeliveryItem } from "./types.js";

export const DEFAULT_API_BASE =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") ||
  "http://127.0.0.1:8787";

const STORAGE_KEY_URL = "getformkit_api_url";
const STORAGE_KEY_TOKEN = "getformkit_api_key";
const STORAGE_KEY_USER = "getformkit_user_email";

export function loadApiConfig(): { apiUrl: string; apiKey: string; userEmail: string } {
  return {
    apiUrl: localStorage.getItem(STORAGE_KEY_URL) || DEFAULT_API_BASE,
    apiKey: localStorage.getItem(STORAGE_KEY_TOKEN) || "",
    userEmail: localStorage.getItem(STORAGE_KEY_USER) || "",
  };
}

export function saveApiConfig(apiUrl: string, apiKey: string, userEmail = "") {
  localStorage.setItem(STORAGE_KEY_URL, apiUrl.trim().replace(/\/$/, ""));
  localStorage.setItem(STORAGE_KEY_TOKEN, apiKey.trim());
  if (userEmail) localStorage.setItem(STORAGE_KEY_USER, userEmail);
  else localStorage.removeItem(STORAGE_KEY_USER);
}

export function clearAuthConfig() {
  localStorage.removeItem(STORAGE_KEY_TOKEN);
  localStorage.removeItem(STORAGE_KEY_USER);
}

export async function checkApiHealth(apiUrl: string): Promise<boolean> {
  try {
    const res = await fetch(`${apiUrl.replace(/\/$/, "")}/health`);
    return res.ok;
  } catch {
    return false;
  }
}

export async function signup(
  apiUrl: string,
  payload: { name: string; email: string; password: string; workspaceName?: string }
) {
  const res = await fetch(`${apiUrl.replace(/\/$/, "")}/auth/signup`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = (await res.json()) as {
    token?: string;
    apiKey?: string;
    user?: { id: string; email: string; name: string };
    error?: string;
  };
  if (!res.ok || !data.token) throw new Error(data.error || `Signup failed (${res.status})`);
  return data;
}

export async function login(
  apiUrl: string,
  payload: { email: string; password: string }
) {
  const res = await fetch(`${apiUrl.replace(/\/$/, "")}/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = (await res.json()) as {
    token?: string;
    user?: { id: string; email: string; name: string };
    error?: string;
  };
  if (!res.ok || !data.token) throw new Error(data.error || `Login failed (${res.status})`);
  return data;
}

/** Surfaces the API's own message (plan limits, roles, validation) instead of a bare status code. */
async function apiError(res: Response): Promise<Error> {
  const json = (await res.json().catch(() => null)) as {
    error?: string;
    details?: { fieldErrors?: Record<string, unknown> };
  } | null;
  const fields = Object.keys(json?.details?.fieldErrors ?? {});
  const suffix = fields.length > 0 ? `: check ${fields.join(", ")}` : "";
  return new Error(json?.error ? `${json.error}${suffix}` : `API returned ${res.status}`);
}

/** API keys have no user, so they count as verified. */
export async function fetchEmailVerified(apiUrl: string, token: string): Promise<boolean> {
  const res = await fetch(`${apiUrl.replace(/\/$/, "")}/auth/me`, {
    headers: { authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw await apiError(res);
  const json = (await res.json()) as { user: { emailVerified: boolean } | null };
  return json.user?.emailVerified ?? true;
}

export async function resendVerificationRemote(apiUrl: string, token: string) {
  const res = await fetch(`${apiUrl.replace(/\/$/, "")}/auth/resend-verification`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw await apiError(res);
}

export interface WorkspaceOption {
  id: string;
  name: string;
  role: string;
  active: boolean;
}

export async function fetchWorkspaces(apiUrl: string, token: string): Promise<WorkspaceOption[]> {
  const res = await fetch(`${apiUrl.replace(/\/$/, "")}/v1/workspaces`, {
    headers: { authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw await apiError(res);
  return ((await res.json()) as { data: WorkspaceOption[] }).data;
}

export async function switchWorkspaceRemote(apiUrl: string, token: string, workspaceId: string) {
  const res = await fetch(`${apiUrl.replace(/\/$/, "")}/v1/workspaces/switch`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({ workspaceId }),
  });
  if (!res.ok) throw await apiError(res);
}

export async function deleteSubmissionRemote(apiUrl: string, token: string, id: string) {
  const res = await fetch(`${apiUrl.replace(/\/$/, "")}/v1/submissions/${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers: { authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw await apiError(res);
}

export async function fetchSubmissionsPage(
  apiUrl: string,
  token: string,
  query: { q?: string; status?: string; cursor?: string | null }
): Promise<{ data: SubmissionItem[]; nextCursor: string | null }> {
  const params = new URLSearchParams({ limit: "50" });
  if (query.q) params.set("q", query.q);
  if (query.status) params.set("status", query.status);
  if (query.cursor) params.set("cursor", query.cursor);
  const res = await fetch(`${apiUrl.replace(/\/$/, "")}/v1/submissions?${params}`, {
    headers: { authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw await apiError(res);
  return (await res.json()) as { data: SubmissionItem[]; nextCursor: string | null };
}

export async function fetchForms(apiUrl: string, token: string): Promise<FormItem[]> {
  const res = await fetch(`${apiUrl.replace(/\/$/, "")}/v1/forms`, {
    headers: { authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(`API returned ${res.status}`);
  const json = (await res.json()) as { data: FormItem[] };
  return json.data;
}

export async function fetchSubmissions(
  apiUrl: string,
  token: string
): Promise<SubmissionItem[]> {
  const res = await fetch(`${apiUrl.replace(/\/$/, "")}/v1/submissions?limit=50`, {
    headers: { authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(`API returned ${res.status}`);
  const json = (await res.json()) as { data: SubmissionItem[] };
  return json.data;
}

export async function fetchWebhookDeliveries(
  apiUrl: string,
  token: string
): Promise<WebhookDeliveryItem[]> {
  const res = await fetch(`${apiUrl.replace(/\/$/, "")}/v1/webhooks/deliveries`, {
    headers: { authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(`API returned ${res.status}`);
  const json = (await res.json()) as { data: WebhookDeliveryItem[] };
  return json.data;
}

export async function createRemoteForm(
  apiUrl: string,
  token: string,
  payload: {
    name: string;
    notifyEmail: string;
    allowedDomains?: string[];
    redirectUrl?: string;
    honeypotEnabled?: boolean;
    turnstileEnabled?: boolean;
    aiTriageEnabled?: boolean;
  }
) {
  const res = await fetch(`${apiUrl.replace(/\/$/, "")}/v1/forms`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw await apiError(res);
  return (await res.json()) as {
    id: string;
    accessKey: string;
    name: string;
    recipientVerified: boolean;
  };
}

export async function verifyFormRecipient(
  apiUrl: string,
  token: string,
  formId: string
) {
  const res = await fetch(
    `${apiUrl.replace(/\/$/, "")}/v1/forms/${encodeURIComponent(formId)}/verify-recipient`,
    {
      method: "POST",
      headers: { authorization: `Bearer ${token}` },
    }
  );
  if (!res.ok) throw new Error(`API returned ${res.status}`);
  return (await res.json()) as { id: string; recipientVerified: boolean };
}

export async function updateSubmissionRemote(
  apiUrl: string,
  token: string,
  submissionId: string,
  patch: {
    status?: SubmissionItem["status"];
    starred?: boolean;
    internalNote?: string | null;
  }
) {
  const res = await fetch(
    `${apiUrl.replace(/\/$/, "")}/v1/submissions/${encodeURIComponent(submissionId)}`,
    {
      method: "PATCH",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify(patch),
    }
  );
  if (!res.ok) throw new Error(`API returned ${res.status}`);
  return (await res.json()) as {
    id: string;
    status: SubmissionItem["status"];
    starred: boolean;
    internalNote: string | null;
  };
}

export async function updateSubmissionStatusRemote(
  apiUrl: string,
  token: string,
  submissionId: string,
  status: SubmissionItem["status"]
) {
  return updateSubmissionRemote(apiUrl, token, submissionId, { status });
}

export async function replayRemoteWebhook(
  apiUrl: string,
  token: string,
  deliveryId: string
) {
  const res = await fetch(
    `${apiUrl.replace(/\/$/, "")}/v1/webhooks/${encodeURIComponent(deliveryId)}/replay`,
    {
      method: "POST",
      headers: { authorization: `Bearer ${token}` },
    }
  );
  if (!res.ok) throw new Error(`API returned ${res.status}`);
  return (await res.json()) as { replayed: boolean; ok: boolean; httpStatus: number | null };
}

export async function sendTestSubmission(
  apiUrl: string,
  payload: Record<string, unknown>
) {
  const res = await fetch(`${apiUrl.replace(/\/$/, "")}/submit`, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  return { ok: res.ok, status: res.status, data };
}

export async function updateFormRemote(
  apiUrl: string,
  token: string,
  formId: string,
  payload: Record<string, unknown>
) {
  const res = await fetch(`${apiUrl.replace(/\/$/, "")}/v1/forms/${encodeURIComponent(formId)}`, {
    method: "PATCH",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw await apiError(res);
  return res.json();
}

export async function deleteFormRemote(apiUrl: string, token: string, formId: string) {
  const res = await fetch(`${apiUrl.replace(/\/$/, "")}/v1/forms/${encodeURIComponent(formId)}`, {
    method: "DELETE",
    headers: { authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw await apiError(res);
  return res.json();
}

export async function createWebhookEndpointRemote(
  apiUrl: string,
  token: string,
  formId: string,
  payload: { url: string; events: string[] }
) {
  const res = await fetch(
    `${apiUrl.replace(/\/$/, "")}/v1/forms/${encodeURIComponent(formId)}/webhooks`,
    {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify(payload),
    }
  );
  if (!res.ok) throw await apiError(res);
  return (await res.json()) as { id: string; url: string; signingSecret: string };
}

export async function fetchBillingStatus(apiUrl: string, token: string) {
  const res = await fetch(`${apiUrl.replace(/\/$/, "")}/v1/billing/status`, {
    headers: { authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(`API returned ${res.status}`);
  return res.json() as Promise<import("./types.js").BillingStatus>;
}

export async function exportSubmissionsRemote(
  apiUrl: string,
  token: string,
  format: "csv" | "json"
) {
  const res = await fetch(`${apiUrl.replace(/\/$/, "")}/v1/submissions/export?format=${format}`, {
    headers: { authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(`Export failed (${res.status})`);
  return res.blob();
}

export async function generatePortalLinkRemote(
  apiUrl: string,
  token: string,
  formId: string
) {
  const res = await fetch(
    `${apiUrl.replace(/\/$/, "")}/v1/forms/${encodeURIComponent(formId)}/portal`,
    {
      method: "POST",
      headers: { authorization: `Bearer ${token}` },
    }
  );
  if (!res.ok) throw new Error(`API returned ${res.status}`);
  return (await res.json()) as { formId: string; portalToken: string; portalUrl: string };
}

export async function revokePortalLinkRemote(
  apiUrl: string,
  token: string,
  formId: string
) {
  const res = await fetch(
    `${apiUrl.replace(/\/$/, "")}/v1/forms/${encodeURIComponent(formId)}/portal`,
    {
      method: "DELETE",
      headers: { authorization: `Bearer ${token}` },
    }
  );
  if (!res.ok) throw new Error(`API returned ${res.status}`);
  return (await res.json()) as { formId: string; revoked: boolean };
}

export async function sendRecipientVerifyRemote(
  apiUrl: string,
  token: string,
  formId: string
) {
  const res = await fetch(
    `${apiUrl.replace(/\/$/, "")}/v1/forms/${encodeURIComponent(formId)}/send-recipient-verify`,
    {
      method: "POST",
      headers: { authorization: `Bearer ${token}` },
    }
  );
  if (!res.ok) throw new Error(`API returned ${res.status}`);
  return (await res.json()) as { sent: boolean; to: string };
}

export async function requestPasswordReset(apiUrl: string, email: string) {
  const res = await fetch(`${apiUrl.replace(/\/$/, "")}/auth/request-reset`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email }),
  });
  if (!res.ok) throw new Error(`API returned ${res.status}`);
  return res.json();
}

export async function resetPasswordRemote(
  apiUrl: string,
  token: string,
  password: string
) {
  const res = await fetch(`${apiUrl.replace(/\/$/, "")}/auth/reset-password`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ token, password }),
  });
  const data = (await res.json()) as { ok?: boolean; error?: string; message?: string };
  if (!res.ok) throw new Error(data.error || `Reset failed (${res.status})`);
  return data;
}

export async function fetchFormWebhooks(
  apiUrl: string,
  token: string,
  formId: string
): Promise<import("./types.js").WebhookEndpointItem[]> {
  const res = await fetch(
    `${apiUrl.replace(/\/$/, "")}/v1/forms/${encodeURIComponent(formId)}/webhooks`,
    { headers: { authorization: `Bearer ${token}` } }
  );
  if (!res.ok) throw new Error(`API returned ${res.status}`);
  const json = (await res.json()) as { data: import("./types.js").WebhookEndpointItem[] };
  return json.data;
}

export async function deleteWebhookEndpointRemote(
  apiUrl: string,
  token: string,
  endpointId: string
) {
  const res = await fetch(
    `${apiUrl.replace(/\/$/, "")}/v1/webhooks/endpoints/${encodeURIComponent(endpointId)}`,
    {
      method: "DELETE",
      headers: { authorization: `Bearer ${token}` },
    }
  );
  if (!res.ok) throw new Error(`API returned ${res.status}`);
  return res.json();
}

async function postBilling<T>(apiUrl: string, token: string, path: string, body: unknown): Promise<T> {
  const res = await fetch(`${apiUrl.replace(/\/$/, "")}/v1/billing/${path}`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw await apiError(res);
  return (await res.json()) as T;
}

type PaidPlan = "pro" | "ai" | "agency";
type BillingInterval = "monthly" | "yearly";

export async function startCheckoutRemote(
  apiUrl: string,
  token: string,
  plan: PaidPlan,
  interval: BillingInterval
): Promise<string> {
  return (await postBilling<{ url: string }>(apiUrl, token, "checkout", { plan, interval })).url;
}

export async function changePlanRemote(
  apiUrl: string,
  token: string,
  plan: PaidPlan,
  interval: BillingInterval
): Promise<void> {
  await postBilling(apiUrl, token, "change-plan", { plan, interval });
}

export async function openBillingPortalRemote(apiUrl: string, token: string): Promise<string> {
  return (await postBilling<{ url: string }>(apiUrl, token, "portal", {})).url;
}

export async function fetchSubmissionTimeline(
  apiUrl: string,
  token: string,
  submissionId: string
): Promise<{
  emailHash: string | null;
  contentHash: string | null;
  events: Array<{ id: string; stage: string; status: string; detail: string | null; createdAt: string }>;
}> {
  const res = await fetch(
    `${apiUrl.replace(/\/$/, "")}/v1/submissions/${encodeURIComponent(submissionId)}/timeline`,
    { headers: { authorization: `Bearer ${token}` } }
  );
  if (!res.ok) throw new Error(`API returned ${res.status}`);
  return res.json();
}

export async function downloadAttachment(apiUrl: string, token: string, fileUrl: string, filename: string) {
  const res = await fetch(`${apiUrl.replace(/\/$/, "")}${fileUrl}`, {
    headers: { authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(`Download failed (${res.status})`);
  const blob = await res.blob();
  const objUrl = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = objUrl;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(objUrl);
}

export async function fetchAnalyticsOverview(
  apiUrl: string,
  token: string
): Promise<import("./types.js").AnalyticsOverview> {
  const res = await fetch(`${apiUrl.replace(/\/$/, "")}/v1/analytics/overview`, {
    headers: { authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(`API returned ${res.status}`);
  return res.json();
}

export async function fetchTeam(
  apiUrl: string,
  token: string
): Promise<{ ownerEmail: string; data: import("./types.js").TeamMemberItem[] }> {
  const res = await fetch(`${apiUrl.replace(/\/$/, "")}/v1/team`, {
    headers: { authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(`API returned ${res.status}`);
  return res.json();
}

export async function inviteTeamMemberRemote(
  apiUrl: string,
  token: string,
  payload: { email: string; role: "admin" | "editor" | "viewer" }
): Promise<import("./types.js").TeamMemberItem> {
  const res = await fetch(`${apiUrl.replace(/\/$/, "")}/v1/team/invite`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  const data = (await res.json()) as import("./types.js").TeamMemberItem & { error?: string };
  if (!res.ok) throw new Error(data.error || `Invite failed (${res.status})`);
  return data;
}

export async function removeTeamMemberRemote(
  apiUrl: string,
  token: string,
  memberId: string
) {
  const res = await fetch(`${apiUrl.replace(/\/$/, "")}/v1/team/${encodeURIComponent(memberId)}`, {
    method: "DELETE",
    headers: { authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(`Remove failed (${res.status})`);
  return res.json();
}

export async function fetchApiKeys(
  apiUrl: string,
  token: string
): Promise<import("./types.js").ApiKeyItem[]> {
  const res = await fetch(`${apiUrl.replace(/\/$/, "")}/v1/api-keys`, {
    headers: { authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(`API returned ${res.status}`);
  const json = (await res.json()) as { data: import("./types.js").ApiKeyItem[] };
  return json.data;
}

export async function createApiKeyRemote(apiUrl: string, token: string, name: string) {
  const res = await fetch(`${apiUrl.replace(/\/$/, "")}/v1/api-keys`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({ name }),
  });
  const json = (await res.json().catch(() => ({}))) as { id: string; apiKey: string; error?: string };
  if (!res.ok) throw new Error(json.error || `API returned ${res.status}`);
  return json;
}

export async function revokeApiKeyRemote(apiUrl: string, token: string, id: string) {
  const res = await fetch(`${apiUrl.replace(/\/$/, "")}/v1/api-keys/${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers: { authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(`API returned ${res.status}`);
}
