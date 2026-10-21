"use client";

import { useAppState } from "./AppState";

const STATUS = { idle: "", saving: "Saving…", saved: "Saved", error: "Not saved" } as const;

export function AccountBar() {
  const { mode, userEmail, saveStatus, saveError, signOut } = useAppState();
  return (
    <div className="ml-auto flex items-center gap-3 text-xs text-muted">
      <span className={saveStatus === "error" ? "text-warn" : ""} title={saveError || undefined}>
        {STATUS[saveStatus]}
      </span>
      {mode === "local" ? (
        <span title="Supabase isn't configured, so everything is kept in this browser.">Saved in this browser</span>
      ) : (
        <>
          <span>{userEmail}</span>
          <button className="hover:text-ink" onClick={signOut}>
            Sign out
          </button>
        </>
      )}
    </div>
  );
}
