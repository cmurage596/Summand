// Colour themes. The colours themselves live in app/globals.css under [data-theme="<id>"].

export const THEMES = [
  { id: "lamu", name: "Lamu", description: "Indian Ocean blue, seafoam and coral on shell white." },
  { id: "vinyl", name: "Vinyl", description: "Oxblood, mustard and olive on cream, like an old LP sleeve." },
] as const;

export type ThemeId = (typeof THEMES)[number]["id"];

export const DEFAULT_THEME: ThemeId = "lamu";

/** Kept per browser, like the GitHub token. */
export const THEME_KEY = "quotient:theme";

/** Fired on window whenever the theme changes, so every control showing it stays in step. */
export const THEME_EVENT = "quotient:themechange";

export function isThemeId(value: unknown): value is ThemeId {
  return THEMES.some((t) => t.id === value);
}

/**
 * Runs in <head> before the page paints, so a saved theme never flashes the default first.
 * Plain ES5 with no imports, since it is inlined as a string.
 */
export const THEME_SCRIPT = `try{var t=localStorage.getItem(${JSON.stringify(THEME_KEY)});if(${JSON.stringify(THEMES.map((t) => t.id))}.indexOf(t)>-1)document.documentElement.dataset.theme=t}catch(e){}`;

/** The theme on the page right now (set by the head script or by applyTheme). */
export function currentTheme(): ThemeId {
  const t = document.documentElement.dataset.theme;
  return isThemeId(t) ? t : DEFAULT_THEME;
}

/** The theme after `id` in THEMES, wrapping round. */
export function nextTheme(id: ThemeId): ThemeId {
  const i = THEMES.findIndex((t) => t.id === id);
  return THEMES[(i + 1) % THEMES.length].id;
}

export function applyTheme(id: ThemeId): void {
  document.documentElement.dataset.theme = id;
  try {
    localStorage.setItem(THEME_KEY, id);
  } catch {
    // Storage can be unavailable (private mode); the theme still applies for this visit.
  }
  window.dispatchEvent(new Event(THEME_EVENT));
}
