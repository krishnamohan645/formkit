import { useEffect, useState } from "react";
import { fetchWorkspaces, switchWorkspaceRemote, type WorkspaceOption } from "../api.js";

interface WorkspaceSwitcherProps {
  apiUrl: string;
  token: string;
  isLive: boolean;
  onToast: (message: string) => void;
}

/** Shown only to people who belong to more than one workspace. */
export function WorkspaceSwitcher({ apiUrl, token, isLive, onToast }: WorkspaceSwitcherProps) {
  const [workspaces, setWorkspaces] = useState<WorkspaceOption[]>([]);

  useEffect(() => {
    if (!isLive || !token.trim()) return;
    fetchWorkspaces(apiUrl, token)
      .then(setWorkspaces)
      .catch(() => setWorkspaces([]));
  }, [apiUrl, token, isLive]);

  if (workspaces.length < 2) return null;

  return (
    <div className="rounded-xl border border-[#e7e4dc] bg-white p-6 lg:col-span-2">
      <label htmlFor="workspace-switcher" className="text-base font-bold text-[#171614]">
        Workspace
      </label>
      <p className="mt-1 text-xs text-[#5d5b55]">
        Switch between your own workspace and the ones you were invited to.
      </p>
      <select
        id="workspace-switcher"
        value={workspaces.find((w) => w.active)?.id ?? ""}
        onChange={async (e) => {
          try {
            await switchWorkspaceRemote(apiUrl, token, e.target.value);
            window.location.reload();
          } catch (err) {
            onToast(err instanceof Error ? err.message : "Could not switch workspace");
          }
        }}
        className="mt-3 w-full max-w-md rounded-lg border border-[#d6d2c7] bg-[#faf9f6] px-3 py-2 text-sm"
      >
        {workspaces.map((w) => (
          <option key={w.id} value={w.id}>
            {w.name} ({w.role})
          </option>
        ))}
      </select>
    </div>
  );
}
