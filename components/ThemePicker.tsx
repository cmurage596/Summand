"use client";

import { useEffect, useState } from "react";
import { applyTheme, DEFAULT_THEME, savedTheme, THEMES, type ThemeId } from "@/lib/theme";

/** Each option is drawn inside its own data-theme, so it previews that theme's real colours. */
export function ThemePicker() {
  const [current, setCurrent] = useState<ThemeId>(DEFAULT_THEME);
  useEffect(() => setCurrent(savedTheme()), []);

  function pick(id: ThemeId) {
    applyTheme(id);
    setCurrent(id);
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {THEMES.map((t) => (
        <button
          key={t.id}
          type="button"
          data-theme={t.id}
          aria-pressed={current === t.id}
          onClick={() => pick(t.id)}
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
