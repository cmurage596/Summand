import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DEFAULT_MODE, DEFAULT_THEME, isModeId, isThemeId, MODE_KEY, THEME_KEY, THEME_SCRIPT, THEMES } from "./theme";

const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");

/** Every rule in globals.css that sets theme colours, as [selector, colour names]. */
const colourBlocks = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
  .map(([, selector, body]) => [
    selector.replace(/\/\*[\s\S]*?\*\//g, "").trim(),
    [...body.matchAll(/(--q-[\w-]+):/g)].map((m) => m[1]).sort(),
  ] as const)
  .filter(([, names]) => names.length > 0);

describe("themes", () => {
  it("defines a light and a dark version of every theme", () => {
    for (const t of THEMES) {
      const selectors = colourBlocks.map(([s]) => s).filter((s) => s.includes(`[data-theme="${t.id}"]`));
      expect(selectors.some((s) => !s.includes('data-mode="dark"')), t.id).toBe(true);
      expect(selectors.some((s) => s.includes('data-mode="dark"')), t.id).toBe(true);
    }
  });

  it("gives every version the same set of colours", () => {
    const expected = colourBlocks[0][1];
    expect(expected).toContain("--q-on-accent");
    for (const [selector, names] of colourBlocks) expect(names, selector).toEqual(expected);
  });

  it("keeps dark mode off printed pages", () => {
    const screen = css.slice(css.indexOf("@media screen"));
    expect(css.indexOf('data-mode="dark"')).toBeGreaterThan(css.indexOf("@media screen"));
    expect(screen).toContain('[data-mode="dark"]');
  });

  it("only accepts known theme and mode ids", () => {
    expect(isThemeId(DEFAULT_THEME)).toBe(true);
    expect(isThemeId("vinyl")).toBe(true);
    expect(isThemeId("neon")).toBe(false);
    expect(isThemeId(null)).toBe(false);
    expect(isModeId("dark")).toBe(true);
    expect(isModeId("dim")).toBe(false);
  });

  it("draws the browser tab icon like the logo, in Lamu's light colours", () => {
    const icon = readFileSync(new URL("../app/icon.svg", import.meta.url), "utf8");
    const logo = readFileSync(new URL("../components/Logo.tsx", import.meta.url), "utf8");
    const sigma = logo.match(/d="(M20[^"]+)"/)?.[1];
    expect(sigma).toBeTruthy();
    expect(icon).toContain(sigma);
    const lamu = colourBlocks.find(([s]) => s.startsWith(":root"))![0];
    const value = (name: string) => css.slice(css.indexOf(lamu)).match(new RegExp(`${name}:\\s*(#[0-9a-f]+)`))![1];
    for (const name of ["--q-accent", "--q-accent-2"]) expect(icon).toContain(value(name));
  });

  it("makes Lamu the default, following the device for light or dark", () => {
    expect(DEFAULT_THEME).toBe("lamu");
    expect(DEFAULT_MODE).toBe("auto");
    expect(css).toMatch(/:root,\s*\[data-theme="lamu"\]/);
  });
});

describe("head script", () => {
  const run = (saved: Record<string, string | null>, deviceDark = false) => {
    const root = { dataset: {} as Record<string, string> };
    const listeners: (() => void)[] = [];
    const query = { matches: deviceDark, addEventListener: (_: string, f: () => void) => listeners.push(f) };
    const localStorage = { getItem: (k: string) => saved[k] ?? null };
    new Function("localStorage", "document", "matchMedia", THEME_SCRIPT)(localStorage, { documentElement: root }, () => query);
    const deviceChanges = (dark: boolean) => {
      query.matches = dark;
      listeners.forEach((f) => f());
    };
    return { data: root.dataset, deviceChanges };
  };

  it("applies a saved theme and ignores unknown values", () => {
    expect(run({ [THEME_KEY]: "vinyl" }).data.theme).toBe("vinyl");
    expect(run({ [THEME_KEY]: "neon" }).data.theme).toBeUndefined();
    expect(run({}).data.theme).toBeUndefined();
  });

  it("follows the device until light or dark is picked", () => {
    expect(run({}, true).data).toMatchObject({ modePref: "auto", mode: "dark" });
    expect(run({ [MODE_KEY]: "dim" }, false).data).toMatchObject({ modePref: "auto", mode: "light" });
    expect(run({ [MODE_KEY]: "light" }, true).data).toMatchObject({ modePref: "light", mode: "light" });
    expect(run({ [MODE_KEY]: "dark" }, false).data).toMatchObject({ modePref: "dark", mode: "dark" });
  });

  it("switches live when the device changes, only on auto", () => {
    const auto = run({});
    auto.deviceChanges(true);
    expect(auto.data.mode).toBe("dark");
    const pinned = run({ [MODE_KEY]: "light" });
    pinned.deviceChanges(true);
    expect(pinned.data.mode).toBe("light");
  });

  it("still applies the theme when storage is blocked", () => {
    const root = { dataset: {} as Record<string, string> };
    const localStorage = {
      getItem: () => {
        throw new Error("blocked");
      },
    };
    const query = { matches: true, addEventListener: () => {} };
    new Function("localStorage", "document", "matchMedia", THEME_SCRIPT)(localStorage, { documentElement: root }, () => query);
    expect(root.dataset).toMatchObject({ modePref: "auto", mode: "dark" });
  });
});
