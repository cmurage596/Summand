"use client";

import { useMemo } from "react";
import { useAppState } from "@/components/AppState";
import { ModePicker, ThemePicker } from "@/components/ThemePicker";
import { currencyName, listCurrencies } from "@/lib/currency";
import { DEFAULT_MULTIPLIERS, LABELS, LEVEL_RATES } from "@/lib/pricing/defaults";
import type { Level, Multipliers, PricingSettings } from "@/lib/pricing/types";
import type { Profile } from "@/lib/storage";

const num = (v: string) => (v === "" ? 0 : Number(v));

export default function SettingsPage() {
  const { ready, profile, pricing, update } = useAppState();
  const currencies = useMemo(listCurrencies, []);

  const setProfile = (patch: Partial<Profile>) => update((s) => ({ ...s, profile: { ...s.profile, ...patch } }));
  const setPricing = (patch: Partial<PricingSettings>) => update((s) => ({ ...s, pricing: { ...s.pricing, ...patch } }));
  const setMultiplier = <G extends keyof Multipliers>(group: G, key: keyof Multipliers[G], value: number) =>
    setPricing({ multipliers: { ...pricing.multipliers, [group]: { ...pricing.multipliers[group], [key]: value } } });

  function setLevel(level: Level) {
    const suggested = LEVEL_RATES[level][pricing.homeCurrency as "KES" | "USD"];
    setPricing({ level, ...(suggested ? { hourlyRate: suggested } : {}) });
  }

  if (!ready) return <p className="text-sm text-muted">Loading…</p>;

  const text = (key: keyof Profile, label: string, multiline = false) => (
    <div className={multiline ? "md:col-span-2" : ""}>
      <label className="label">{label}</label>
      {multiline ? (
        <textarea rows={4} className="field" value={String(profile[key])} onChange={(e) => setProfile({ [key]: e.target.value })} />
      ) : (
        <input className="field" value={String(profile[key])} onChange={(e) => setProfile({ [key]: e.target.value })} />
      )}
    </div>
  );

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <section className="card space-y-3">
        <div>
          <h2 className="text-sm font-semibold">Colour theme</h2>
          <p className="text-xs text-muted">
            Changes how Quotient looks. Auto follows your phone or computer&apos;s light or dark setting. Printed quotes and invoices
            always stay light. Remembered in this browser.
          </p>
        </div>
        <ThemePicker />
        <ModePicker />
      </section>

      <section className="card grid gap-3 md:grid-cols-2">
        <h2 className="text-sm font-semibold md:col-span-2">You (printed on every invoice)</h2>
        {text("name", "Name or business name")}
        {text("email", "Email")}
        {text("phone", "Phone")}
        {text("kraPin", "KRA PIN (optional)")}
        {text("address", "Address", true)}
        {text("paymentDetails", "How to pay (M-Pesa, bank, PayPal…)", true)}
        {text("invoicePrefix", "Invoice number prefix")}
        <div>
          <label className="label">Next invoice number</label>
          <input type="number" min="1" className="field" value={profile.nextInvoiceNumber} onChange={(e) => setProfile({ nextInvoiceNumber: num(e.target.value) })} />
        </div>
        {text("quotePrefix", "Quote number prefix")}
        <div>
          <label className="label">Next quote number</label>
          <input type="number" min="1" className="field" value={profile.nextQuoteNumber} onChange={(e) => setProfile({ nextQuoteNumber: num(e.target.value) })} />
        </div>
      </section>

      <section className="card grid gap-3 md:grid-cols-2">
        <h2 className="text-sm font-semibold md:col-span-2">Your rate</h2>
        <p className="text-xs text-muted md:col-span-2">
          The starting point is upper mid-level (KES 2,000/hr), inferred from your Next.js, Astro and serverless projects. Change it to match what clients actually pay you.
        </p>
        <div>
          <label className="label">Home currency (your rates are set in this)</label>
          <select className="field" value={pricing.homeCurrency} onChange={(e) => setPricing({ homeCurrency: e.target.value })}>
            {currencies.map((c) => (
              <option key={c} value={c}>
                {c} · {currencyName(c)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Experience level</label>
          <select className="field" value={pricing.level} onChange={(e) => setLevel(e.target.value as Level)}>
            {(Object.keys(LABELS.level) as Level[]).map((l) => (
              <option key={l} value={l}>
                {LABELS.level[l]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Hourly rate ({pricing.homeCurrency})</label>
          <input type="number" min="0" className="field" value={pricing.hourlyRate} onChange={(e) => setPricing({ hourlyRate: num(e.target.value) })} />
        </div>
        <div>
          <label className="label">Estimate buffer %</label>
          <input type="number" min="0" className="field" value={pricing.bufferPct} onChange={(e) => setPricing({ bufferPct: num(e.target.value) })} />
        </div>
      </section>

      <section className="card space-y-4">
        <div className="flex items-center">
          <h2 className="mr-auto text-sm font-semibold">Multipliers</h2>
          <button className="btn" onClick={() => setPricing({ multipliers: DEFAULT_MULTIPLIERS })}>
            Reset to defaults
          </button>
        </div>
        {(Object.keys(LABELS) as (keyof typeof LABELS)[])
          .filter((g): g is keyof Multipliers => g !== "level")
          .map((group) => (
            <div key={group}>
              <p className="label capitalize">{group === "clientType" ? "Client type" : group === "complexity" ? "Level of work" : group}</p>
              <div className="grid gap-2 md:grid-cols-2">
                {Object.entries(LABELS[group]).map(([key, label]) => (
                  <label key={key} className="flex items-center gap-2 text-sm">
                    <input
                      type="number"
                      step="0.05"
                      min="0"
                      className="field w-20"
                      value={(pricing.multipliers[group] as Record<string, number>)[key]}
                      onChange={(e) => setMultiplier(group, key as never, num(e.target.value))}
                    />
                    <span className="text-muted">{label}</span>
                  </label>
                ))}
              </div>
            </div>
          ))}
      </section>

      <section className="card space-y-2">
        <h2 className="text-sm font-semibold">GitHub</h2>
        <p className="text-xs text-muted">
          Needed for private repos and to avoid rate limits. Use a fine-grained token with read-only access to Contents and Metadata. It is stored only in this browser, never in your account.
        </p>
        <input type="password" className="field" placeholder="github_pat_…" value={profile.githubToken} onChange={(e) => setProfile({ githubToken: e.target.value })} />
      </section>
    </div>
  );
}
