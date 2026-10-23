// Colour themes and light/dark mode. The colours themselves live in app/globals.css under [data-theme="<id>"].

export const THEMES = [
  { id: "lamu", name: "Lamu", description: "Indian Ocean blue, seafoam and coral on shell white." },
  { id: "vinyl", name: "Vinyl", description: "Oxblood, mustard and olive on cream, like an old LP sleeve." },
] as const;

export type ThemeId = (typeof THEMES)[number]["id"];

export const DEFAULT_THEME: ThemeId = "lamu";

/** Each theme has a light and a dark version; "auto" follows the phone or computer setting. */
export const MODES = [
  { id: "light", name: "Light" },
  { id: "dark", name: "Dark" },
  { id: "auto", name: "Auto" },
] as const;

export type ModeId = (typeof MODES)[number]["id"];

export const DEFAULT_MODE: ModeId = "auto";

/** Kept per browser, like the GitHub token. */
export const THEME_KEY = "quotient:theme";
export const MODE_KEY = "quotient:mode";

/** Fired on window whenever the theme or mode changes, so every control showing it stays in step. */
export const THEME_EVENT = "quotient:themechange";

const DARK_QUERY = "(prefers-color-scheme: dark)";

export function isThemeId(value: unknown): value is ThemeId {
  return THEMES.some((t) => t.id === value);
}

export function isModeId(value: unknown): value is ModeId {
  return MODES.some((m) => m.id === value);
}

/**
 * Runs in <head> before the page paints, so a saved theme never flashes the default first.
 * Sets data-theme, data-mode-pref (the choice) and data-mode (light or dark, what the CSS reads),
 * and keeps data-mode in step with the device while the choice is "auto".
 * Plain ES5 with no imports, since it is inlined as a string.
 */
export const THEME_SCRIPT = `try{(function(){var d=document.documentElement,q=matchMedia(${JSON.stringify(DARK_QUERY)});function get(k){try{return localStorage.getItem(k)}catch(e){return null}}var t=get(${JSON.stringify(THEME_KEY)}),m=get(${JSON.stringify(MODE_KEY)});if(${JSON.stringify(THEMES.map((t) => t.id))}.indexOf(t)>-1)d.dataset.theme=t;d.dataset.modePref=${JSON.stringify(MODES.map((m) => m.id))}.indexOf(m)>-1?m:${JSON.stringify(DEFAULT_MODE)};function apply(){var p=d.dataset.modePref;d.dataset.mode=p=="auto"?(q.matches?"dark":"light"):p}apply();q.addEventListener("change",apply)})()}catch(e){}`;

/** The theme on the page right now (set by the head script or by applyTheme). */
export function currentTheme(): ThemeId {
  const t = document.documentElement.dataset.theme;
  return isThemeId(t) ? t : DEFAULT_THEME;
}

/** The mode chosen (light, dark or auto), not what auto resolved to. */
export function currentMode(): ModeId {
  const m = document.documentElement.dataset.modePref;
  return isModeId(m) ? m : DEFAULT_MODE;
}

function save(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Storage can be unavailable (private mode); the choice still applies for this visit.
  }
}

export function applyTheme(id: ThemeId): void {
  document.documentElement.dataset.theme = id;
  save(THEME_KEY, id);
  window.dispatchEvent(new Event(THEME_EVENT));
}

export function applyMode(id: ModeId): void {
  const root = document.documentElement;
  root.dataset.modePref = id;
  root.dataset.mode = id === "auto" ? (matchMedia(DARK_QUERY).matches ? "dark" : "light") : id;
  save(MODE_KEY, id);
  window.dispatchEvent(new Event(THEME_EVENT));
}
