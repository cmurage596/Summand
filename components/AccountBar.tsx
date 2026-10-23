"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { applyMode, applyTheme, MODES, THEMES } from "@/lib/theme";
import { useAppState } from "./AppState";
import { MODE_ICONS, useMode, useTheme } from "./ThemePicker";

const STATUS = { idle: "", saving: "Saving…", saved: "Saved", error: "Not saved" } as const;

const itemClass = "flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-ink hover:bg-accent-soft focus:bg-accent-soft focus:outline-none";

/** Save status, then a round avatar with your initial that opens the account menu. */
export function AccountBar() {
  const { mode, userEmail, profile, saveStatus, saveError, signOut } = useAppState();
  const theme = useTheme();
  const colourMode = useMode();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);

  const name = profile.name.trim();
  const initial = (name || userEmail || "").trim().charAt(0).toUpperCase();
  const close = () => setOpen(false);

  useEffect(() => {
    if (!open) return;
    const items = () => [...(menu.current?.querySelectorAll<HTMLElement>('[role^="menuitem"]') ?? [])];
    items()[0]?.focus();
    function onPointer(e: PointerEvent) {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      } else if (e.key === "Tab") {
        // Let focus move on, out of the menu.
        setOpen(false);
      } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const list = items();
        const i = list.indexOf(document.activeElement as HTMLElement);
        list[(i + (e.key === "ArrowDown" ? 1 : -1) + list.length) % list.length]?.focus();
      }
    }
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={root} className="relative ml-auto flex items-center gap-3 text-xs text-muted">
      <span className={saveStatus === "error" ? "text-warn" : ""} title={saveError || undefined}>
        {STATUS[saveStatus]}
      </span>
      <button
        ref={button}
        type="button"
        aria-label="Account menu"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="grid h-9 w-9 place-items-center rounded-full bg-accent text-sm font-semibold text-on-accent ring-2 ring-accent-2 ring-offset-2 ring-offset-surface hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
      >
        {initial || (
          <svg viewBox="0 0 20 20" className="h-4 w-4" fill="currentColor" aria-hidden="true">
            <path d="M10 10a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 14 0H3Z" />
          </svg>
        )}
      </button>

      {open && (
        <div
          ref={menu}
          role="menu"
          aria-label="Account"
          className="absolute top-full right-0 z-20 mt-2 w-64 rounded-lg border border-line bg-surface p-1 shadow-lg"
        >
          <div className="border-b border-line px-3 pt-2 pb-3">
            <p className="truncate text-sm font-semibold text-ink">{name || "Your account"}</p>
            <p className="truncate text-xs text-muted">
              {mode === "local" ? "Saved in this browser" : userEmail}
            </p>
          </div>

          <div className="py-1">
            <Link href="/settings" role="menuitem" className={itemClass} onClick={close}>
              Settings
            </Link>
            <Link href="/documents" role="menuitem" className={itemClass} onClick={close}>
              History
              <span className="ml-auto text-xs text-muted">Quotes &amp; invoices</span>
            </Link>
          </div>

          <div className="border-t border-line py-1" role="group" aria-label="Theme">
            <p className="px-3 pt-1 pb-1 text-[11px] font-semibold tracking-wide text-muted uppercase">Theme</p>
            {THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                role="menuitemradio"
                aria-checked={theme === t.id}
                onClick={() => applyTheme(t.id)}
                className={itemClass}
              >
                <span data-theme={t.id} className="flex overflow-hidden rounded-full border border-line" aria-hidden="true">
                  <span className="h-4 w-2 bg-accent" />
                  <span className="h-4 w-2 bg-accent-2" />
                </span>
                {t.name}
                {theme === t.id && <span className="ml-auto text-accent" aria-hidden="true">✓</span>}
              </button>
            ))}
            <div className="mx-2 mt-1 mb-1 flex gap-1 rounded-md bg-canvas p-1" role="group" aria-label="Light or dark">
              {MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={colourMode === m.id}
                  onClick={() => applyMode(m.id)}
                  className={`flex flex-1 items-center justify-center gap-1 rounded px-2 py-1.5 text-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${colourMode === m.id ? "bg-surface font-medium text-accent shadow-sm" : "text-muted hover:text-ink"}`}
                >
                  {MODE_ICONS[m.id]}
                  {m.name}
                </button>
              ))}
            </div>
          </div>

          {mode === "cloud" && (
            <div className="border-t border-line py-1">
              <button
                type="button"
                role="menuitem"
                className={itemClass}
                onClick={() => {
                  close();
                  signOut();
                }}
              >
                Sign out
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
