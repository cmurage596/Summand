"use client";

import { useMemo, useState } from "react";
import { analyzeRepo, estimateEffort, parseRepo, type RepoAnalysis } from "@/lib/github";
import type { WorkItem } from "@/lib/pricing/types";

function day(d?: Date) {
  return d ? d.toISOString().slice(0, 10) : "";
}

/** Estimates effort from a repo's commit history and suggests the level of work and stack. */
export function GitHubImport({ token, onImport }: { token: string; onImport: (item: Partial<WorkItem>) => void }) {
  const [open, setOpen] = useState(false);
  const [repo, setRepo] = useState("");
  const [since, setSince] = useState("");
  const [until, setUntil] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<RepoAnalysis | null>(null);
  const [excluded, setExcluded] = useState<string[]>([]);

  // Effort counts only the authors that are ticked, so collaborators' commits can be left out.
  const effort = useMemo(
    () => (result ? estimateEffort(result.commits.filter((c) => !excluded.includes(c.author))) : null),
    [result, excluded],
  );

  async function analyze() {
    const parsed = parseRepo(repo);
    if (!parsed) return setError("Enter a repo as owner/name or a github.com link.");
    setBusy(true);
    setError("");
    setResult(null);
    setExcluded([]);
    try {
      setResult(
        await analyzeRepo(parsed.owner, parsed.repo, {
          token: token || undefined,
          since: since ? new Date(since).toISOString() : undefined,
          until: until ? new Date(`${until}T23:59:59`).toISOString() : undefined,
        }),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  function add(r: RepoAnalysis) {
    if (!effort) return;
    const e = effort;
    onImport({
      description: `Development: ${r.fullName.split("/")[1]}`,
      hours: e.hours,
      complexity: r.complexity.value,
      stack: r.stack.value,
      source: `From GitHub: ${e.commits} commits in ${e.sessions} sessions over ${e.activeDays} days (${day(e.firstDate)} to ${day(e.lastDate)}). Level: ${r.complexity.reason}. Stack: ${r.stack.reason}.`,
    });
    setOpen(false);
    setResult(null);
  }

  if (!open)
    return (
      <button className="btn w-full border-dashed" onClick={() => setOpen(true)}>
        Import effort from a GitHub repo
      </button>
    );

  return (
    <div className="space-y-2 rounded-md border border-dashed border-accent bg-accent-soft/40 p-3">
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        <div className="col-span-2">
          <label className="label">Repository</label>
          <input className="field" placeholder="owner/repo" value={repo} onChange={(e) => setRepo(e.target.value)} />
        </div>
        <div>
          <label className="label">From (optional)</label>
          <input type="date" className="field" value={since} onChange={(e) => setSince(e.target.value)} />
        </div>
        <div>
          <label className="label">To (optional)</label>
          <input type="date" className="field" value={until} onChange={(e) => setUntil(e.target.value)} />
        </div>
      </div>
      <div className="flex gap-2">
        <button className="btn-primary" disabled={busy || !repo} onClick={analyze}>
          {busy ? "Reading commits…" : "Analyse"}
        </button>
        <button className="btn" onClick={() => setOpen(false)}>
          Cancel
        </button>
        {!token && <span className="self-center text-xs text-muted">Private repos need a token in Settings.</span>}
      </div>
      {error && <p className="text-sm text-warn">{error}</p>}
      {result && effort && (
        <div className="space-y-1 rounded-md bg-surface p-3 text-sm">
          <p className="font-medium">{result.fullName}</p>
          <p>
            About <strong>{effort.hours} hours</strong>: {effort.commits} commits, {effort.sessions} work sessions, {effort.activeDays} active days
            {` (${day(effort.firstDate)} to ${day(effort.lastDate)})`}.
          </p>
          <p className="text-muted">
            Suggested level: {result.complexity.value} ({result.complexity.reason}). Suggested stack: {result.stack.value} ({result.stack.reason}).
          </p>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-muted">
            <span>Count commits by:</span>
            {Object.entries(result.authors).map(([a, n]) => (
              <label key={a} className="flex items-center gap-1">
                <input
                  type="checkbox"
                  checked={!excluded.includes(a)}
                  onChange={(e) => setExcluded(e.target.checked ? excluded.filter((x) => x !== a) : [...excluded, a])}
                />
                {a} ({n})
              </label>
            ))}
          </div>
          <p className="text-xs text-muted">Commit times only show when work was saved, so treat the hours as a starting estimate and adjust them.</p>
          <button className="btn-primary mt-1" disabled={effort.commits === 0} onClick={() => add(result)}>
            Add as work item
          </button>
        </div>
      )}
    </div>
  );
}
