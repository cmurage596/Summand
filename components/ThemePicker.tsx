"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import {
  applyMode,
  applyTheme,
  currentMode,
  currentTheme,
  DEFAULT_MODE,
  DEFAULT_THEME,
  MODES,
  THEME_EVENT,
  THEMES,
  type ModeId,
  type ThemeId,
} from "@/lib/theme";

function subscribe(onChange: () => void) {
  window.addEventListener(THEME_EVENT, onChange);
  return () => window.removeEventListener(THEME_EVENT, onChange);
}

/** The theme in use, updated wherever it is changed. */
export function useTheme(): ThemeId {
  return useSyncExternalStore(subscribe, currentTheme, () => DEFAULT_THEME);
}

/** The mode chosen: light, dark or auto. */
export function useMode(): ModeId {
  return useSyncExternalStore(subscribe, currentMode, () => DEFAULT_MODE);
}

const icon = (path: ReactNode) => (
  <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
    {path}
  </svg>
);

export const MODE_ICONS: Record<ModeId, ReactNode> = {
  light: icon(
    <>
      <circle cx="10" cy="10" r="3.5" />
      <path d="M10 2v1.5M10 16.5V18M2 10h1.5M16.5 10H18M4.3 4.3l1.1 1.1M14.6 14.6l1.1 1.1M4.3 15.7l1.1-1.1M14.6 5.4l1.1-1.1" />
    </>,
  ),
  dark: icon(<path d="M16.5 12.2A7 7 0 0 1 7.8 3.5a7 7 0 1 0 8.7 8.7Z" />),
  auto: icon(
    <>
      <circle cx="10" cy="10" r="7" />
      <path d="M10 3a7 7 0 0 1 0 14Z" fill="currentColor" />
    </>,
  ),
};

/** Each option is drawn inside its own data-theme, so it previews that theme's real colours. */
export function ThemePicker() {
  const current = useTheme();
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {THEMES.map((t) => (
        <button
          key={t.id}
          type="button"
          data-theme={t.id}
          aria-pressed={current === t.id}
          onClick={() => applyTheme(t.id)}
          className={`overflow-hidden rounded-lg border bg-canvas text-left text-ink ${current === t.id ? "border-accent ring-2 ring-accent" : "border-line hover:border-accent"}`}
        >
          <div className="flex items-center justify-between border-b-[3px] border-accent-2 bg-accent px-3 py-2 text-sm font-semibold text-on-accent">
            {t.name}
            {current === t.id && <span className="text-xs font-normal">In use</span>}
          </div>
          <div className="space-y-2 p-3">
            <div className="flex gap-1.5" aria-hidden="true">
              {["bg-accent", "bg-accent-2", "bg-accent-3", "bg-ink", "bg-surface"].map((c) => (
                <span key={c} className={`h-6 flex-1 rounded border border-line ${c}`} />
              ))}
            </div>
            <p className="text-xs text-muted">{t.description}</p>
          </div>
        </button>
      ))}
    </div>
  );
}

export function ModePicker() {
  const current = useMode();
  return (
    <div className="inline-flex rounded-lg border border-line bg-canvas p-1" role="group" aria-label="Light or dark">
      {MODES.map((m) => (
        <button
          key={m.id}
          type="button"
          aria-pressed={current === m.id}
          onClick={() => applyMode(m.id)}
          className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm ${current === m.id ? "bg-surface font-medium text-accent shadow-sm" : "text-muted hover:text-ink"}`}
        >
          {MODE_ICONS[m.id]}
          {m.name}
        </button>
      ))}
    </div>
  );
}
