import { useEffect, useState } from "react";
import { ArrowRight, X } from "lucide-react";

const DISMISS_KEY = "getformkit_signup_popup_dismissed";

interface SignupPopupProps {
  enabled: boolean;
  onStartFree: () => void;
}

export function SignupPopup({ enabled, onStartFree }: SignupPopupProps) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    try {
      if (localStorage.getItem(DISMISS_KEY)) return;
    } catch {
      return;
    }
    const timer = window.setTimeout(() => setOpen(true), 18_000);
    return () => window.clearTimeout(timer);
  }, [enabled]);

  if (!enabled || !open) return null;

  const dismiss = () => {
    try {
      localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // ignore
    }
    setOpen(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#171614]/45 p-4 backdrop-blur-[2px]">
      <div className="gk-pop-in relative w-full max-w-md rounded-2xl border border-[#e7e4dc] bg-white p-7 shadow-[0_30px_70px_-24px_rgba(23,22,20,0.4)]">
        <button
          type="button"
          onClick={dismiss}
          aria-label="Close popup"
          className="absolute right-4 top-4 rounded-lg p-1.5 text-[#8c8980] hover:bg-[#f3f1ec] hover:text-[#171614]"
        >
          <X className="h-4 w-4" />
        </button>

        <span className="inline-flex rounded-full border border-[#fde047] bg-[#fef08a]/80 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#713f12]">
          Free Forever Plan
        </span>
        <h2 className="mt-3 text-2xl font-bold tracking-[-0.03em] text-[#171614]">
          Launch your first form in{" "}
          <span className="gk-serif gk-hl gk-hl-butter">60 seconds.</span>
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#5d5b55]">
          Get 500 free submissions/mo, zero-CAPTCHA spam protection, 14-day analytics, CSV/JSON
          exports, and built-in remote MCP for AI agents. No credit card required.
        </p>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={() => {
              dismiss();
              onStartFree();
            }}
            className="gk-btn-dark flex-1"
          >
            Create Free Account
            <ArrowRight className="h-4 w-4" />
          </button>
          <button type="button" onClick={dismiss} className="gk-btn-line">
            Maybe later
          </button>
        </div>
      </div>
    </div>
  );
}
