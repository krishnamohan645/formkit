import { useState } from "react";

const STORAGE_KEY = "getformkit_cookie_consent";

export function CookieBanner({ onOpenPrivacy }: { onOpenPrivacy: () => void }) {
  const [choice, setChoice] = useState<string | null>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY);
    } catch {
      return "dismissed";
    }
  });

  if (choice) return null;

  const decide = (value: "accepted" | "rejected") => {
    try {
      localStorage.setItem(STORAGE_KEY, value);
    } catch {
      // ignore storage quota errors
    }
    setChoice(value);
  };

  return (
    <div className="gk-pop-in fixed bottom-4 left-4 right-4 z-40 mx-auto max-w-2xl rounded-2xl border border-[#e7e4dc] bg-white p-4 shadow-[0_20px_50px_-20px_rgba(23,22,20,0.28)] sm:flex sm:items-center sm:justify-between sm:gap-4">
      <p className="text-xs leading-relaxed text-[#36342f]">
        We use strictly necessary browser storage for sign-in sessions. No ad or cross-site tracking
        cookies.{" "}
        <button
          type="button"
          onClick={onOpenPrivacy}
          className="font-semibold text-[#171614] underline underline-offset-2"
        >
          Privacy Policy
        </button>
      </p>
      <div className="mt-3 flex shrink-0 items-center gap-2 sm:mt-0">
        <button
          type="button"
          onClick={() => decide("rejected")}
          className="gk-btn-line !h-8 !px-3 !text-xs"
        >
          Reject
        </button>
        <button
          type="button"
          onClick={() => decide("accepted")}
          className="gk-btn-dark !h-8 !px-3.5 !text-xs"
        >
          Accept
        </button>
      </div>
    </div>
  );
}
