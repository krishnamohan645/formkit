import { useEffect, useState } from "react";
import { createApiKeyRemote, fetchApiKeys, revokeApiKeyRemote } from "../api.js";
import type { ApiKeyItem } from "../types.js";

interface ApiKeysCardProps {
  apiUrl: string;
  token: string;
  isLive: boolean;
  onToast: (message: string) => void;
}

export function ApiKeysCard({ apiUrl, token, isLive, onToast }: ApiKeysCardProps) {
  const [keys, setKeys] = useState<ApiKeyItem[]>([]);
  const [name, setName] = useState("");
  const [createdKey, setCreatedKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const canManage = isLive && Boolean(token.trim());

  useEffect(() => {
    if (!canManage) return;
    let cancelled = false;
    fetchApiKeys(apiUrl, token)
      .then((rows) => {
        if (!cancelled) setKeys(rows);
      })
      .catch(() => {
        if (!cancelled) setKeys([]);
      });
    return () => {
      cancelled = true;
    };
  }, [apiUrl, token, canManage]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      const res = await createApiKeyRemote(apiUrl, token, name.trim());
      setCreatedKey(res.apiKey);
      setCopied(false);
      setName("");
      setKeys(await fetchApiKeys(apiUrl, token).catch(() => keys));
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Failed to create API key");
    }
  };

  const handleRevoke = async (key: ApiKeyItem) => {
    if (!window.confirm(`Revoke "${key.name}"? Any tool using it stops working immediately.`)) return;
    try {
      await revokeApiKeyRemote(apiUrl, token, key.id);
      setKeys((prev) => prev.filter((k) => k.id !== key.id));
      onToast("API key revoked");
    } catch {
      onToast("Failed to revoke API key");
    }
  };

  return (
    <div className="space-y-4 rounded-xl border border-[#e7e4dc] bg-white p-6 lg:col-span-2">
      <div>
        <h3 className="text-base font-bold text-[#171614]">API Keys</h3>
        <p className="mt-1 text-xs text-[#5d5b55]">
          Used by Claude, Cursor, OpenAI and the REST API. Create one key per tool so you can revoke
          them separately. A key can read and change everything in this workspace.
        </p>
      </div>
      {canManage ? (
        <form onSubmit={handleCreate} className="flex flex-wrap gap-2">
          <input
            required
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-label="API key name"
            placeholder="Key name, e.g. Claude Code"
            className="min-w-[220px] flex-1 rounded-lg border border-[#d6d2c7] bg-[#faf9f6] px-3 py-2 text-sm outline-none focus:border-[#171614] focus:bg-white"
          />
          <button type="submit" className="gk-btn-dark !h-9 !px-4 !text-xs">
            Create key
          </button>
        </form>
      ) : (
        <p className="text-xs text-[#5d5b55]">Sign in to create API keys.</p>
      )}
      {createdKey && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#86efac] bg-[#bbf7d0]/40 px-3 py-2 text-xs text-[#14532d]">
          <span className="min-w-0">
            Copy this now, it is shown only once:{" "}
            <code className="break-all font-mono">{createdKey}</code>
          </span>
          <button
            type="button"
            onClick={async () => {
              await navigator.clipboard.writeText(createdKey);
              setCopied(true);
            }}
            className="shrink-0 font-semibold underline underline-offset-2"
          >
            {copied ? "Copied" : "Copy key"}
          </button>
        </div>
      )}
      {keys.length > 0 && (
        <ul className="divide-y divide-[#e7e4dc] rounded-lg border border-[#e7e4dc]">
          {keys.map((k) => (
            <li key={k.id} className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
              <span className="font-medium text-[#171614]">
                {k.name} <code className="ml-1 text-[#8c8980]">{k.keyPrefix}…</code>
              </span>
              <span className="flex items-center gap-3 text-[#5d5b55]">
                {k.lastUsedAt ? `Last used ${k.lastUsedAt.slice(0, 10)}` : "Never used"}
                <button
                  type="button"
                  onClick={() => void handleRevoke(k)}
                  className="font-semibold text-[#881337] hover:underline"
                >
                  Revoke
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
