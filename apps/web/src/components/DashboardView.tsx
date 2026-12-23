import { useCallback, useEffect, useState } from "react";
import {
  Archive,
  BarChart3,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Download,
  Inbox,
  KeyRound,
  LayoutGrid,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  Settings2,
  ShieldAlert,
  Sparkles,
  Star,
  Trash2,
  Wand2,
  Webhook,
  X,
} from "lucide-react";
import type { FormField } from "@getformkit/shared";
import { FormBuilderView } from "./FormBuilderView.js";
import { ApiKeysCard } from "./ApiKeysCard.js";
import { BillingPlans } from "./BillingPlans.js";
import { EmailVerificationBanner } from "./EmailVerificationBanner.js";
import { FormDeliverySettings } from "./FormDeliverySettings.js";
import { WorkspaceSwitcher } from "./WorkspaceSwitcher.js";
import {
  INITIAL_FORMS,
  INITIAL_SUBMISSIONS,
  INITIAL_WEBHOOK_DELIVERIES,
  type AnalyticsOverview,
  type BillingStatus,
  type FormItem,
  type SubmissionItem,
  type TeamMemberItem,
  type WebhookDeliveryItem,
  type WebhookEndpointItem,
} from "../types.js";
import {
  checkApiHealth,
  clearAuthConfig,
  createRemoteForm,
  createWebhookEndpointRemote,
  deleteFormRemote,
  deleteSubmissionRemote,
  deleteWebhookEndpointRemote,
  fetchSubmissionsPage,
  downloadAttachment,
  exportSubmissionsRemote,
  fetchAnalyticsOverview,
  fetchBillingStatus,
  fetchForms,
  fetchFormWebhooks,
  fetchSubmissions,
  fetchSubmissionTimeline,
  fetchTeam,
  fetchWebhookDeliveries,
  generatePortalLinkRemote,
  inviteTeamMemberRemote,
  loadApiConfig,
  login,
  removeTeamMemberRemote,
  replayRemoteWebhook,
  requestPasswordReset,
  revokePortalLinkRemote,
  saveApiConfig,
  sendRecipientVerifyRemote,
  signup,
  updateFormRemote,
  updateSubmissionRemote,
  updateSubmissionStatusRemote,
  verifyFormRecipient,
} from "../api.js";

function formatFieldValue(v: unknown): string {
  if (v === null || v === undefined) return "";
  if (typeof v !== "object") return String(v);
  if ("filename" in v) {
    return `${String(v.filename)}${"note" in v && v.note ? ` (${String(v.note)})` : ""}`;
  }
  return JSON.stringify(v);
}

type DashTab = "inbox" | "forms" | "builder" | "analytics" | "webhooks" | "billing" | "settings";

const INTENT_STYLES: Record<string, string> = {
  lead: "bg-[#bbf7d0]/70 text-[#14532d] border-[#86efac]",
  support: "bg-[#bae6fd]/70 text-[#0c4a6e] border-[#7dd3fc]",
  partnership: "bg-[#e9d5ff]/70 text-[#581c87] border-[#d8b4fe]",
  job: "bg-[#fef08a]/80 text-[#713f12] border-[#fde047]",
  spam: "bg-[#fecdd3]/80 text-[#881337] border-[#fda4af]",
  other: "bg-[#f3f1ec] text-[#4a4842] border-[#e7e4dc]",
};

export function DashboardView() {
  const initialConfig = loadApiConfig();
  const [apiUrl, setApiUrl] = useState(initialConfig.apiUrl);
  const [token, setToken] = useState(initialConfig.apiKey);
  const [userEmail, setUserEmail] = useState(initialConfig.userEmail);
  const [isLive, setIsLive] = useState(false);
  const [loadingLive, setLoadingLive] = useState(false);

  const [activeTab, setActiveTab] = useState<DashTab>(() =>
    new URLSearchParams(window.location.search).get("billing") === "return" ? "billing" : "inbox"
  );
  const [forms, setForms] = useState<FormItem[]>(INITIAL_FORMS);
  const [submissions, setSubmissions] = useState<SubmissionItem[]>(INITIAL_SUBMISSIONS);
  const [deliveries, setDeliveries] = useState<WebhookDeliveryItem[]>(INITIAL_WEBHOOK_DELIVERIES);
  const [billing, setBilling] = useState<BillingStatus | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsOverview | null>(null);
  const [teamOwner, setTeamOwner] = useState<string>("");
  const [teamMembers, setTeamMembers] = useState<TeamMemberItem[]>([]);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"admin" | "editor" | "viewer">("editor");
  const [lastInviteUrl, setLastInviteUrl] = useState<string | null>(null);

  const [editingForm, setEditingForm] = useState<FormItem | null>(null);
  const [generatedPortalUrl, setGeneratedPortalUrl] = useState<string | null>(null);
  const [newWebhookFormId, setNewWebhookFormId] = useState<string>("");
  const [newWebhookUrl, setNewWebhookUrl] = useState<string>("");
  const [newWebhookSpam, setNewWebhookSpam] = useState(false);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [createdWebhookSecret, setCreatedWebhookSecret] = useState<string | null>(null);
  const [webhookEndpoints, setWebhookEndpoints] = useState<WebhookEndpointItem[]>([]);
  const [timelineEvents, setTimelineEvents] = useState<
    Array<{ id: string; stage: string; status: string; detail: string | null; createdAt: string }>
  >([]);
  const [showForgotPassword, setShowForgotPassword] = useState(false);

  const [statusFilter, setStatusFilter] = useState<"all" | "inbox" | "spam" | "archived">("all");
  const [search, setSearch] = useState("");
  const [selectedSubId, setSelectedSubId] = useState<string>(INITIAL_SUBMISSIONS[0]!.id);
  const [noteDraft, setNoteDraft] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newFormName, setNewFormName] = useState("");
  const [newFormEmail, setNewFormEmail] = useState("");
  const [newFormAi, setNewFormAi] = useState(true);
  const [newFormTurnstile, setNewFormTurnstile] = useState(true);

  const [authMode, setAuthMode] = useState<"signup" | "login">("signup");
  const [authName, setAuthName] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);

  const [healthStatus, setHealthStatus] = useState<"idle" | "ok" | "error">("idle");
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const copyText = async (text: string, id: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const syncLive = useCallback(async (url: string, bearer: string) => {
    if (!bearer.trim()) {
      setIsLive(false);
      return;
    }
    setLoadingLive(true);
    try {
      const [remoteForms, remoteSubs, remoteDeliveries, remoteBilling, remoteAnalytics, remoteTeam] =
        await Promise.all([
          fetchForms(url, bearer),
          fetchSubmissions(url, bearer),
          fetchWebhookDeliveries(url, bearer),
          fetchBillingStatus(url, bearer).catch(() => null),
          fetchAnalyticsOverview(url, bearer).catch(() => null),
          fetchTeam(url, bearer).catch(() => null),
        ]);
      setForms(remoteForms);
      setSubmissions(remoteSubs);
      setDeliveries(remoteDeliveries);
      setBilling(remoteBilling);
      setAnalytics(remoteAnalytics);
      if (remoteTeam) {
        setTeamOwner(remoteTeam.ownerEmail);
        setTeamMembers(remoteTeam.data);
      }
      if (remoteForms.length > 0) {
        const fid = newWebhookFormId || remoteForms[0]!.id;
        setNewWebhookFormId(fid);
        const eps = await fetchFormWebhooks(url, bearer, fid).catch(() => []);
        setWebhookEndpoints(eps);
      }
      if (remoteSubs.length > 0) setSelectedSubId(remoteSubs[0]!.id);
      setIsLive(true);
      setHealthStatus("ok");
    } catch {
      setIsLive(false);
      showToast("Could not sync live data — check API URL & token");
    } finally {
      setLoadingLive(false);
    }
  }, []);

  useEffect(() => {
    if (token.trim()) {
      void syncLive(apiUrl, token);
      // Back from checkout or the portal: the webhook may land a few seconds after the customer does
      if (new URLSearchParams(window.location.search).get("billing") === "return") {
        window.history.replaceState({}, "", window.location.pathname);
        showToast("Updating your billing details…");
        const timer = setTimeout(() => void syncLive(apiUrl, token), 6000);
        return () => clearTimeout(timer);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!isLive || !token.trim() || !selectedSubId) {
      setTimelineEvents([]);
      return;
    }
    void fetchSubmissionTimeline(apiUrl, token, selectedSubId)
      .then((res) => setTimelineEvents(res.events))
      .catch(() => setTimelineEvents([]));
  }, [apiUrl, token, isLive, selectedSubId]);

  const loadSubmissions = async (cursor: string | null, isStale: () => boolean = () => false) => {
    const page = await fetchSubmissionsPage(apiUrl, token, {
      q: search.trim(),
      status: statusFilter === "all" ? undefined : statusFilter,
      cursor,
    });
    if (isStale()) return;
    setNextCursor(page.nextCursor);
    setSubmissions((prev) => {
      const merged = new Map([...prev, ...page.data].map((s) => [s.id, s]));
      return [...merged.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    });
  };

  // Search and filter on the server too, so results are not limited to the leads already loaded
  useEffect(() => {
    if (!isLive || !token.trim()) return;
    let stale = false;
    const timer = setTimeout(() => {
      loadSubmissions(null, () => stale).catch(() => {
        if (!stale) setNextCursor(null);
      });
    }, 350);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiUrl, token, isLive, search, statusFilter]);

  const filteredSubmissions = submissions.filter((s) => {
    if (statusFilter !== "all" && s.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        s.subject.toLowerCase().includes(q) ||
        s.fromName.toLowerCase().includes(q) ||
        s.replyToEmail.toLowerCase().includes(q) ||
        s.formName.toLowerCase().includes(q) ||
        JSON.stringify(s.data).toLowerCase().includes(q)
      );
    }
    return true;
  });

  const selectedSub =
    submissions.find((s) => s.id === selectedSubId) || filteredSubmissions[0] || null;

  useEffect(() => {
    setNoteDraft(selectedSub?.internalNote || "");
  }, [selectedSub?.id, selectedSub?.internalNote]);

  const totalSubmissions = forms.reduce((acc, f) => acc + f.submissionCount, 0);
  const totalSpam = forms.reduce((acc, f) => acc + f.spamBlockedCount, 0);
  const webhookSuccessRate = deliveries.length
    ? Math.round((deliveries.filter((d) => d.status === "success").length / deliveries.length) * 100)
    : 100;

  const handleUpdateStatus = async (id: string, status: SubmissionItem["status"]) => {
    setSubmissions((prev) => prev.map((s) => (s.id === id ? { ...s, status } : s)));
    if (isLive && token.trim()) {
      try {
        await updateSubmissionStatusRemote(apiUrl, token, id, status);
        showToast(`Saved: moved submission to ${status}`);
        return;
      } catch {
        showToast("Failed to update status on API");
        return;
      }
    }
    showToast(`Moved submission to ${status}`);
  };

  const handleDeleteSubmission = async (sub: SubmissionItem) => {
    if (!window.confirm("Permanently delete this submission and its files? This cannot be undone.")) return;
    if (isLive && token.trim()) {
      try {
        await deleteSubmissionRemote(apiUrl, token, sub.id);
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to delete submission");
        return;
      }
    }
    setSubmissions((prev) => prev.filter((s) => s.id !== sub.id));
    showToast("Submission deleted");
  };

  const handleToggleStar = async (sub: SubmissionItem) => {
    const nextStarred = !sub.starred;
    setSubmissions((prev) =>
      prev.map((s) => (s.id === sub.id ? { ...s, starred: nextStarred } : s))
    );
    if (isLive && token.trim()) {
      try {
        await updateSubmissionRemote(apiUrl, token, sub.id, { starred: nextStarred });
        return;
      } catch {
        setSubmissions((prev) =>
          prev.map((s) => (s.id === sub.id ? { ...s, starred: !nextStarred } : s))
        );
        showToast("Failed to update star on API");
      }
    }
  };

  const handleSaveNote = async (sub: SubmissionItem) => {
    const value = noteDraft.trim() || null;
    setSubmissions((prev) =>
      prev.map((s) => (s.id === sub.id ? { ...s, internalNote: value } : s))
    );
    if (isLive && token.trim()) {
      try {
        await updateSubmissionRemote(apiUrl, token, sub.id, { internalNote: value });
        showToast("Internal note saved");
        return;
      } catch {
        showToast("Failed to save note on API");
        return;
      }
    }
    showToast("Internal note saved (demo)");
  };

  const handleVerifyRecipient = async (formId: string) => {
    if (isLive && token.trim()) {
      try {
        await sendRecipientVerifyRemote(apiUrl, token, formId);
        showToast("Verification email sent — check inbox or Worker logs");
        return;
      } catch {
        try {
          await verifyFormRecipient(apiUrl, token, formId);
          setForms((prev) =>
            prev.map((f) => (f.id === formId ? { ...f, recipientVerified: true } : f))
          );
          showToast("Recipient verified (dev mode)");
          return;
        } catch {
          showToast("Failed to verify recipient");
          return;
        }
      }
    }
    setForms((prev) =>
      prev.map((f) => (f.id === formId ? { ...f, recipientVerified: true } : f))
    );
    showToast("Recipient marked verified (demo)");
  };

  const handleCreateForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFormName.trim() || !newFormEmail.trim()) return;

    let id = `form_${Date.now()}`;
    let accessKey: string = crypto.randomUUID();
    let recipientVerified = false;

    if (token.trim()) {
      try {
        const remote = await createRemoteForm(apiUrl, token, {
          name: newFormName.trim(),
          notifyEmail: newFormEmail.trim(),
          aiTriageEnabled: newFormAi,
          turnstileEnabled: newFormTurnstile,
        });
        id = remote.id;
        accessKey = remote.accessKey;
        recipientVerified = remote.recipientVerified;
        showToast("Form created on live D1 — verify recipient email to enable alerts");
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to create form");
        return;
      }
    } else {
      showToast("Form created (demo workspace)");
    }

    setForms((prev) => [
      {
        id,
        name: newFormName.trim(),
        accessKey,
        notifyEmail: newFormEmail.trim(),
        recipientVerified,
        allowedDomains: [],
        redirectUrl: "",
        honeypotEnabled: true,
        turnstileEnabled: newFormTurnstile,
        aiTriageEnabled: newFormAi,
        submissionCount: 0,
        spamBlockedCount: 0,
        createdAt: new Date().toISOString().slice(0, 10),
      },
      ...prev,
    ]);
    setNewFormName("");
    setNewFormEmail("");
    setShowCreateForm(false);
  };

  const handleReplayWebhook = async (delivery: WebhookDeliveryItem) => {
    if (isLive && token.trim()) {
      try {
        const res = await replayRemoteWebhook(apiUrl, token, delivery.id);
        setDeliveries((prev) =>
          prev.map((d) =>
            d.id === delivery.id
              ? {
                  ...d,
                  status: res.ok ? "success" : "failed",
                  httpStatus: res.httpStatus,
                  attemptCount: d.attemptCount + 1,
                  lastAttemptAt: new Date().toISOString(),
                }
              : d
          )
        );
        showToast(res.ok ? "Webhook replayed (200 OK)" : `Replay returned ${res.httpStatus}`);
        return;
      } catch {
        // fallback below
      }
    }

    setDeliveries((prev) =>
      prev.map((d) =>
        d.id === delivery.id
          ? {
              ...d,
              status: "success",
              httpStatus: 200,
              attemptCount: d.attemptCount + 1,
              lastAttemptAt: new Date().toISOString(),
              responsePreview: '{"replayed":true,"ok":true}',
            }
          : d
      )
    );
    showToast("Webhook replayed successfully (demo)");
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    saveApiConfig(apiUrl, token, userEmail);
    const ok = await checkApiHealth(apiUrl);
    setHealthStatus(ok ? "ok" : "error");
    if (ok && token.trim()) {
      await syncLive(apiUrl, token);
      showToast("Connected & synced live D1 data");
    } else if (ok) {
      setIsLive(false);
      showToast("API healthy (add a key or sign in for live data)");
    } else {
      setIsLive(false);
      showToast("Could not reach /health");
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    try {
      if (authMode === "signup") {
        const res = await signup(apiUrl, {
          name: authName.trim(),
          email: authEmail.trim(),
          password: authPassword,
        });
        setToken(res.token!);
        setUserEmail(res.user?.email || authEmail.trim());
        saveApiConfig(apiUrl, res.token!, res.user?.email || authEmail.trim());
        await syncLive(apiUrl, res.token!);
        showToast("Account & workspace created!");
      } else {
        const res = await login(apiUrl, {
          email: authEmail.trim(),
          password: authPassword,
        });
        setToken(res.token!);
        setUserEmail(res.user?.email || authEmail.trim());
        saveApiConfig(apiUrl, res.token!, res.user?.email || authEmail.trim());
        await syncLive(apiUrl, res.token!);
        showToast("Logged in & synced live workspace");
      }
      setAuthPassword("");
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Authentication failed");
    }
  };

  const handleLogout = () => {
    clearAuthConfig();
    setToken("");
    setUserEmail("");
    setIsLive(false);
    setBilling(null);
    setForms(INITIAL_FORMS);
    setSubmissions(INITIAL_SUBMISSIONS);
    setDeliveries(INITIAL_WEBHOOK_DELIVERIES);
    showToast("Signed out — showing demo workspace");
  };

  const handleExport = async (format: "csv" | "json") => {
    if (isLive && token.trim()) {
      try {
        const blob = await exportSubmissionsRemote(apiUrl, token, format);
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `getformkit-submissions.${format}`;
        a.click();
        URL.revokeObjectURL(url);
        showToast(`Exported ${format.toUpperCase()}`);
        return;
      } catch {
        showToast("Export failed");
        return;
      }
    }
    const blob = new Blob([JSON.stringify(submissions, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `getformkit-demo.${format}`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Downloaded demo ${format.toUpperCase()}`);
  };

  const handleSaveFormEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingForm) return;
    if (isLive && token.trim()) {
      try {
        await updateFormRemote(apiUrl, token, editingForm.id, {
          name: editingForm.name,
          notifyEmail: editingForm.notifyEmail,
          redirectUrl: editingForm.redirectUrl,
          honeypotEnabled: editingForm.honeypotEnabled,
          turnstileEnabled: editingForm.turnstileEnabled,
          captchaProvider: editingForm.captchaProvider,
          turnstileSecret: editingForm.turnstileSecret || undefined,
          extraRecipients: editingForm.extraRecipients,
          ccEmails: editingForm.ccEmails,
          allowedDomains: editingForm.allowedDomains,
          blockedKeywords: editingForm.blockedKeywords,
          customHoneypotField: editingForm.customHoneypotField,
          retentionDaysOverride: editingForm.retentionDaysOverride,
          routingRules: editingForm.routingRules,
          aiTriageEnabled: editingForm.aiTriageEnabled,
          thankYouTitle: editingForm.thankYouTitle || null,
          thankYouMessage: editingForm.thankYouMessage || null,
          brandColor: editingForm.brandColor || null,
          hideBranding: editingForm.hideBranding ?? false,
          autoresponderEnabled: editingForm.autoresponderEnabled ?? false,
          autoresponderSubject: editingForm.autoresponderSubject ?? "",
          autoresponderBody: editingForm.autoresponderBody ?? "",
          slackWebhookUrl: editingForm.slackWebhookUrl ?? "",
          discordWebhookUrl: editingForm.discordWebhookUrl ?? "",
          telegramBotToken: editingForm.telegramBotToken ?? undefined,
          telegramChatId: editingForm.telegramChatId ?? "",
          notionApiKey: editingForm.notionApiKey ?? undefined,
          notionDatabaseId: editingForm.notionDatabaseId ?? "",
        });
        showToast("Saved form settings to D1");
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to save form settings");
        return;
      }
    } else {
      showToast("Updated form settings (demo)");
    }
    setForms((prev) => prev.map((f) => (f.id === editingForm.id ? editingForm : f)));
    setEditingForm(null);
  };

  const handleDeleteForm = async (formId: string) => {
    if (isLive && token.trim()) {
      try {
        await deleteFormRemote(apiUrl, token, formId);
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to delete form");
        return;
      }
    }
    setForms((prev) => prev.filter((f) => f.id !== formId));
    setEditingForm(null);
    showToast("Form deleted");
  };

  const handleCreateWebhook = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetFormId = newWebhookFormId || forms[0]?.id;
    if (!targetFormId || !newWebhookUrl.trim()) return;
    if (isLive && token.trim()) {
      try {
        const res = await createWebhookEndpointRemote(apiUrl, token, targetFormId, {
          url: newWebhookUrl.trim(),
          events: newWebhookSpam ? ["submission.created", "submission.spam"] : ["submission.created"],
        });
        setCreatedWebhookSecret(res.signingSecret);
        setNewWebhookUrl("");
        const eps = await fetchFormWebhooks(apiUrl, token, targetFormId).catch(() => []);
        setWebhookEndpoints(eps);
        showToast("Webhook endpoint created — copy signing secret!");
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to create webhook endpoint");
      }
      return;
    }
    setCreatedWebhookSecret(`whsec_demo_${crypto.randomUUID().slice(0, 12)}`);
    setNewWebhookUrl("");
    showToast("Webhook endpoint created (demo)");
  };

  if (!token.trim()) {
    return (
      <div className="gk-shell flex min-h-[calc(100dvh-160px)] items-center justify-center bg-[#faf9f6] px-6 py-16">
        <div className="w-full max-w-[440px] rounded-2xl border border-[#e7e4dc] bg-white p-8 shadow-[0_18px_50px_-24px_rgba(23,22,20,0.18)]">
          <div className="mb-6">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8c8980]">
              GetFormKit Workspace
            </p>
            <h1 className="mt-1.5 text-[28px] font-bold tracking-[-0.03em] text-[#171614]">
              {authMode === "signup" ? (
                <>
                  Create your <span className="gk-serif gk-hl gk-hl-butter">account</span>
                </>
              ) : (
                <>
                  Welcome <span className="gk-serif gk-hl gk-hl-mint">back</span>
                </>
              )}
            </h1>
            <p className="mt-1.5 text-sm text-[#5d5b55]">
              {authMode === "signup"
                ? "Start free in under 60 seconds. No credit card required."
                : "Sign in to manage your forms, inbox, webhooks, and analytics."}
            </p>
          </div>

          <div className="mb-5 grid grid-cols-2 gap-1 rounded-xl border border-[#e7e4dc] bg-[#faf9f6] p-1">
            {(["signup", "login"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => {
                  setAuthMode(mode);
                  setAuthError(null);
                  setShowForgotPassword(false);
                }}
                className={`rounded-lg py-2 text-xs font-semibold transition ${
                  authMode === mode
                    ? "bg-[#171614] text-white"
                    : "text-[#5d5b55] hover:text-[#171614]"
                }`}
              >
                {mode === "signup" ? "Sign up" : "Log in"}
              </button>
            ))}
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-3.5">
            {authMode === "signup" && (
              <div>
                <label className="block text-xs font-semibold text-[#36342f]">Full name</label>
                <input
                  required
                  value={authName}
                  onChange={(e) => setAuthName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="mt-1 w-full rounded-lg border border-[#d6d2c7] bg-[#faf9f6] px-3.5 py-2.5 text-sm text-[#171614] outline-none transition focus:border-[#171614] focus:bg-white"
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-[#36342f]">Email address</label>
              <input
                required
                type="email"
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                placeholder="you@company.com"
                className="mt-1 w-full rounded-lg border border-[#d6d2c7] bg-[#faf9f6] px-3.5 py-2.5 text-sm text-[#171614] outline-none transition focus:border-[#171614] focus:bg-white"
              />
            </div>
            <div>
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold text-[#36342f]">Password</label>
                {authMode === "login" && (
                  <button
                    type="button"
                    onClick={() => setShowForgotPassword((v) => !v)}
                    className="text-[11px] font-medium text-[#5d5b55] underline underline-offset-2 hover:text-[#171614]"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <input
                required
                type="password"
                minLength={authMode === "signup" ? 8 : 1}
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                placeholder={authMode === "signup" ? "Minimum 8 characters" : "Enter your password"}
                className="mt-1 w-full rounded-lg border border-[#d6d2c7] bg-[#faf9f6] px-3.5 py-2.5 text-sm text-[#171614] outline-none transition focus:border-[#171614] focus:bg-white"
              />
            </div>

            {authError && (
              <p className="rounded-lg border border-[#fda4af] bg-[#fecdd3]/40 px-3 py-2 text-xs font-medium text-[#881337]">
                {authError}
              </p>
            )}

            <button type="submit" className="gk-btn-dark mt-1 w-full">
              {authMode === "signup" ? "Create Free Account" : "Sign In to Dashboard"}
            </button>
          </form>

          {showForgotPassword && (
            <div className="mt-4 rounded-xl border border-[#e7e4dc] bg-[#faf9f6] p-3.5">
              <p className="text-xs text-[#5d5b55]">
                Enter your email above and we&apos;ll send a password reset link.
              </p>
              <button
                type="button"
                onClick={async () => {
                  if (!authEmail.trim()) {
                    setAuthError("Enter your email address first.");
                    return;
                  }
                  await requestPasswordReset(apiUrl, authEmail.trim()).catch(() => null);
                  setAuthError(null);
                  showToast("If that email exists, a reset link was sent.");
                  setShowForgotPassword(false);
                }}
                className="gk-btn-line mt-2.5 !h-8 w-full !text-xs"
              >
                Send Reset Link
              </button>
            </div>
          )}

          <div className="my-5 flex items-center gap-3 text-[11px] uppercase tracking-wider text-[#8c8980]">
            <span className="h-px flex-1 bg-[#e7e4dc]" />
            or continue with
            <span className="h-px flex-1 bg-[#e7e4dc]" />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <a
              href={`${apiUrl.replace(/\/$/, "")}/auth/oauth/google`}
              className="gk-btn-line !h-10 !text-xs"
            >
              <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              Google
            </a>
            <a
              href={`${apiUrl.replace(/\/$/, "")}/auth/oauth/github`}
              className="gk-btn-line !h-10 !text-xs"
            >
              <svg className="h-4 w-4 shrink-0 fill-[#171614]" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.55 0-.27-.01-1.17-.02-2.12-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.04 0 0 .97-.31 3.17 1.18a11.02 11.02 0 0 1 5.77 0c2.2-1.49 3.16-1.18 3.16-1.18.63 1.58.23 2.75.11 3.04.74.81 1.18 1.83 1.18 3.09 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14 0 1.54-.01 2.79-.01 3.17 0 .31.21.67.8.55C20.22 21.39 23.5 17.08 23.5 12 23.5 5.65 18.35.5 12 .5z" />
              </svg>
              GitHub
            </a>
          </div>
        </div>
        {toast && (
          <div className="fixed bottom-5 right-5 z-50 rounded-lg bg-[#171614] px-4 py-2.5 text-sm font-medium text-white shadow-lg">
            {toast}
          </div>
        )}
      </div>
    );
  }

  const getDisplayName = (sub: SubmissionItem) => {
    if (sub.fromName && sub.fromName.toLowerCase() !== "anonymous") return sub.fromName;
    const rawName = sub.data?.Name ?? sub.data?.name ?? sub.data?.fullName ?? sub.data?.full_name;
    if (typeof rawName === "string" && rawName.trim()) return rawName.trim();
    if (sub.replyToEmail) return sub.replyToEmail.split("@")[0] || sub.replyToEmail;
    return "Anonymous";
  };

  const formatEmailStatus = (st: string) => {
    if (st === "skipped_unverified") return "Email unverified";
    if (st === "sent") return "Email sent";
    if (st === "rate_limited") return "Rate limited";
    if (st === "failed") return "Email failed";
    if (st === "skipped") return "Skipped";
    return st;
  };

  return (
    <div className="gk-shell min-h-[calc(100dvh-110px)]">
      {/* Compact App Top Bar */}
      <div className="gk-row flex flex-wrap items-center justify-between gap-3 bg-[#faf9f6] px-5 py-3.5 sm:px-6">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-lg font-bold tracking-[-0.02em] text-[#171614]">
            Workspace
          </h1>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
              isLive
                ? "border-[#86efac] bg-[#bbf7d0]/70 text-[#14532d]"
                : "border-[#fde047] bg-[#fef08a]/80 text-[#713f12]"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${isLive ? "bg-[#15803d]" : "bg-[#b45309]"}`}
            />
            {isLive ? `Live D1${userEmail ? ` · ${userEmail}` : ""}` : "Demo Mode"}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {isLive && (
            <button
              type="button"
              onClick={() => void syncLive(apiUrl, token)}
              disabled={loadingLive}
              className="gk-btn-line !h-8 !px-3 !text-xs disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingLive ? "animate-spin" : ""}`} />
              Refresh
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowCreateForm(true)}
            className="gk-btn-dark !h-8 !px-3.5 !text-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            New Form
          </button>
        </div>
      </div>

      <EmailVerificationBanner apiUrl={apiUrl} token={token} isLive={isLive} onToast={showToast} />

      {/* Sleek Single-Line Metric Bar */}
      <div className="gk-row grid grid-cols-2 divide-x divide-y divide-[#e7e4dc] bg-white sm:divide-y-0 lg:grid-cols-4">
        {[
          { label: "Submissions", value: totalSubmissions.toLocaleString(), dot: "bg-[#bae6fd]" },
          { label: "Spam blocked", value: totalSpam.toLocaleString(), dot: "bg-[#fecdd3]" },
          { label: "Webhook success", value: `${webhookSuccessRate}%`, dot: "bg-[#bbf7d0]" },
          { label: "Active forms", value: String(forms.length), dot: "bg-[#fef08a]" },
        ].map((stat) => (
          <div key={stat.label} className="flex items-center justify-between px-5 py-3">
            <div className="flex items-center gap-2">
              <span className={`h-2 w-2 rounded-full ${stat.dot}`} />
              <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5d5b55]">
                {stat.label}
              </span>
            </div>
            <span className="font-mono text-lg font-bold tabular-nums text-[#171614]">
              {stat.value}
            </span>
          </div>
        ))}
      </div>

      {/* Editorial Shell: Left Sidebar Rail + Main Content */}
      <div className="grid lg:grid-cols-[216px_1fr]">
        <aside className="border-b border-[#e7e4dc] bg-[#faf9f6] p-3 lg:border-b-0 lg:border-r lg:p-4">
          <nav className="flex gap-1 overflow-x-auto lg:flex-col lg:space-y-1">
            {[
              { id: "inbox", label: "Inbox", icon: Inbox, count: submissions.filter((s) => s.status === "inbox").length },
              { id: "forms", label: "Forms", icon: LayoutGrid, count: forms.length },
              { id: "builder", label: "Builder", icon: Wand2 },
              { id: "analytics", label: "Analytics", icon: BarChart3 },
              { id: "webhooks", label: "Webhooks", icon: Webhook },
              { id: "billing", label: "Billing", icon: CreditCard },
              { id: "settings", label: "Account & API", icon: KeyRound },
            ].map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as DashTab)}
                  className={`inline-flex shrink-0 items-center justify-between gap-2 rounded-lg px-3 py-2 text-[13px] font-medium transition ${
                    active
                      ? "bg-[#171614] text-white shadow-xs"
                      : "text-[#5d5b55] hover:bg-[#f3f1ec] hover:text-[#171614]"
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <tab.icon className="h-4 w-4" strokeWidth={1.8} />
                    {tab.label}
                  </span>
                  {typeof tab.count === "number" && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                        active ? "bg-white/20 text-white" : "bg-[#e7e4dc] text-[#5d5b55]"
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="mt-6 hidden rounded-xl border border-[#e7e4dc] bg-white p-3.5 lg:block">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8c8980]">
              Plan &amp; Quota
            </p>
            <p className="mt-1 text-sm font-bold text-[#171614]">
              {billing?.limits.name ?? "AI Lead"}
            </p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#f3f1ec]">
              <div
                className="h-full rounded-full bg-[#171614] transition-all"
                style={{
                  width: `${Math.min(
                    100,
                    Math.max(
                      4,
                      Math.round(
                        ((billing?.usage.submissions ?? totalSubmissions) /
                          (billing?.limits.submissionsPerMonth ?? 25000)) *
                          100
                      )
                    )
                  )}%`,
                }}
              />
            </div>
            <p className="mt-1.5 font-mono text-[10px] text-[#5d5b55]">
              {(billing?.usage.submissions ?? totalSubmissions).toLocaleString()} /{" "}
              {(billing?.limits.submissionsPerMonth ?? 25000).toLocaleString()}
            </p>
          </div>
        </aside>

        <div className={`min-w-0 bg-white ${activeTab === "inbox" ? "" : "p-5 sm:p-6"}`}>
      {/* INBOX — Clean Full-Height Hairline Split View */}
      {activeTab === "inbox" && (
        <div className="grid min-h-[540px] lg:grid-cols-[330px_1fr] lg:divide-x lg:divide-[#e7e4dc]">
          {/* Left: Message List */}
          <div className="flex flex-col border-b border-[#e7e4dc] lg:border-b-0">
            <div className="space-y-2.5 border-b border-[#e7e4dc] bg-[#faf9f6]/60 p-3.5">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[#8c8980]" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search leads, emails, subjects..."
                  className="w-full rounded-lg border border-[#e7e4dc] bg-white py-2 pl-8 pr-3 text-xs text-[#171614] outline-none transition focus:border-[#171614]"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1 rounded-lg bg-[#f3f1ec] p-0.5">
                  {(["all", "inbox", "spam", "archived"] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`rounded-md px-2 py-1 text-[11px] font-semibold capitalize transition ${
                        statusFilter === st
                          ? "bg-white text-[#171614] shadow-xs"
                          : "text-[#5d5b55] hover:text-[#171614]"
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => void handleExport("csv")}
                  className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#e7e4dc] bg-white px-2 py-1 text-[11px] font-semibold text-[#36342f] hover:border-[#171614]"
                  title="Export submissions as CSV"
                >
                  <Download className="h-3 w-3" />
                  CSV
                </button>
              </div>
            </div>

            <div className="divide-y divide-[#e7e4dc]">
              {filteredSubmissions.map((sub) => {
                const active = selectedSub?.id === sub.id;
                const displayName = getDisplayName(sub);
                const initial = displayName.charAt(0).toUpperCase();
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setSelectedSubId(sub.id)}
                    className={`flex w-full items-start gap-3 px-4 py-3.5 text-left transition ${
                      active
                        ? "bg-[#fefce8] shadow-[inset_3px_0_0_#171614]"
                        : "bg-white hover:bg-[#faf9f6]"
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                        active ? "bg-[#171614] text-[#fef08a]" : "bg-[#f3f1ec] text-[#36342f]"
                      }`}
                    >
                      {initial}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex min-w-0 items-center gap-1.5 text-[13px] font-semibold text-[#171614]">
                          {sub.starred && (
                            <Star className="h-3 w-3 shrink-0 fill-amber-400 text-amber-500" />
                          )}
                          <span className="truncate">{displayName}</span>
                        </span>
                        {sub.aiIntent && (
                          <span
                            className={`shrink-0 rounded-full border px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide ${
                              INTENT_STYLES[sub.aiIntent] || INTENT_STYLES.other
                            }`}
                          >
                            {sub.aiIntent}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-xs text-[#36342f]">{sub.subject}</p>
                      <p className="mt-1 truncate text-[11px] text-[#8c8980]">
                        {sub.formName} · {formatEmailStatus(sub.emailStatus)}
                      </p>
                    </div>
                  </button>
                );
              })}
              {filteredSubmissions.length === 0 && (
                <div className="p-10 text-center text-xs text-[#8c8980]">
                  No submissions match this filter.
                </div>
              )}
              {isLive && nextCursor && (
                <button
                  type="button"
                  onClick={() =>
                    void loadSubmissions(nextCursor).catch(() =>
                      showToast("Failed to load older submissions")
                    )
                  }
                  className="w-full py-3 text-xs font-semibold text-[#171614] hover:bg-[#faf9f6]"
                >
                  Load older submissions
                </button>
              )}
            </div>
          </div>

          {/* Right: Clean Flat Reading Pane */}
          <div className="bg-white">
            {selectedSub ? (() => {
              const displayName = getDisplayName(selectedSub);
              return (
              <div className="p-6 sm:p-7">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#e7e4dc] pb-5">
                  <div className="min-w-0 flex-1">
                    <h2 className="text-xl font-bold tracking-[-0.02em] text-[#171614]">
                      {selectedSub.subject}
                    </h2>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[#5d5b55]">
                      <span className="font-semibold text-[#171614]">{displayName}</span>
                      {selectedSub.replyToEmail && (
                        <span>&lt;{selectedSub.replyToEmail}&gt;</span>
                      )}
                      <span className="text-[#d6d2c7]">·</span>
                      <span>{selectedSub.formName}</span>
                      <span className="rounded-full border border-[#e7e4dc] bg-[#faf9f6] px-2 py-0.5 font-mono text-[10px] text-[#5d5b55]">
                        Spam {selectedSub.spamScore}/100
                      </span>
                      <span className="rounded-full border border-[#e7e4dc] bg-[#faf9f6] px-2 py-0.5 font-mono text-[10px] text-[#5d5b55]">
                        {formatEmailStatus(selectedSub.emailStatus)}
                      </span>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void handleToggleStar(selectedSub)}
                      className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition ${
                        selectedSub.starred
                          ? "border-[#fde047] bg-[#fef08a]/60 text-[#713f12]"
                          : "border-[#e7e4dc] bg-white text-[#36342f] hover:border-[#171614]"
                      }`}
                    >
                      <Star
                        className={`h-3.5 w-3.5 ${selectedSub.starred ? "fill-amber-400 text-amber-500" : ""}`}
                      />
                      {selectedSub.starred ? "Starred" : "Star"}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleUpdateStatus(selectedSub.id, "archived")}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#e7e4dc] bg-white px-2.5 text-xs font-semibold text-[#36342f] transition hover:border-[#171614]"
                    >
                      <Archive className="h-3.5 w-3.5" />
                      Archive
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void handleUpdateStatus(
                          selectedSub.id,
                          selectedSub.status === "spam" ? "inbox" : "spam"
                        )
                      }
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#fda4af] bg-[#fecdd3]/40 px-2.5 text-xs font-semibold text-[#881337] transition hover:bg-[#fecdd3]/70"
                    >
                      <ShieldAlert className="h-3.5 w-3.5" />
                      {selectedSub.status === "spam" ? "Not Spam" : "Spam"}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteSubmission(selectedSub)}
                      aria-label="Delete submission"
                      title="Delete permanently"
                      className="inline-flex h-8 items-center rounded-lg border border-[#e7e4dc] bg-white px-2.5 text-[#881337] transition hover:border-[#881337]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {selectedSub.aiSummary && (
                  <div className="mt-5 rounded-xl border border-[#7dd3fc] bg-[#bae6fd]/30 p-4">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#0c4a6e]">
                      <Sparkles className="h-3.5 w-3.5" />
                      AI Triage Summary
                      {selectedSub.spamReason && (
                        <span className="ml-auto font-normal text-[#881337]">
                          {selectedSub.spamReason}
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-sm text-indigo-950">{selectedSub.aiSummary}</p>
                  </div>
                )}

                <dl className="mt-5 divide-y divide-slate-100 rounded-lg border border-slate-200">
                  {Object.entries(selectedSub.data).flatMap(([k, value]) =>
                    // Several files in one field arrive as an array: show one row each
                    (Array.isArray(value) ? value : [value]).map((v: unknown, i) => ({ k, v, rowKey: `${k}-${i}` }))
                  ).map(({ k, v, rowKey }) => {
                    const isFile =
                      v !== null &&
                      typeof v === "object" &&
                      "filename" in (v as Record<string, unknown>) &&
                      "url" in (v as Record<string, unknown>);
                    const fileObj = isFile
                      ? (v as { filename: string; size?: number; url: string })
                      : null;
                    return (
                      <div key={rowKey} className="grid grid-cols-3 gap-4 px-4 py-3 text-sm">
                        <dt className="font-medium capitalize text-slate-500">{k}</dt>
                        <dd className="col-span-2 whitespace-pre-wrap text-slate-900">
                          {fileObj ? (
                            <button
                              type="button"
                              onClick={() =>
                                void downloadAttachment(apiUrl, token, fileObj.url, fileObj.filename).catch(
                                  () => showToast("Failed to download attachment")
                                )
                              }
                              className="inline-flex items-center gap-1.5 rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-100"
                            >
                              <Download className="h-3.5 w-3.5" />
                              {fileObj.filename}
                              {typeof fileObj.size === "number"
                                ? ` (${Math.max(1, Math.round(fileObj.size / 1024))} KB)`
                                : ""}
                            </button>
                          ) : (
                            formatFieldValue(v)
                          )}
                        </dd>
                      </div>
                    );
                  })}
                </dl>

                {selectedSub.aiReplyDraft && (
                  <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-700">
                        Suggested Reply Draft
                      </span>
                      <button
                        type="button"
                        onClick={() => copyText(selectedSub.aiReplyDraft!, `reply-${selectedSub.id}`)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                      >
                        {copiedId === `reply-${selectedSub.id}` ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            Copy Reply
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="mt-2 whitespace-pre-wrap font-sans text-sm leading-relaxed text-slate-700">
                      {selectedSub.aiReplyDraft}
                    </pre>
                  </div>
                )}

                {(selectedSub.country || selectedSub.device || selectedSub.utmSource) && (
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {selectedSub.country && (
                      <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
                        Country: {selectedSub.country}
                      </span>
                    )}
                    {selectedSub.device && (
                      <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium capitalize text-slate-700">
                        {selectedSub.device}
                      </span>
                    )}
                    {selectedSub.utmSource && (
                      <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-medium text-indigo-700">
                        utm_source: {selectedSub.utmSource}
                      </span>
                    )}
                    {selectedSub.utmCampaign && (
                      <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-medium text-indigo-700">
                        campaign: {selectedSub.utmCampaign}
                      </span>
                    )}
                  </div>
                )}

                <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="internal-note"
                      className="text-xs font-semibold text-slate-700"
                    >
                      Internal Team Note
                    </label>
                    <button
                      type="button"
                      onClick={() => void handleSaveNote(selectedSub)}
                      className="rounded-md bg-slate-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-slate-800"
                    >
                      Save Note
                    </button>
                  </div>
                  <textarea
                    id="internal-note"
                    rows={2}
                    value={noteDraft}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    placeholder="Add a private note for your team (never sent to the submitter)..."
                    className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                  />
                </div>

                {/* Senior Core: Privacy-safe hashes & Delivery Audit Timeline */}
                {(selectedSub.emailHash || timelineEvents.length > 0) && (
                  <div className="mt-5 rounded-xl border border-slate-200 bg-white p-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Delivery &amp; Security Timeline
                    </p>
                    {selectedSub.emailHash && (
                      <p className="mt-2 truncate font-mono text-[11px] text-slate-500">
                        contact_hash (SHA-256): {selectedSub.emailHash.slice(0, 24)}…
                      </p>
                    )}
                    {timelineEvents.length > 0 && (
                      <ol className="mt-3 space-y-2 border-l-2 border-[#e7e4dc] pl-4">
                        {timelineEvents.map((ev) => (
                          <li key={ev.id} className="text-xs">
                            <span
                              className={`font-semibold uppercase ${
                                ev.status === "error"
                                  ? "text-[#be123c]"
                                  : ev.status === "warn"
                                  ? "text-[#b45309]"
                                  : "text-[#15803d]"
                              }`}
                            >
                              {ev.stage}
                            </span>
                            {ev.detail && <span className="ml-2 text-[#5d5b55]">{ev.detail}</span>}
                          </li>
                        ))}
                      </ol>
                    )}
                  </div>
                )}
              </div>
              );
            })() : (
              <div className="flex h-full min-h-[420px] items-center justify-center p-12 text-center text-sm text-[#8c8980]">
                Select a submission to inspect details and AI reply drafts.
              </div>
            )}
          </div>
        </div>
      )}

      {/* FORMS */}
      {activeTab === "forms" && (
        <div className="grid gap-4 md:grid-cols-2">
          {forms.map((form) => (
            <div key={form.id} className="rounded-xl border border-[#e7e4dc] bg-[#faf9f6] p-5 transition hover:border-[#171614]/40 hover:bg-white">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-[15px] font-bold text-[#171614]">{form.name}</h3>
                  <p className="mt-0.5 truncate text-xs text-[#5d5b55]">→ {form.notifyEmail}</p>
                </div>
                {form.recipientVerified === false ? (
                  <button
                    type="button"
                    onClick={() => void handleVerifyRecipient(form.id)}
                    className="shrink-0 whitespace-nowrap rounded-full border border-[#fde047] bg-[#fef08a]/80 px-2.5 py-1 text-[11px] font-semibold text-[#713f12] transition hover:bg-[#fef08a]"
                    title="Anti-abuse: verify recipient before sending emails"
                  >
                    Verify email
                  </button>
                ) : (
                  <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-[#86efac] bg-[#bbf7d0]/70 px-2.5 py-0.5 text-[11px] font-semibold text-[#14532d]">
                    <CheckCircle2 className="h-3 w-3" />
                    Verified
                  </span>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 rounded-lg border border-[#e7e4dc] bg-white px-3 py-2">
                <code className="truncate font-mono text-[11px] text-[#36342f]">{form.accessKey}</code>
                <button
                  type="button"
                  onClick={() => copyText(form.accessKey, form.id)}
                  className="shrink-0 text-[#5d5b55] hover:text-[#171614]"
                  title="Copy access_key"
                >
                  {copiedId === form.id ? (
                    <Check className="h-4 w-4 text-[#15803d]" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </button>
              </div>

              <div className="mt-3.5 flex flex-wrap gap-1.5 text-[10px] font-semibold">
                {form.honeypotEnabled && (
                  <span className="rounded-full border border-[#e7e4dc] bg-white px-2.5 py-0.5 text-[#36342f]">Honeypot</span>
                )}
                {form.turnstileEnabled && (
                  <span className="rounded-full border border-[#86efac] bg-[#bbf7d0]/60 px-2.5 py-0.5 text-[#14532d]">Turnstile</span>
                )}
                {form.aiTriageEnabled && (
                  <span className="rounded-full border border-[#7dd3fc] bg-[#bae6fd]/60 px-2.5 py-0.5 text-[#0c4a6e]">AI Triage</span>
                )}
                {form.hasNotionKey && (
                  <span className="rounded-full border border-[#d8b4fe] bg-[#e9d5ff]/60 px-2.5 py-0.5 text-[#581c87]">Notion Sync</span>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#e7e4dc] pt-3 text-xs text-[#5d5b55]">
                <span className="font-mono text-[11px]">
                  {form.submissionCount} leads · {form.spamBlockedCount} spam
                </span>
                <button
                  type="button"
                  onClick={() => setEditingForm({ ...form })}
                  className="inline-flex items-center gap-1.5 font-semibold text-[#171614] hover:underline"
                >
                  <Settings2 className="h-3.5 w-3.5" />
                  Settings
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* NO-CODE FORM BUILDER */}
      {activeTab === "builder" && (
        <FormBuilderView
          forms={forms}
          apiUrl={apiUrl}
          onSaveFields={async (formId: string, nextFields: FormField[]) => {
            if (isLive && token.trim()) {
              await updateFormRemote(apiUrl, token, formId, { fields: nextFields });
              showToast("Form layout saved to D1!");
            } else {
              showToast("Form layout saved (demo preview)");
            }
            setForms((prev) =>
              prev.map((f) => (f.id === formId ? { ...f, fields: nextFields } : f))
            );
          }}
        />
      )}

      {/* ANALYTICS */}
      {activeTab === "analytics" && (() => {
        const data: AnalyticsOverview = analytics ?? {
          totals: {
            forms: forms.length,
            submissions: totalSubmissions,
            inbox: totalSubmissions,
            spamBlocked: totalSpam,
            starred: submissions.filter((s) => s.starred).length,
          },
          byDay: Array.from({ length: 14 }, (_, i) => {
            const d = new Date(Date.now() - (13 - i) * 86_400_000);
            return {
              date: d.toISOString().slice(0, 10),
              count: i === 13 ? 4 : i % 3 === 0 ? 3 : 1,
            };
          }),
          topCountries: [
            { label: "US", count: 14 },
            { label: "IN", count: 9 },
            { label: "GB", count: 5 },
          ],
          topUtmSources: [
            { label: "Direct", count: 16 },
            { label: "google", count: 8 },
            { label: "newsletter", count: 4 },
          ],
          devices: [
            { label: "desktop", count: 19 },
            { label: "mobile", count: 8 },
            { label: "tablet", count: 1 },
          ],
        };
        const maxDay = Math.max(1, ...data.byDay.map((d) => d.count));
        return (
          <div className="mt-6 space-y-6">
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold text-slate-950">Submissions (Last 14 Days)</h3>
                <span className="text-xs text-slate-500">
                  {data.totals.submissions} total · {data.totals.spamBlocked} spam blocked · {data.totals.starred} starred
                </span>
              </div>
              <div className="mt-5 flex h-36 items-end gap-1.5">
                {data.byDay.map((day) => (
                  <div key={day.date} className="group flex flex-1 flex-col items-center gap-1">
                    <div
                      title={`${day.date}: ${day.count}`}
                      className="w-full rounded-t bg-slate-900/85 transition group-hover:bg-indigo-600"
                      style={{ height: `${Math.max(4, Math.round((day.count / maxDay) * 100))}%` }}
                    />
                    <span className="text-[9px] text-slate-400">{day.date.slice(8)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {[
                { title: "Top Countries", items: data.topCountries },
                { title: "Top UTM Sources", items: data.topUtmSources },
                { title: "Devices", items: data.devices },
              ].map((card) => (
                <div key={card.title} className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {card.title}
                  </h4>
                  <ul className="mt-3 space-y-2 text-sm">
                    {card.items.length > 0 ? (
                      card.items.map((item) => (
                        <li key={item.label} className="flex items-center justify-between">
                          <span className="capitalize text-slate-700">{item.label}</span>
                          <span className="font-mono text-xs font-semibold text-slate-900">{item.count}</span>
                        </li>
                      ))
                    ) : (
                      <li className="text-xs text-slate-400">No data yet.</li>
                    )}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        );
      })()}

      {/* WEBHOOKS */}
      {activeTab === "webhooks" && (
        <div className="mt-6 space-y-6">
          <form
            onSubmit={handleCreateWebhook}
            className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
          >
            <div className="min-w-[180px]">
              <label className="block text-xs font-medium text-slate-700">Form</label>
              <select
                value={newWebhookFormId || forms[0]?.id || ""}
                onChange={async (e) => {
                  const nextId = e.target.value;
                  setNewWebhookFormId(nextId);
                  if (isLive && token.trim()) {
                    const eps = await fetchFormWebhooks(apiUrl, token, nextId).catch(() => []);
                    setWebhookEndpoints(eps);
                  }
                }}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
              >
                {forms.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="min-w-[260px] flex-1">
              <label className="block text-xs font-medium text-slate-700">Endpoint URL</label>
              <input
                required
                type="url"
                value={newWebhookUrl}
                onChange={(e) => setNewWebhookUrl(e.target.value)}
                placeholder="https://yourapp.com/api/form-webhook"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>
            <label className="flex items-center gap-2 py-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={newWebhookSpam}
                onChange={(e) => setNewWebhookSpam(e.target.checked)}
                className="accent-[#171614]"
              />
              Also send spam
            </label>
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
            >
              Add Webhook
            </button>
          </form>

          {createdWebhookSecret && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950">
              <span>
                Signing secret (save this now):{" "}
                <code className="rounded bg-white px-2 py-0.5 font-mono text-xs">
                  {createdWebhookSecret}
                </code>
              </span>
              <button
                type="button"
                onClick={() => copyText(createdWebhookSecret, "whsec")}
                className="rounded-md border border-emerald-300 bg-white px-2.5 py-1 text-xs font-medium text-emerald-800"
              >
                {copiedId === "whsec" ? "Copied" : "Copy"}
              </button>
            </div>
          )}

          {webhookEndpoints.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Active Endpoints
              </h3>
              <ul className="mt-3 divide-y divide-slate-100">
                {webhookEndpoints.map((ep) => (
                  <li key={ep.id} className="flex items-center justify-between gap-3 py-2 text-xs">
                    <span className="truncate font-mono text-slate-800">{ep.url}</span>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteWebhookEndpointRemote(apiUrl, token, ep.id).catch(() => null);
                        setWebhookEndpoints((prev) => prev.filter((item) => item.id !== ep.id));
                        showToast("Webhook endpoint deleted");
                      }}
                      className="shrink-0 rounded border border-rose-200 bg-rose-50 px-2 py-1 font-medium text-rose-700 hover:bg-rose-100"
                    >
                      Delete
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Endpoint</th>
                  <th className="px-5 py-3 font-medium">Event</th>
                  <th className="px-5 py-3 font-medium">Attempts</th>
                  <th className="px-5 py-3 font-medium">Response</th>
                  <th className="px-5 py-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {deliveries.map((d) => (
                  <tr key={d.id}>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          d.status === "success"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        {d.httpStatus ?? "ERR"} · {d.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-700">{d.endpointUrl}</td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">{d.event}</td>
                    <td className="px-5 py-3.5 tabular-nums text-xs text-slate-600">{d.attemptCount}</td>
                    <td className="max-w-[220px] truncate px-5 py-3.5 font-mono text-xs text-slate-500">
                      {d.responsePreview}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => void handleReplayWebhook(d)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Replay
                      </button>
                    </td>
                  </tr>
                ))}
                {deliveries.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-sm text-slate-500">
                      No webhook deliveries yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <h3 className="text-sm font-bold text-slate-950">No-Code Integrations via Webhooks</h3>
            <p className="mt-1 text-xs text-slate-500">
              Paste your Catch Hook URL above to send every HMAC-signed submission straight into these tools:
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { name: "Zapier", step: "Webhooks by Zapier → Catch Hook → paste URL above." },
                { name: "Make", step: "Webhooks → Custom webhook → copy address & paste above." },
                { name: "n8n", step: "Webhook node (POST) → activate → paste Production URL above." },
                { name: "Google Sheets", step: "Use Zapier/Make 'Create Row', or the free Apps Script in Docs." },
                { name: "Airtable", step: "Automations → When webhook received → paste URL above." },
                { name: "HubSpot", step: "Zapier, Make or n8n → Create or Update Contact." },
                { name: "Linear", step: "Zapier, Make or n8n → Create Issue." },
                { name: "Notion", step: "Built in: add your token under Forms → Settings." },
              ].map((tpl) => (
                <div key={tpl.name} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <p className="text-xs font-semibold text-slate-900">{tpl.name}</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-600">{tpl.step}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* BILLING */}
      {activeTab === "billing" && (
        <div className="mt-6 space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-slate-950">
                  Current Plan: {(billing?.limits.name ?? "AI Lead").toUpperCase()}
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Billing period {billing?.periodKey ?? new Date().toISOString().slice(0, 7)} ·{" "}
                  {billing?.billingEnabled ? "Payments by Dodo Payments" : "Paid plans are not available yet"}
                </p>
              </div>
              <span className="rounded-full border border-[#e7e4dc] bg-[#faf9f6] px-3 py-1 font-mono text-xs font-semibold text-[#171614]">
                ${billing?.limits.priceMonthlyUsd ?? 29}/mo
              </span>
            </div>
            <div className="mt-5">
              <div className="flex justify-between text-xs font-medium text-slate-600">
                <span>Monthly submissions</span>
                <span className="tabular-nums">
                  {(billing?.usage.submissions ?? totalSubmissions).toLocaleString()} /{" "}
                  {(billing?.limits.submissionsPerMonth ?? 25000).toLocaleString()}
                </span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-indigo-600 transition-all"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round(
                        ((billing?.usage.submissions ?? totalSubmissions) /
                          (billing?.limits.submissionsPerMonth ?? 25000)) *
                          100
                      )
                    )}%`,
                  }}
                />
              </div>
            </div>
          </div>

          <BillingPlans
            apiUrl={apiUrl}
            token={token}
            isLive={isLive}
            billing={billing}
            onToast={showToast}
            onChanged={() => void syncLive(apiUrl, token)}
          />
        </div>
      )}

      {/* ACCOUNT, API & TEAM SETTINGS */}
      {activeTab === "settings" && (
        <div className="mt-2 grid gap-5 lg:grid-cols-2">
          {/* Active Account & Session */}
          <div className="flex flex-col justify-between rounded-xl border border-[#e7e4dc] bg-[#faf9f6] p-6">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold text-[#171614]">Account &amp; Session</h3>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#86efac] bg-[#bbf7d0]/70 px-2.5 py-0.5 text-[11px] font-semibold text-[#14532d]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#15803d]" />
                  {isLive ? "Signed in" : "Token set"}
                </span>
              </div>
              <p className="mt-1 text-xs text-[#5d5b55]">
                Your session is authenticated against your GetFormKit Cloudflare Worker.
              </p>

              <dl className="mt-5 divide-y divide-[#e7e4dc] rounded-xl border border-[#e7e4dc] bg-white text-xs">
                <div className="flex items-center justify-between px-4 py-3">
                  <dt className="font-medium text-[#8c8980]">Email</dt>
                  <dd className="font-semibold text-[#171614]">
                    {userEmail || teamOwner || "API Key Session"}
                  </dd>
                </div>
                <div className="flex items-center justify-between px-4 py-3">
                  <dt className="font-medium text-[#8c8980]">Plan</dt>
                  <dd className="font-semibold uppercase text-[#171614]">
                    {billing?.limits.name ?? "Free"}
                  </dd>
                </div>
                <div className="flex items-center justify-between px-4 py-3">
                  <dt className="font-medium text-[#8c8980]">Forms / Quota</dt>
                  <dd className="font-mono font-semibold text-[#171614]">
                    {forms.length} forms · {(billing?.usage.submissions ?? totalSubmissions).toLocaleString()} / {(billing?.limits.submissionsPerMonth ?? 500).toLocaleString()}
                  </dd>
                </div>
                <div className="flex items-center justify-between px-4 py-3">
                  <dt className="font-medium text-[#8c8980]">Remote MCP</dt>
                  <dd className="flex items-center gap-2 font-mono text-[11px] text-[#36342f]">
                    <span className="truncate">{apiUrl.replace(/\/$/, "")}/mcp</span>
                    <button
                      type="button"
                      onClick={() => copyText(`${apiUrl.replace(/\/$/, "")}/mcp`, "mcp-url")}
                      className="shrink-0 font-sans font-semibold text-[#171614] underline underline-offset-2"
                    >
                      {copiedId === "mcp-url" ? "Copied" : "Copy"}
                    </button>
                  </dd>
                </div>
              </dl>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleLogout}
                className="gk-btn-line !h-9 !px-3.5 !text-xs"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
              {userEmail && (
                <button
                  type="button"
                  onClick={async () => {
                    await requestPasswordReset(apiUrl, userEmail).catch(() => null);
                    showToast("If that email exists, a reset link was sent");
                  }}
                  className="text-xs font-medium text-[#5d5b55] underline underline-offset-4 hover:text-[#171614]"
                >
                  Send password reset link
                </button>
              )}
            </div>
          </div>

          {/* Direct Worker API Connection */}
          <form
            onSubmit={handleSaveSettings}
            className="space-y-4 rounded-xl border border-[#e7e4dc] bg-white p-6"
          >
            <div>
              <h3 className="text-base font-bold text-[#171614]">Worker API Connection</h3>
              <p className="mt-1 text-xs text-[#5d5b55]">
                Update your Worker URL or paste a Bearer API key (<code className="rounded bg-[#f3f1ec] px-1 text-[11px]">gfk_live_...</code>).
              </p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#36342f]">API Base URL</label>
              <input
                value={apiUrl}
                onChange={(e) => setApiUrl(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#d6d2c7] bg-[#faf9f6] px-3 py-2 text-sm text-[#171614] outline-none focus:border-[#171614] focus:bg-white"
                placeholder="http://127.0.0.1:8787"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#36342f]">Bearer Token / API Key</label>
              <input
                type="password"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#d6d2c7] bg-[#faf9f6] px-3 py-2 text-sm text-[#171614] outline-none focus:border-[#171614] focus:bg-white"
                placeholder="gfk_live_... or gfs_..."
              />
            </div>
            <div className="flex items-center gap-3 pt-1">
              <button
                type="submit"
                className="rounded-lg bg-slate-950 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
              >
                Save &amp; Test Connection
              </button>
              {healthStatus === "ok" && (
                <span className="text-xs font-medium text-emerald-700">● API healthy</span>
              )}
              {healthStatus === "error" && (
                <span className="text-xs font-medium text-rose-600">● Could not reach /health</span>
              )}
            </div>
          </form>

          <WorkspaceSwitcher apiUrl={apiUrl} token={token} isLive={isLive} onToast={showToast} />

          <ApiKeysCard apiUrl={apiUrl} token={token} isLive={isLive} onToast={showToast} />

          {/* Workspace Team & Roles */}
          <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-2">
            <div>
              <h3 className="text-base font-semibold text-slate-950">Workspace Team &amp; Roles</h3>
              <p className="mt-1 text-sm text-slate-500">
                Invite teammates or agency clients to collaborate{teamOwner ? ` (Owner: ${teamOwner})` : ""}.
              </p>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!inviteEmail.trim()) return;
                if (isLive && token.trim()) {
                  try {
                    const member = await inviteTeamMemberRemote(apiUrl, token, {
                      email: inviteEmail.trim(),
                      role: inviteRole,
                    });
                    setTeamMembers((prev) => [member, ...prev]);
                    setLastInviteUrl(member.inviteUrl || null);
                    setInviteEmail("");
                    showToast(`Invited ${member.email} as ${member.role}`);
                  } catch (err) {
                    showToast(err instanceof Error ? err.message : "Invite failed");
                  }
                } else {
                  setTeamMembers((prev) => [
                    {
                      id: `mem_${Date.now()}`,
                      email: inviteEmail.trim(),
                      role: inviteRole,
                      status: "invited",
                      createdAt: new Date().toISOString(),
                    },
                    ...prev,
                  ]);
                  setInviteEmail("");
                  showToast("Team invite added (demo)");
                }
              }}
              className="flex flex-wrap gap-2"
            >
              <input
                type="email"
                required
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="teammate@company.com"
                className="min-w-[220px] flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
              <select
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value as "admin" | "editor" | "viewer")}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="admin">Admin</option>
                <option value="editor">Editor</option>
                <option value="viewer">Viewer</option>
              </select>
              <button
                type="submit"
                className="rounded-lg bg-slate-950 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
              >
                Invite Member
              </button>
            </form>
            {lastInviteUrl && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#86efac] bg-[#bbf7d0]/40 px-3 py-2 text-xs text-[#14532d]">
                <span className="truncate font-mono">{lastInviteUrl}</span>
                <button
                  type="button"
                  onClick={() => copyText(lastInviteUrl, "invite-url")}
                  className="shrink-0 font-semibold underline underline-offset-2"
                >
                  {copiedId === "invite-url" ? "Copied" : "Copy invite link"}
                </button>
              </div>
            )}
            {teamMembers.length > 0 && (
              <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                {teamMembers.map((m) => (
                  <li key={m.id} className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                    <span className="font-medium text-slate-800">{m.email}</span>
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-slate-100 px-2 py-0.5 uppercase text-slate-600">
                        {m.role} · {m.status}
                      </span>
                      <button
                        type="button"
                        onClick={async () => {
                          if (isLive && token.trim()) {
                            await removeTeamMemberRemote(apiUrl, token, m.id).catch(() => null);
                          }
                          setTeamMembers((prev) => prev.filter((item) => item.id !== m.id));
                          showToast("Member removed");
                        }}
                        className="text-rose-600 hover:text-rose-800"
                      >
                        Remove
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

        </div>
      </div>

      {/* CREATE FORM MODAL */}
      {showCreateForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-950">Create New Form</h3>
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreateForm} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700">Form Name</label>
                <input
                  required
                  value={newFormName}
                  onChange={(e) => setNewFormName(e.target.value)}
                  placeholder="Portfolio Contact Form"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Notification Email</label>
                <input
                  required
                  type="email"
                  value={newFormEmail}
                  onChange={(e) => setNewFormEmail(e.target.value)}
                  placeholder="you@yourdomain.com"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                />
              </div>
              <div className="space-y-2 text-sm text-slate-700">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={newFormTurnstile}
                    onChange={(e) => setNewFormTurnstile(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  Enable Cloudflare Turnstile (invisible spam shield)
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={newFormAi}
                    onChange={(e) => setNewFormAi(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  Enable AI Lead Triage &amp; Reply Drafts
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateForm(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
                >
                  Create Form
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT FORM SETTINGS & INTEGRATIONS MODAL */}
      {editingForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#171614]/55 p-4 backdrop-blur-[2px]">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#e7e4dc] bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#e7e4dc] pb-4">
              <div>
                <h3 className="text-lg font-bold tracking-[-0.02em] text-[#171614]">
                  Form Settings &amp; Integrations
                </h3>
                <p className="text-xs text-[#5d5b55]">{editingForm.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingForm(null)}
                className="rounded-lg p-1.5 text-[#5d5b55] hover:bg-[#f3f1ec] hover:text-[#171614]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveFormEdit} className="mt-5 grid gap-5 md:grid-cols-2">
              <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#36342f]">Form Name</label>
                <input
                  value={editingForm.name}
                  onChange={(e) => setEditingForm({ ...editingForm, name: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-[#d6d2c7] bg-[#faf9f6] px-3 py-2 text-sm outline-none focus:border-[#171614] focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#36342f]">Notification Email</label>
                <input
                  type="email"
                  value={editingForm.notifyEmail}
                  onChange={(e) => setEditingForm({ ...editingForm, notifyEmail: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-[#d6d2c7] bg-[#faf9f6] px-3 py-2 text-sm outline-none focus:border-[#171614] focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#36342f]">Custom Redirect URL</label>
                <input
                  type="url"
                  value={editingForm.redirectUrl}
                  onChange={(e) => setEditingForm({ ...editingForm, redirectUrl: e.target.value })}
                  placeholder="https://yoursite.com/thanks"
                  className="mt-1 w-full rounded-lg border border-[#d6d2c7] bg-[#faf9f6] px-3 py-2 text-sm outline-none focus:border-[#171614] focus:bg-white"
                />
              </div>

              <div className="space-y-2 rounded-xl border border-[#e7e4dc] bg-[#faf9f6] p-3.5 text-xs">
                <p className="font-semibold text-[#171614]">Thank-You Page &amp; Email Branding</p>
                <input
                  value={editingForm.thankYouTitle ?? ""}
                  onChange={(e) => setEditingForm({ ...editingForm, thankYouTitle: e.target.value })}
                  placeholder="Thank-you heading (default: Thank you!)"
                  className="w-full rounded-lg border border-[#d6d2c7] bg-white px-3 py-1.5 text-xs"
                />
                <input
                  value={editingForm.thankYouMessage ?? ""}
                  onChange={(e) => setEditingForm({ ...editingForm, thankYouMessage: e.target.value })}
                  placeholder="Custom confirmation message shown after HTML form submit"
                  className="w-full rounded-lg border border-[#d6d2c7] bg-white px-3 py-1.5 text-xs"
                />
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <label className="flex items-center gap-2 text-[#36342f]">
                    Brand color
                    <input
                      type="color"
                      value={editingForm.brandColor || "#171614"}
                      onChange={(e) => setEditingForm({ ...editingForm, brandColor: e.target.value })}
                      className="h-6 w-8 cursor-pointer rounded border border-[#d6d2c7] bg-white"
                    />
                  </label>
                  <label
                    className={`flex items-center gap-2 ${
                      billing?.limits.whiteLabelPortal ? "text-[#36342f]" : "text-[#8c8980]"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(editingForm.hideBranding)}
                      disabled={!billing?.limits.whiteLabelPortal && !editingForm.hideBranding}
                      onChange={(e) => setEditingForm({ ...editingForm, hideBranding: e.target.checked })}
                      className="accent-[#171614]"
                    />
                    <span>
                      Hide &ldquo;Powered by GetFormKit&rdquo;
                      <span className="ml-1.5 rounded-full border border-[#fde047] bg-[#fef08a]/70 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#713f12]">
                        Agency ($59/mo)
                      </span>
                    </span>
                  </label>
                </div>
              </div>

              <div className="space-y-2 rounded-xl border border-[#e7e4dc] bg-[#faf9f6] p-3.5 text-xs font-medium text-[#36342f]">
                <label
                  className={`flex items-center gap-2 ${
                    billing?.limits.autoresponder ? "text-[#36342f]" : "text-[#8c8980]"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={Boolean(editingForm.autoresponderEnabled)}
                    disabled={!billing?.limits.autoresponder && !editingForm.autoresponderEnabled}
                    onChange={(e) =>
                      setEditingForm({ ...editingForm, autoresponderEnabled: e.target.checked })
                    }
                    className="accent-[#171614]"
                  />
                  <span>
                    Enable Autoresponder
                    <span className="ml-1.5 rounded-full border border-[#e7e4dc] bg-white px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#5d5b55]">
                      Pro+ ($15/mo)
                    </span>
                  </span>
                </label>
                {editingForm.autoresponderEnabled && (
                  <div className="space-y-2 pt-2">
                    <input
                      value={editingForm.autoresponderSubject ?? ""}
                      onChange={(e) =>
                        setEditingForm({ ...editingForm, autoresponderSubject: e.target.value })
                      }
                      placeholder="Subject: Thanks for contacting us!"
                      className="w-full rounded-lg border border-[#d6d2c7] bg-white px-3 py-1.5 text-xs"
                    />
                    <textarea
                      rows={3}
                      value={editingForm.autoresponderBody ?? ""}
                      onChange={(e) =>
                        setEditingForm({ ...editingForm, autoresponderBody: e.target.value })
                      }
                      placeholder="Custom confirmation message..."
                      className="w-full rounded-lg border border-[#d6d2c7] bg-white px-3 py-1.5 text-xs"
                    />
                  </div>
                )}
              </div>
              </div>

              <div className="space-y-4">
              <div className="space-y-2.5 rounded-xl border border-[#e7e4dc] bg-[#faf9f6] p-3.5">
                <p className="text-xs font-semibold text-[#171614]">Instant Alerts &amp; Direct Notion Sync</p>
                <input
                  value={editingForm.slackWebhookUrl ?? ""}
                  onChange={(e) =>
                    setEditingForm({ ...editingForm, slackWebhookUrl: e.target.value })
                  }
                  placeholder="Slack Incoming Webhook URL"
                  className="w-full rounded-lg border border-[#d6d2c7] bg-white px-3 py-1.5 text-xs"
                />
                <input
                  value={editingForm.discordWebhookUrl ?? ""}
                  onChange={(e) =>
                    setEditingForm({ ...editingForm, discordWebhookUrl: e.target.value })
                  }
                  placeholder="Discord Webhook URL"
                  className="w-full rounded-lg border border-[#d6d2c7] bg-white px-3 py-1.5 text-xs"
                />
                <input
                  value={editingForm.telegramChatId ?? ""}
                  onChange={(e) =>
                    setEditingForm({ ...editingForm, telegramChatId: e.target.value })
                  }
                  placeholder="Telegram Chat ID"
                  className="w-full rounded-lg border border-[#d6d2c7] bg-white px-3 py-1.5 text-xs"
                />
                <input
                  type="password"
                  value={editingForm.telegramBotToken ?? ""}
                  onChange={(e) =>
                    setEditingForm({ ...editingForm, telegramBotToken: e.target.value })
                  }
                  placeholder={
                    editingForm.hasTelegramToken
                      ? "Telegram Bot Token (saved — enter to replace)"
                      : "Telegram Bot Token"
                  }
                  className="w-full rounded-lg border border-[#d6d2c7] bg-white px-3 py-1.5 text-xs"
                />
                <div className="border-t border-[#e7e4dc] pt-2.5">
                  <p className="mb-1.5 text-[11px] font-semibold text-[#36342f]">
                    Direct Notion Database Sync (No Zapier needed)
                  </p>
                  <div className="space-y-2">
                    <input
                      value={editingForm.notionDatabaseId ?? ""}
                      onChange={(e) =>
                        setEditingForm({ ...editingForm, notionDatabaseId: e.target.value })
                      }
                      placeholder="Notion Database ID or link"
                      className="w-full rounded-lg border border-[#d6d2c7] bg-white px-3 py-1.5 text-xs"
                    />
                    <input
                      type="password"
                      value={editingForm.notionApiKey ?? ""}
                      onChange={(e) =>
                        setEditingForm({ ...editingForm, notionApiKey: e.target.value })
                      }
                      placeholder={
                        editingForm.hasNotionKey
                          ? "Notion Integration Token (saved — enter to replace)"
                          : "Notion Integration Token (ntn_... or secret_...)"
                      }
                      className="w-full rounded-lg border border-[#d6d2c7] bg-white px-3 py-1.5 text-xs"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2.5 rounded-xl border border-[#e7e4dc] bg-[#faf9f6] p-3.5 text-xs text-[#36342f]">
                <p className="font-semibold text-[#171614]">Spam Protection &amp; AI Triage</p>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={editingForm.honeypotEnabled}
                    onChange={(e) =>
                      setEditingForm({ ...editingForm, honeypotEnabled: e.target.checked })
                    }
                    className="accent-[#171614]"
                  />
                  Honeypot
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={editingForm.turnstileEnabled}
                    onChange={(e) =>
                      setEditingForm({ ...editingForm, turnstileEnabled: e.target.checked })
                    }
                    className="accent-[#171614]"
                  />
                  Require a CAPTCHA (your page must include its widget)
                </label>
                {editingForm.turnstileEnabled && (
                  <select
                    aria-label="CAPTCHA provider"
                    value={editingForm.captchaProvider ?? "turnstile"}
                    onChange={(e) =>
                      setEditingForm({
                        ...editingForm,
                        captchaProvider: e.target.value as FormItem["captchaProvider"],
                        turnstileSecret: "",
                        hasTurnstileSecret: false,
                      })
                    }
                    className="w-full rounded-lg border border-[#d6d2c7] bg-white px-3 py-1.5 text-xs"
                  >
                    <option value="turnstile">Cloudflare Turnstile</option>
                    <option value="hcaptcha">hCaptcha</option>
                    <option value="recaptcha">Google reCAPTCHA v3</option>
                  </select>
                )}
                {editingForm.turnstileEnabled && (
                  <input
                    type="password"
                    value={editingForm.turnstileSecret ?? ""}
                    onChange={(e) =>
                      setEditingForm({ ...editingForm, turnstileSecret: e.target.value })
                    }
                    aria-label="CAPTCHA Secret Key"
                    placeholder={
                      editingForm.hasTurnstileSecret
                        ? "Secret Key (saved — enter to replace)"
                        : "Secret Key from your CAPTCHA provider"
                    }
                    className="w-full rounded-lg border border-[#d6d2c7] bg-white px-3 py-1.5 text-xs"
                  />
                )}
                <label
                  className={`flex items-center gap-2 ${
                    billing?.limits.aiTriage ? "text-[#36342f]" : "text-[#8c8980]"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={editingForm.aiTriageEnabled}
                    disabled={!billing?.limits.aiTriage && !editingForm.aiTriageEnabled}
                    onChange={(e) =>
                      setEditingForm({ ...editingForm, aiTriageEnabled: e.target.checked })
                    }
                    className="accent-[#171614]"
                  />
                  Gemini AI Triage (AI Lead plan and up)
                </label>
              </div>

              <FormDeliverySettings
                form={editingForm}
                limits={billing?.limits}
                onChange={(patch) => setEditingForm((prev) => (prev ? { ...prev, ...patch } : prev))}
              />

              <div className="space-y-2.5 rounded-xl border border-[#fde047] bg-[#fefce8] p-3.5">
                <p className="text-xs font-bold text-[#713f12]">
                  Agency White-Label Client Portal
                </p>
                <p className="text-[11px] text-[#5d5b55]">
                  Share a read-only magic-link inbox so your client sees leads with zero login.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      if (isLive && token.trim()) {
                        try {
                          const res = await generatePortalLinkRemote(apiUrl, token, editingForm.id);
                          setGeneratedPortalUrl(res.portalUrl);
                          showToast("Magic-link portal generated!");
                        } catch {
                          showToast("Could not generate a link. Client portals need the Agency plan.");
                        }
                      } else {
                        setGeneratedPortalUrl(
                          `${window.location.origin}/?portal=ptk_demo_${editingForm.id}`
                        );
                        showToast("Demo portal URL generated");
                      }
                    }}
                    className="gk-btn-dark !h-8 !px-3 !text-xs"
                  >
                    Generate Link
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (isLive && token.trim()) {
                        await revokePortalLinkRemote(apiUrl, token, editingForm.id).catch(() => null);
                      }
                      setGeneratedPortalUrl(null);
                      showToast("Client portal link revoked");
                    }}
                    className="gk-btn-line !h-8 !px-3 !text-xs"
                  >
                    Revoke
                  </button>
                </div>
                {generatedPortalUrl && (
                  <div className="flex items-center justify-between gap-2 rounded-lg border border-[#e7e4dc] bg-white px-2.5 py-1.5 text-[11px]">
                    <code className="truncate text-[#36342f]">{generatedPortalUrl}</code>
                    <button
                      type="button"
                      onClick={() => copyText(generatedPortalUrl, "portal-url")}
                      className="shrink-0 font-semibold text-[#171614] underline"
                    >
                      {copiedId === "portal-url" ? "Copied" : "Copy"}
                    </button>
                  </div>
                )}
              </div>
              </div>

              <div className="flex items-center justify-between border-t border-[#e7e4dc] pt-4 md:col-span-2">
                <button
                  type="button"
                  onClick={() => void handleDeleteForm(editingForm.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#fda4af] bg-[#fecdd3]/40 px-3 py-2 text-xs font-semibold text-[#881337] hover:bg-[#fecdd3]/70"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete Form
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingForm(null)}
                    className="gk-btn-line !h-9 !px-4 !text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="gk-btn-dark !h-9 !px-4 !text-xs"
                  >
                    Save Changes
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-lg bg-slate-950 px-4 py-2.5 text-sm font-medium text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
