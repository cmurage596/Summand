"use client";

import { useState, type FormEvent } from "react";
import { BRAND } from "@/lib/brand";
import { Logo } from "./Logo";
import { getSupabase } from "@/lib/supabase";

type Mode = "signin" | "signup" | "link";

export function SignIn() {
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const sb = getSupabase();
    if (!sb) return;
    setBusy(true);
    setMessage(null);
    const emailRedirectTo = `${window.location.origin}/editor`;
    const { data, error } =
      mode === "signin"
        ? await sb.auth.signInWithPassword({ email, password })
        : mode === "signup"
          ? await sb.auth.signUp({ email, password, options: { emailRedirectTo } })
          : await sb.auth.signInWithOtp({ email, options: { emailRedirectTo } });
    setBusy(false);
    if (error) return setMessage({ text: error.message, error: true });
    // With email confirmation on (the Supabase default), sign-up and links finish from the email.
    if (mode === "link" || !data.session) setMessage({ text: `Check ${email} for a link to finish signing in.` });
  }

  const tab = (m: Mode, label: string) => (
    <button
      type="button"
      className={`flex-1 whitespace-nowrap rounded-md px-2 py-1.5 text-sm ${mode === m ? "bg-accent-soft font-medium text-accent" : "text-muted hover:text-ink"}`}
      onClick={() => {
        setMode(m);
        setMessage(null);
      }}
    >
      {label}
    </button>
  );

  return (
    <div className="mx-auto mt-16 max-w-sm space-y-4 px-4">
      <div>
        <h1 className="mb-2 text-ink">
          <Logo markClass="h-10 w-10" wordClass="h-7" />
        </h1>
        <p className="text-sm text-muted">
          by {BRAND.by}. Quotes and invoices priced by the work.
        </p>
      </div>
      <form className="card space-y-3" onSubmit={submit}>
        <div className="flex gap-1">
          {tab("signin", "Sign in")}
          {tab("signup", "Create account")}
          {tab("link", "Email link")}
        </div>
        <div>
          <label className="label" htmlFor="email">
            Email
          </label>
          <input id="email" type="email" required autoComplete="email" className="field" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        {mode !== "link" && (
          <div>
            <label className="label" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={8}
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              className="field"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
        )}
        {mode === "link" && <p className="text-xs text-muted">No password needed. Also works if you forgot yours.</p>}
        <button className="btn-primary w-full" disabled={busy}>
          {busy ? "Working…" : mode === "signin" ? "Sign in" : mode === "signup" ? "Create account" : "Email me a link"}
        </button>
        {message && <p className={`text-sm ${message.error ? "text-warn" : "text-muted"}`}>{message.text}</p>}
      </form>
    </div>
  );
}
