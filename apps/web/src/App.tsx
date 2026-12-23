import { useEffect, useState } from "react";
import { ArrowRight, Layers, Menu, X } from "lucide-react";
import { LandingView } from "./components/LandingView.js";
import { FeaturesView, type FeatureSlug } from "./components/FeaturesView.js";
import { IntegrationsView } from "./components/IntegrationsView.js";
import { PricingView } from "./components/PricingView.js";
import { BLOG_POSTS, BlogView } from "./components/BlogView.js";
import { DashboardView } from "./components/DashboardView.js";
import { DocsView } from "./components/DocsView.js";
import { MigrateView } from "./components/MigrateView.js";
import { CompareView } from "./components/CompareView.js";
import { ClientPortalView } from "./components/ClientPortalView.js";
import { HostedFormView } from "./components/HostedFormView.js";
import { LegalView, type LegalDoc } from "./components/LegalView.js";
import { CookieBanner } from "./components/CookieBanner.js";
import { SignupPopup } from "./components/SignupPopup.js";
import { SIGNUPS_OPEN } from "@getformkit/shared";
import { loadApiConfig, resetPasswordRemote, saveApiConfig } from "./api.js";

type Route = "landing" | "features" | "integrations" | "pricing" | "blog" | "migrate" | "compare" | "docs" | "dashboard" | LegalDoc;

const VALID_ROUTES = new Set<Route>([
  "landing",
  "features",
  "integrations",
  "pricing",
  "blog",
  "migrate",
  "compare",
  "docs",
  "dashboard",
  "terms",
  "privacy",
  "abuse",
]);

function readRouteFromPath(): Route {
  const clean = window.location.pathname.replace(/^\/+|\/+$/g, "").toLowerCase();
  if (!clean) return "landing";
  if (VALID_ROUTES.has(clean as Route)) return clean as Route;
  return "landing";
}

function pathForRoute(r: Route): string {
  return r === "landing" ? "/" : `/${r}`;
}

export function App() {
  const params = new URLSearchParams(window.location.search);
  const portalToken = params.get("portal");
  const hostedFormKey = params.get("form");
  const resetToken = params.get("reset");
  const oauthSession = params.get("session");
  const oauthEmail = params.get("email") || "";

  const hasSession = Boolean(loadApiConfig().apiKey.trim());
  const [route, setRoute] = useState<Route>(() =>
    oauthSession ? "dashboard" : readRouteFromPath()
  );
  const [featureSlug, setFeatureSlug] = useState<FeatureSlug>("forms-pages");
  const [blogSlug, setBlogSlug] = useState<string | null>(null);
  const [docsBlock, setDocsBlock] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [resetMsg, setResetMsg] = useState<string | null>(null);

  useEffect(() => {
    const onPopState = () => setRoute(readRouteFromPath());
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    if (oauthSession) {
      const cfg = loadApiConfig();
      saveApiConfig(cfg.apiUrl, oauthSession, oauthEmail);
      window.history.replaceState({}, "", "/dashboard");
    }
  }, [oauthSession, oauthEmail]);

  const navigate = (next: Route) => {
    setRoute(next);
    setDocsBlock(null);
    setMenuOpen(false);
    const nextPath = pathForRoute(next);
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, "", nextPath);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (portalToken) return <ClientPortalView token={portalToken} />;
  if (hostedFormKey) return <HostedFormView accessKey={hostedFormKey} />;

  if (resetToken) {
    const cfg = loadApiConfig();
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-[#faf9f6] px-6">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              const res = await resetPasswordRemote(cfg.apiUrl, resetToken, newPassword);
              setResetMsg(res.message || "Password updated! Redirecting...");
              setTimeout(() => {
                window.history.replaceState({}, "", window.location.pathname);
                setRoute("dashboard");
              }, 1200);
            } catch (err) {
              setResetMsg(err instanceof Error ? err.message : "Reset failed");
            }
          }}
          className="w-full max-w-md space-y-4 rounded-2xl border border-[#e7e4dc] bg-white p-8 shadow-sm"
        >
          <h1 className="text-2xl font-bold text-[#171614]">Set new password</h1>
          <input
            type="password"
            required
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Minimum 8 characters"
            className="w-full rounded-lg border border-[#d6d2c7] px-4 py-2.5 text-sm outline-none focus:border-[#171614]"
          />
          <button type="submit" className="gk-btn-dark w-full">
            Update Password
          </button>
          {resetMsg && <p className="text-xs font-medium text-[#5d5b55]">{resetMsg}</p>}
        </form>
      </div>
    );
  }

  const navItems: Array<[Route, string]> = [
    ["features", "Features"],
    ["integrations", "Integrations"],
    ["pricing", "Pricing"],
    ["migrate", "Migrate"],
    ["compare", "Compare"],
    ["docs", "Docs"],
  ];

  const isWorkspaceShell = route === "dashboard" && (hasSession || Boolean(oauthSession));

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[#faf9f6] text-[#171614]">
      {/* Announcement Bar (public site only) */}
      {!isWorkspaceShell && (
        <div className="flex flex-wrap items-center justify-center gap-2 bg-[#171614] px-4 py-2 text-center text-xs text-[#f6f4ef]">
          <span>
            <strong>GetFormKit 1.0</strong> — Better than Web3Forms, Formspree, Tally &amp; Typeform.
          </span>
          <button
            type="button"
            onClick={() => navigate("compare")}
            className="border-b border-[#fef08a]/60 font-semibold text-[#fef08a] hover:text-white"
          >
            Compare 8 tools →
          </button>
        </div>
      )}

      {/* Navbar: dedicated Admin/Workspace bar when signed in, marketing bar on public site */}
      <header className="sticky top-0 z-40 border-b border-[#e7e4dc] bg-[#faf9f6]/95 backdrop-blur-md">
        <div className="mx-auto flex h-[60px] max-w-[1180px] items-center justify-between px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate(isWorkspaceShell ? "dashboard" : "landing")}
              className="group flex items-center gap-2.5 text-[17px] font-bold tracking-[-0.025em] text-[#171614]"
            >
              <span className="flex h-7 w-7 -rotate-3 items-center justify-center rounded-lg bg-[#171614] text-[#fef08a] transition group-hover:rotate-3">
                <Layers className="h-4 w-4" strokeWidth={1.8} />
              </span>
              GetFormKit
            </button>
            {isWorkspaceShell && (
              <span className="rounded-full border border-[#e7e4dc] bg-white px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5d5b55]">
                Workspace Console
              </span>
            )}
          </div>

          {!isWorkspaceShell ? (
            <nav className="hidden items-center gap-1 md:flex">
              {navItems.map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => navigate(key)}
                  className={`rounded-full px-4 py-1.5 text-[13.5px] font-medium transition ${
                    route === key
                      ? "bg-[#f3f1ec] font-semibold text-[#171614]"
                      : "text-[#5d5b55] hover:bg-[#f3f1ec] hover:text-[#171614]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </nav>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <button
                type="button"
                onClick={() => navigate("docs")}
                className="rounded-full px-3.5 py-1.5 text-xs font-semibold text-[#5d5b55] hover:bg-[#f3f1ec] hover:text-[#171614]"
              >
                API Docs
              </button>
              <button
                type="button"
                onClick={() => navigate("landing")}
                className="rounded-full border border-[#e7e4dc] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#171614] hover:border-[#171614]"
              >
                Public Site ↗
              </button>
            </div>
          )}

          <div className="flex items-center gap-2">
            {!isWorkspaceShell && (
              <>
                <button
                  type="button"
                  onClick={() => navigate("dashboard")}
                  className="gk-btn-dark !h-9 !rounded-lg !px-4 !text-[13px]"
                >
                  {hasSession || oauthSession ? "Dashboard" : "Sign in"}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setMenuOpen((o) => !o)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#d6d2c7] bg-white md:hidden"
                  aria-label="Menu"
                >
                  {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
                </button>
              </>
            )}
          </div>
        </div>

        {menuOpen && !isWorkspaceShell && (
          <div className="border-t border-[#e7e4dc] bg-white px-6 py-4 md:hidden">
            <div className="flex flex-col gap-2">
              {navItems.map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => navigate(key)}
                  className="rounded-lg px-3 py-2 text-left text-sm font-semibold text-[#171614] hover:bg-[#f3f1ec]"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        {route === "landing" && (
          <LandingView
            onOpenDashboard={() => navigate("dashboard")}
            onOpenCompare={() => navigate("compare")}
            onOpenMigrate={() => navigate("migrate")}
            onOpenIntegrations={() => navigate("integrations")}
            onOpenFeaturePage={(slug) => {
              setFeatureSlug(slug);
              navigate("features");
            }}
          />
        )}
        {route === "integrations" && (
          <div className="gk-shell">
            <IntegrationsView
              onOpenDashboard={() => navigate("dashboard")}
              onOpenDocs={(blockId) => {
                navigate("docs");
                setDocsBlock(blockId);
              }}
            />
          </div>
        )}
        {route === "pricing" && (
          <div className="gk-shell">
            <PricingView
              onOpenDashboard={() => navigate("dashboard")}
              onOpenCompare={() => navigate("compare")}
            />
          </div>
        )}
        {route === "blog" && (
          <div className="gk-shell">
            <BlogView
              initialSlug={blogSlug}
              onOpenDashboard={() => navigate("dashboard")}
            />
          </div>
        )}
        {route === "features" && (
          <div className="gk-shell">
            <FeaturesView
              initialSlug={featureSlug}
              onOpenDashboard={() => navigate("dashboard")}
              onOpenCompare={() => navigate("compare")}
            />
          </div>
        )}
        {route === "migrate" && (
          <div className="gk-shell">
            <MigrateView />
          </div>
        )}
        {route === "compare" && (
          <div className="gk-shell">
            <CompareView />
          </div>
        )}
        {route === "docs" && (
          <div className="gk-shell">
            <DocsView initialBlockId={docsBlock} />
          </div>
        )}
        {route === "dashboard" && <DashboardView />}
        {(route === "terms" || route === "privacy" || route === "abuse") && (
          <div className="gk-shell">
            <LegalView doc={route} />
          </div>
        )}
      </main>

      {!isWorkspaceShell && (
      <footer className="border-t border-[#e7e4dc] bg-white">
        {/* Top Guides (SEO / AEO) */}
        <div className="mx-auto max-w-[1180px] border-x border-b border-[#e7e4dc] bg-[#faf9f6] px-8 py-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-[#5d5b55]">
              Top Guides &amp; Blog
            </p>
            <button
              type="button"
              onClick={() => {
                setBlogSlug(null);
                navigate("blog");
              }}
              className="text-xs font-semibold text-[#171614] underline underline-offset-4"
            >
              View all {BLOG_POSTS.length} guides →
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {BLOG_POSTS.slice(0, 6).map((post) => (
              <button
                key={post.slug}
                type="button"
                onClick={() => {
                  setBlogSlug(post.slug);
                  navigate("blog");
                }}
                className="flex items-start gap-2.5 rounded-lg border border-transparent p-2 text-left transition hover:border-[#e7e4dc] hover:bg-white"
              >
                <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${post.dot}`} />
                <span className="text-xs font-medium leading-snug text-[#36342f] hover:text-[#171614]">
                  {post.title}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="mx-auto flex max-w-[1180px] flex-wrap items-center justify-between gap-4 border-x border-[#e7e4dc] px-8 py-8 text-xs text-[#5d5b55]">
          <span>
            © {new Date().getFullYear()} <strong className="text-[#171614]">GetFormKit</strong> — A{" "}
            <a
              href="https://venizor.com"
              target="_blank"
              rel="noreferrer"
              className="border-b border-[#d6d2c7] font-semibold text-[#171614] hover:border-[#171614]"
            >
              Venizor
            </a>{" "}
            product
          </span>
          <div className="flex flex-wrap items-center gap-5 font-medium">
            <button type="button" onClick={() => navigate("features")} className="hover:text-[#171614]">
              Features
            </button>
            <button type="button" onClick={() => navigate("integrations")} className="hover:text-[#171614]">
              Integrations
            </button>
            <button type="button" onClick={() => navigate("pricing")} className="hover:text-[#171614]">
              Pricing
            </button>
            <button
              type="button"
              onClick={() => {
                setBlogSlug(null);
                navigate("blog");
              }}
              className="hover:text-[#171614]"
            >
              Blog
            </button>
            <button type="button" onClick={() => navigate("migrate")} className="hover:text-[#171614]">
              Migrate
            </button>
            <button type="button" onClick={() => navigate("compare")} className="hover:text-[#171614]">
              Compare 8 Tools
            </button>
            <button type="button" onClick={() => navigate("terms")} className="hover:text-[#171614]">
              Terms
            </button>
            <button type="button" onClick={() => navigate("privacy")} className="hover:text-[#171614]">
              Privacy
            </button>
            <button type="button" onClick={() => navigate("abuse")} className="hover:text-[#171614]">
              Anti-Abuse
            </button>
            <a href="mailto:abuse@getformkit.com" className="text-[#171614] underline underline-offset-2">
              abuse@getformkit.com
            </a>
          </div>
        </div>
      </footer>
      )}

      {!isWorkspaceShell && (
        <>
          <CookieBanner onOpenPrivacy={() => navigate("privacy")} />
          <SignupPopup
            enabled={
              SIGNUPS_OPEN &&
              !(hasSession || Boolean(oauthSession)) &&
              route !== "dashboard" &&
              route !== "docs" &&
              route !== "terms" &&
              route !== "privacy" &&
              route !== "abuse"
            }
            onStartFree={() => navigate("dashboard")}
          />
        </>
      )}
    </div>
  );
}
