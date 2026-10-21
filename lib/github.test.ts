import { describe, expect, it } from "vitest";
import { estimateEffort, parseRepo, suggestComplexity, suggestStack, type RepoCommit } from "./github";

const at = (iso: string): RepoCommit => ({ sha: iso, date: new Date(iso), author: "me", message: "" });

describe("estimateEffort", () => {
  it("returns zero for no commits", () => {
    expect(estimateEffort([]).hours).toBe(0);
  });

  it("counts time between close commits plus a lead-in per session", () => {
    const e = estimateEffort([
      at("2026-10-16T09:00:00Z"),
      at("2026-10-16T10:00:00Z"),
      at("2026-10-16T11:30:00Z"),
      // 5 hours later: a new session
      at("2026-10-16T16:30:00Z"),
      at("2026-10-17T08:00:00Z"),
    ]);
    // 0.5 lead + 1 + 1.5 = 3, then two more sessions of 0.5 lead each
    expect(e.hours).toBe(4);
    expect(e.sessions).toBe(3);
    expect(e.activeDays).toBe(2);
    expect(e.commits).toBe(5);
  });

  it("ignores commit order", () => {
    const a = estimateEffort([at("2026-10-16T10:00:00Z"), at("2026-10-16T09:00:00Z")]);
    expect(a.hours).toBe(1.5);
  });
});

describe("suggestions", () => {
  it("reads a Next.js + TinaCMS site as modern, standard work", () => {
    const s = { dependencies: ["next", "react", "tinacms"], files: ["app/page.tsx"] };
    expect(suggestStack(s).value).toBe("modern");
    expect(suggestComplexity(s).value).toBe("standard");
  });

  it("reads plain HTML with serverless storage as modern, complex work", () => {
    const s = { dependencies: ["@vercel/blob"], files: ["index.html", "api/join.js"] };
    expect(suggestStack(s).value).toBe("modern");
    expect(suggestComplexity(s).value).toBe("complex");
  });

  it("flags payment integrations as critical", () => {
    expect(suggestComplexity({ dependencies: ["next"], files: ["lib/mpesa.ts"] }).value).toBe("critical");
  });

  it("detects Flutter apps as mobile", () => {
    expect(suggestStack({ dependencies: [], files: ["pubspec.yaml", "lib/main.dart"] }).value).toBe("mobile");
  });
});

describe("parseRepo", () => {
  it("accepts owner/repo and GitHub URLs", () => {
    expect(parseRepo("cmurage596/cnwanjau-site")).toEqual({ owner: "cmurage596", repo: "cnwanjau-site" });
    expect(parseRepo("https://github.com/cmurage596/18th-and-ivy.git")).toEqual({ owner: "cmurage596", repo: "18th-and-ivy" });
    expect(parseRepo("not a repo")).toBeNull();
  });
});
