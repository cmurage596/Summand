"use client";

import { useSyncExternalStore } from "react";
import { applyTheme, currentTheme, DEFAULT_THEME, nextTheme, THEME_EVENT, THEMES, type ThemeId } from "@/lib/theme";

function subscribe(onChange: () => void) {
  window.addEventListener(THEME_EVENT, onChange);
  return () => window.removeEventListener(THEME_EVENT, onChange);
}

/** The theme in use, updated wherever it is changed. */
export function useTheme(): ThemeId {
  return useSyncExternalStore(subscribe, currentTheme, () => DEFAULT_THEME);
}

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
          <div className="flex items-center justify-between border-b-[3px] border-accent-2 bg-accent px-3 py-2 text-sm font-semibold text-white">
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

/** Header button: shows the next theme's colours and switches to it. */
export function ThemeToggle() {
  const nextId = nextTheme(useTheme());
  const next = THEMES.find((t) => t.id === nextId)!;
  return (
    <button
      type="button"
      data-theme={next.id}
      onClick={() => applyTheme(next.id)}
      title={`Change theme to ${next.name}`}
      className="flex items-center gap-2 rounded-full border border-line bg-surface py-1 pr-3 pl-1.5 text-xs font-medium text-ink hover:border-accent"
    >
      <span className="flex overflow-hidden rounded-full border border-line" aria-hidden="true">
        <span className="h-4 w-2 bg-accent" />
        <span className="h-4 w-2 bg-accent-2" />
      </span>
      {next.name} theme
    </button>
  );
}
