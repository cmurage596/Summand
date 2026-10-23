import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DEFAULT_THEME, isThemeId, nextTheme, THEME_KEY, THEME_SCRIPT, THEMES } from "./theme";

const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");

describe("themes", () => {
  it("defines every theme's colours in globals.css", () => {
    for (const t of THEMES) expect(css).toContain(`[data-theme="${t.id}"]`);
  });

  it("gives every theme the same set of colours", () => {
    const blocks = [...css.matchAll(/\[data-theme="(\w+)"\]\s*\{([^}]*)\}/g)];
    const names = (body: string) => [...body.matchAll(/(--q-[\w-]+):/g)].map((m) => m[1]).sort();
    const expected = names(blocks[0][2]);
    expect(expected.length).toBeGreaterThan(0);
    for (const [, id, body] of blocks) expect(names(body), id).toEqual(expected);
  });

  it("only accepts known theme ids", () => {
    expect(isThemeId(DEFAULT_THEME)).toBe(true);
    expect(isThemeId("vinyl")).toBe(true);
    expect(isThemeId("neon")).toBe(false);
    expect(isThemeId(null)).toBe(false);
  });

  it("makes Lamu the default and cycles through every theme", () => {
    expect(DEFAULT_THEME).toBe("lamu");
    expect(css).toMatch(/:root,\s*\[data-theme="lamu"\]/);
    expect(nextTheme("lamu")).toBe("vinyl");
    expect(nextTheme("vinyl")).toBe("lamu");
  });

  it("applies a saved theme before paint and ignores unknown values", () => {
    const run = (saved: string | null) => {
      const root = { dataset: {} as Record<string, string> };
      const localStorage = { getItem: (k: string) => (k === THEME_KEY ? saved : null) };
      new Function("localStorage", "document", THEME_SCRIPT)(localStorage, { documentElement: root });
      return root.dataset.theme;
    };
    expect(run("vinyl")).toBe("vinyl");
    expect(run("neon")).toBeUndefined();
    expect(run(null)).toBeUndefined();
  });
});
