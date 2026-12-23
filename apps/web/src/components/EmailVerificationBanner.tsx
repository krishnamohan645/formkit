import { useEffect, useState } from "react";
import { fetchEmailVerified, resendVerificationRemote } from "../api.js";

interface EmailVerificationBannerProps {
  apiUrl: string;
  token: string;
  isLive: boolean;
  onToast: (message: string) => void;
}

export function EmailVerificationBanner({ apiUrl, token, isLive, onToast }: EmailVerificationBannerProps) {
  const [needsVerification, setNeedsVerification] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!isLive || !token.trim()) {
      setNeedsVerification(false);
      return;
    }
    let cancelled = false;
    const check = () =>
      fetchEmailVerified(apiUrl, token)
        .then((verified) => {
          if (!cancelled) setNeedsVerification(!verified);
        })
        .catch(() => undefined);
    void check();
    // Clears the banner when the user comes back from the tab where they verified
    window.addEventListener("focus", check);
    return () => {
      cancelled = true;
      window.removeEventListener("focus", check);
    };
  }, [apiUrl, token, isLive]);

  if (!needsVerification) return null;

  const handleResend = async () => {
    setSending(true);
    try {
      await resendVerificationRemote(apiUrl, token);
      onToast("Verification email sent. Check your inbox and spam folder.");
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Could not send the email");
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      role="status"
      className="gk-row flex flex-wrap items-center justify-between gap-3 bg-[#fefce8] px-5 py-3 text-xs text-[#713f12]"
    >
      <span>
        <strong>Verify your email address.</strong> You need this to join workspaces you are invited to.
      </span>
      <button
        type="button"
        disabled={sending}
        onClick={() => void handleResend()}
        className="font-semibold underline underline-offset-2 disabled:opacity-60"
      >
        {sending ? "Sending…" : "Send verification email"}
      </button>
    </div>
  );
}
