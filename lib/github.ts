import type { Complexity, Stack } from "./pricing/types";

export interface RepoCommit {
  sha: string;
  date: Date;
  author: string;
  message: string;
}

export interface EffortEstimate {
  hours: number;
  commits: number;
  sessions: number;
  activeDays: number;
  firstDate?: Date;
  lastDate?: Date;
}

export interface EffortOptions {
  /** Commits closer together than this are one work session. */
  sessionGapMinutes?: number;
  /** Time credited for the work before the first commit of each session. */
  sessionStartMinutes?: number;
}

/**
 * Estimate hours worked from commit timestamps (the git-hours method): commits within the gap
 * count the time between them, and each new session gets a fixed amount of lead-in time.
 */
export function estimateEffort(commits: RepoCommit[], opts: EffortOptions = {}): EffortEstimate {
  const gap = (opts.sessionGapMinutes ?? 120) * 60_000;
  const lead = (opts.sessionStartMinutes ?? 30) * 60_000;
  const times = commits.map((c) => c.date.getTime()).sort((a, b) => a - b);
  if (times.length === 0) return { hours: 0, commits: 0, sessions: 0, activeDays: 0 };

  let ms = lead;
  let sessions = 1;
  for (let i = 1; i < times.length; i++) {
    const diff = times[i] - times[i - 1];
    if (diff <= gap) ms += diff;
    else {
      ms += lead;
      sessions++;
    }
  }
  const days = new Set(times.map((t) => new Date(t).toISOString().slice(0, 10)));
  return {
    hours: Math.round((ms / 3_600_000) * 4) / 4,
    commits: times.length,
    sessions,
    activeDays: days.size,
    firstDate: new Date(times[0]),
    lastDate: new Date(times[times.length - 1]),
  };
}

export interface StackSignals {
  dependencies: string[];
  files: string[];
}

export interface Suggestion<T> {
  value: T;
  reason: string;
}

const has = (list: string[], names: string[]) => names.find((n) => list.some((d) => d === n || d.startsWith(`${n}/`)));

export function suggestStack({ dependencies: deps, files }: StackSignals): Suggestion<Stack> {
  const mobile = has(deps, ["react-native", "expo"]) ?? (files.includes("pubspec.yaml") ? "Flutter" : undefined);
  if (mobile) return { value: "mobile", reason: `uses ${mobile}` };
  const cloud =
    files.find((f) => f.endsWith(".tf") || f === "Dockerfile" || f.startsWith("k8s/") || f.startsWith("helm/")) ??
    has(deps, ["@aws-sdk", "aws-cdk-lib", "@pulumi/pulumi"]);
  if (cloud) return { value: "cloud", reason: `has ${cloud}` };
  const framework = has(deps, ["next", "astro", "react", "vue", "svelte", "@angular/core", "express", "nuxt", "@remix-run/react"]);
  if (framework) return { value: "modern", reason: `built with ${framework}` };
  if (files.some((f) => f.startsWith("wp-content/"))) return { value: "nocode", reason: "WordPress theme or plugin" };
  if (files.some((f) => f.startsWith("api/"))) return { value: "modern", reason: "HTML with serverless API functions" };
  if (deps.length > 0) return { value: "modern", reason: "a JavaScript/Node project" };
  return { value: "nocode", reason: "plain HTML/CSS" };
}

export function suggestComplexity({ dependencies: deps, files }: StackSignals): Suggestion<Complexity> {
  const text = [...deps, ...files].join(" ").toLowerCase();
  const payment = ["mpesa", "daraja", "stripe", "paystack", "flutterwave", "intasend", "pesapal"].find((p) => text.includes(p));
  if (payment) return { value: "critical", reason: `handles payments (${payment})` };
  const backend =
    has(deps, ["prisma", "@prisma/client", "drizzle-orm", "mongoose", "pg", "mysql2", "@supabase/supabase-js", "firebase", "@vercel/blob", "next-auth", "@clerk/nextjs"]) ??
    files.find((f) => f.startsWith("api/") || f.startsWith("app/api/") || f.startsWith("pages/api/"));
  if (backend) return { value: "complex", reason: `has a backend (${backend})` };
  const cms = has(deps, ["tinacms", "@sanity/client", "next-sanity", "contentful", "@strapi/strapi", "@astrojs/mdx"]);
  if (cms) return { value: "standard", reason: `content editing via ${cms}` };
  const pages = files.filter((f) => /^(src\/)?(app|pages)\/.+\.(tsx|jsx|astro|vue|svelte)$/.test(f)).length;
  if (pages > 5) return { value: "standard", reason: `${pages} page/route files` };
  return { value: "simple", reason: "a small static site" };
}

/** Parse "owner/repo" or a github.com URL. */
export function parseRepo(input: string): { owner: string; repo: string } | null {
  const m = input.trim().match(/^(?:https?:\/\/github\.com\/)?([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?$/);
  return m ? { owner: m[1], repo: m[2] } : null;
}

export interface RepoAnalysis {
  fullName: string;
  description: string | null;
  commits: RepoCommit[];
  effort: EffortEstimate;
  authors: Record<string, number>;
  stack: Suggestion<Stack>;
  complexity: Suggestion<Complexity>;
}

async function gh<T>(path: string, token?: string): Promise<T> {
  const res = await fetch(`https://api.github.com${path}`, {
    headers: { Accept: "application/vnd.github+json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
  if (res.status === 404) throw new Error("Repository not found. If it is private, add a GitHub token in Settings.");
  if (res.status === 403 || res.status === 429) throw new Error("GitHub rate limit reached. Add a GitHub token in Settings.");
  if (!res.ok) throw new Error(`GitHub returned ${res.status}`);
  return res.json() as Promise<T>;
}

interface ApiCommit {
  sha: string;
  commit: { message: string; author: { name: string; date: string } | null };
}

/** Pull commits, package.json and the file tree for a repo, then estimate effort and suggest factors. */
export async function analyzeRepo(
  owner: string,
  repo: string,
  opts: { token?: string; since?: string; until?: string; maxCommits?: number } & EffortOptions = {},
): Promise<RepoAnalysis> {
  const { token } = opts;
  const meta = await gh<{ full_name: string; description: string | null; default_branch: string }>(`/repos/${owner}/${repo}`, token);

  const commits: RepoCommit[] = [];
  const range = `${opts.since ? `&since=${opts.since}` : ""}${opts.until ? `&until=${opts.until}` : ""}`;
  for (let page = 1; commits.length < (opts.maxCommits ?? 1000); page++) {
    const batch = await gh<ApiCommit[]>(`/repos/${owner}/${repo}/commits?per_page=100&page=${page}${range}`, token);
    for (const c of batch) {
      if (c.commit.author) commits.push({ sha: c.sha, date: new Date(c.commit.author.date), author: c.commit.author.name, message: c.commit.message });
    }
    if (batch.length < 100) break;
  }

  const tree = await gh<{ tree: { path: string; type: string }[] }>(
    `/repos/${owner}/${repo}/git/trees/${encodeURIComponent(meta.default_branch)}?recursive=1`,
    token,
  ).catch(() => ({ tree: [] }));
  const files = tree.tree.filter((t) => t.type === "blob").map((t) => t.path);

  let dependencies: string[] = [];
  if (files.includes("package.json")) {
    const pkg = await gh<{ content: string }>(`/repos/${owner}/${repo}/contents/package.json`, token).catch(() => null);
    if (pkg) {
      const json = JSON.parse(atob(pkg.content.replace(/\n/g, ""))) as Record<string, Record<string, string> | undefined>;
      dependencies = Object.keys({ ...json.dependencies, ...json.devDependencies });
    }
  }

  const authors: Record<string, number> = {};
  for (const c of commits) authors[c.author] = (authors[c.author] ?? 0) + 1;

  const signals = { dependencies, files };
  return {
    fullName: meta.full_name,
    description: meta.description,
    commits,
    effort: estimateEffort(commits, opts),
    authors,
    stack: suggestStack(signals),
    complexity: suggestComplexity(signals),
  };
}
