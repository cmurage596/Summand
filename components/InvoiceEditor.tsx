"use client";

import { useMemo, useState } from "react";
import { useAppState } from "./AppState";
import { GitHubImport } from "./GitHubImport";
import { currencyName, fetchFxRate, listCurrencies } from "@/lib/currency";
import { LABELS, PROJECT_FLOORS_KES, THIRD_PARTY_PRESETS } from "@/lib/pricing/defaults";
import type { ClientType, DocumentStatus, Invoice, LineItem, WorkItem } from "@/lib/pricing/types";
import { newId } from "@/lib/storage";

function Select<T extends string>({ value, options, onChange }: { value: T; options: Record<T, string>; onChange: (v: T) => void }) {
  return (
    <select className="field" value={value} onChange={(e) => onChange(e.target.value as T)}>
      {(Object.keys(options) as T[]).map((k) => (
        <option key={k} value={k}>
          {options[k]}
        </option>
      ))}
    </select>
  );
}

const num = (v: string) => (v === "" ? 0 : Number(v));

export const STATUS_LABELS: Record<DocumentStatus, string> = {
  draft: "Draft",
  sent: "Sent",
  accepted: "Accepted",
  paid: "Paid",
  void: "Void",
};

export function InvoiceEditor() {
  const { invoice, pricing, profile, clients, update, saveClient } = useAppState();
  const currencies = useMemo(listCurrencies, []);
  const [fxStatus, setFxStatus] = useState("");
  const [clientStatus, setClientStatus] = useState("");
  const isQuote = invoice.kind === "quote";
  const linked = clients.find((c) => c.id === invoice.clientId);
  const clientChanged =
    !linked || linked.name !== invoice.client.name || linked.email !== invoice.client.email || linked.address !== invoice.client.address || linked.type !== invoice.client.type;

  function pickClient(id: string) {
    const c = clients.find((x) => x.id === id);
    if (c) set({ clientId: c.id, client: { name: c.name, email: c.email, address: c.address, type: c.type } });
    setClientStatus("");
  }

  async function keepClient() {
    try {
      const saved = await saveClient({ ...invoice.client, id: invoice.clientId });
      update((s) => ({ ...s, invoice: { ...s.invoice, clientId: saved.id } }));
      setClientStatus(linked ? "Client updated." : "Added to your clients.");
    } catch {
      setClientStatus("Couldn't save the client.");
    }
  }

  const set = (patch: Partial<Invoice>) => update((s) => ({ ...s, invoice: { ...s.invoice, ...patch } }));
  const setItem = (id: string, patch: Partial<LineItem>) =>
    set({ items: invoice.items.map((it) => (it.id === id ? ({ ...it, ...patch } as LineItem) : it)) });
  const removeItem = (id: string) => set({ items: invoice.items.filter((it) => it.id !== id) });
  const addItem = (item: LineItem) => set({ items: [...invoice.items, item] });

  const addWork = (patch: Partial<WorkItem> = {}) =>
    addItem({ id: newId(), kind: "work", description: "", hours: 10, complexity: "standard", stack: "modern", commitment: "standard", ...patch });

  async function changeCurrency(currency: string) {
    // A non-home currency starts with no rate, so nothing is priced at a wrong 1:1 rate if the lookup fails.
    set({ currency, fxRate: currency === pricing.homeCurrency ? 1 : 0 });
    if (currency === pricing.homeCurrency) return setFxStatus("");
    setFxStatus("Fetching rate…");
    const rate = await fetchFxRate(pricing.homeCurrency, currency);
    if (rate) {
      update((s) => ({ ...s, invoice: { ...s.invoice, fxRate: rate } }));
      setFxStatus(`Live rate loaded. Edit it if you agreed a different one.`);
    } else setFxStatus("Couldn't fetch a rate. Enter it manually.");
  }

  const homeIsKes = pricing.homeCurrency === "KES";

  return (
    <div className="space-y-4">
      <section className="card grid grid-cols-2 gap-3">
        <div>
          <label className="label">{isQuote ? "Quote" : "Invoice"} number</label>
          <input className="field" value={invoice.number} onChange={(e) => set({ number: e.target.value })} />
        </div>
        <div>
          <label className="label">Status</label>
          <Select<DocumentStatus> value={invoice.status} options={STATUS_LABELS} onChange={(status) => set({ status })} />
        </div>
        <div>
          <label className="label">Currency</label>
          <select className="field" value={invoice.currency} onChange={(e) => changeCurrency(e.target.value)}>
            {currencies.map((c) => (
              <option key={c} value={c}>
                {c} · {currencyName(c)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Issue date</label>
          <input type="date" className="field" value={invoice.issueDate} onChange={(e) => set({ issueDate: e.target.value })} />
        </div>
        <div>
          <label className="label">{isQuote ? "Valid until" : "Due date"}</label>
          <input type="date" className="field" value={invoice.dueDate} onChange={(e) => set({ dueDate: e.target.value })} />
        </div>
        {invoice.currency !== pricing.homeCurrency && (
          <div className="col-span-2">
            <label className="label">
              Exchange rate: {invoice.currency} per 1 {pricing.homeCurrency}
            </label>
            <input type="number" step="any" min="0" className="field" value={invoice.fxRate} onChange={(e) => set({ fxRate: num(e.target.value) })} />
            {fxStatus && <p className="mt-1 text-xs text-muted">{fxStatus}</p>}
          </div>
        )}
      </section>

      <section className="card grid grid-cols-2 gap-3">
        <div className="col-span-2 flex flex-wrap items-center gap-2">
          <h2 className="mr-auto text-sm font-semibold">Client</h2>
          {clients.length > 0 && (
            <select className="field w-auto" value="" onChange={(e) => pickClient(e.target.value)}>
              <option value="" disabled>
                Saved clients…
              </option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          )}
          {invoice.client.name.trim() && clientChanged && (
            <button className="btn" onClick={keepClient}>
              {linked ? "Update saved client" : "Save client"}
            </button>
          )}
        </div>
        {clientStatus && <p className="col-span-2 text-xs text-muted">{clientStatus}</p>}
        <div>
          <label className="label">Name</label>
          <input className="field" value={invoice.client.name} onChange={(e) => set({ client: { ...invoice.client, name: e.target.value } })} />
        </div>
        <div>
          <label className="label">Email</label>
          <input className="field" value={invoice.client.email} onChange={(e) => set({ client: { ...invoice.client, email: e.target.value } })} />
        </div>
        <div>
          <label className="label">Address</label>
          <input className="field" value={invoice.client.address} onChange={(e) => set({ client: { ...invoice.client, address: e.target.value } })} />
        </div>
        <div>
          <label className="label">Client type</label>
          <Select<ClientType> value={invoice.client.type} options={LABELS.clientType} onChange={(type) => set({ client: { ...invoice.client, type } })} />
        </div>
      </section>

      <section className="card space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="mr-auto text-sm font-semibold">Line items</h2>
          <button className="btn" onClick={() => addWork()}>
            + Work
          </button>
          <button className="btn" onClick={() => addItem({ id: newId(), kind: "fixed", description: "", quantity: 1, unitPrice: 5000 })}>
            + Fixed item
          </button>
          <select
            className="field w-auto"
            value=""
            aria-label="Add a third-party charge"
            onChange={(e) => {
              const preset = THIRD_PARTY_PRESETS[Number(e.target.value)];
              if (preset) addItem({ id: newId(), kind: "cost", description: preset.description, provider: preset.provider === "Other" ? "" : preset.provider, period: preset.period, amount: 0, markupPct: 0 });
            }}
          >
            <option value="" disabled>
              + Third-party charge…
            </option>
            {THIRD_PARTY_PRESETS.map((p, i) => (
              <option key={p.provider} value={i}>
                {p.provider === "Other" ? "Other (blank)" : `${p.provider}: ${p.description}`}
              </option>
            ))}
          </select>
        </div>
        <GitHubImport token={profile.githubToken} onImport={addWork} />
        {invoice.items.length === 0 && <p className="text-sm text-muted">No items yet. Add work, import effort from a GitHub repo, or add a third-party charge such as hosting.</p>}
        {invoice.items.map((it) => (
          <div key={it.id} className="space-y-2 rounded-md border border-line p-3">
            <div className="flex items-center gap-2">
              <span className="rounded bg-accent-soft px-1.5 py-0.5 text-[10px] font-semibold uppercase text-accent">{it.kind === "cost" ? "third-party" : it.kind}</span>
              <input
                className="field"
                placeholder="Description"
                value={it.description}
                onChange={(e) => setItem(it.id, { description: e.target.value })}
              />
              <button className="btn" aria-label="Remove item" onClick={() => removeItem(it.id)}>
                ✕
              </button>
            </div>
            {it.kind === "work" && (
              <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
                <div>
                  <label className="label">Estimated hours</label>
                  <input type="number" min="0" step="0.25" className="field" value={it.hours} onChange={(e) => setItem(it.id, { hours: num(e.target.value) })} />
                </div>
                <div>
                  <label className="label">Level of work</label>
                  <Select value={it.complexity} options={LABELS.complexity} onChange={(complexity) => setItem(it.id, { complexity })} />
                </div>
                <div>
                  <label className="label">Tools / stack</label>
                  <Select value={it.stack} options={LABELS.stack} onChange={(stack) => setItem(it.id, { stack })} />
                </div>
                <div>
                  <label className="label">Commitment</label>
                  <Select value={it.commitment} options={LABELS.commitment} onChange={(commitment) => setItem(it.id, { commitment })} />
                </div>
                <div className="col-span-2">
                  <label className="label">Market floor ({pricing.homeCurrency})</label>
                  <div className="flex gap-2">
                    <input type="number" min="0" className="field" value={it.floor ?? 0} onChange={(e) => setItem(it.id, { floor: num(e.target.value) })} />
                    {homeIsKes && (
                      <select className="field" value="" onChange={(e) => setItem(it.id, { floor: Number(e.target.value) })}>
                        <option value="" disabled>
                          Kenyan preset…
                        </option>
                        {PROJECT_FLOORS_KES.map((f) => (
                          <option key={f.label} value={f.amount}>
                            {f.label} ({f.amount.toLocaleString()})
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>
                {it.source && <p className="col-span-full text-xs text-muted">{it.source}</p>}
              </div>
            )}
            {it.kind === "fixed" && (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="label">Quantity</label>
                  <input type="number" min="0" className="field" value={it.quantity} onChange={(e) => setItem(it.id, { quantity: num(e.target.value) })} />
                </div>
                <div>
                  <label className="label">Unit price ({pricing.homeCurrency})</label>
                  <input type="number" min="0" className="field" value={it.unitPrice} onChange={(e) => setItem(it.id, { unitPrice: num(e.target.value) })} />
                </div>
              </div>
            )}
            {it.kind === "cost" && (
              <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
                <div>
                  <label className="label">Provider</label>
                  <input className="field" placeholder="Vercel" value={it.provider ?? ""} onChange={(e) => setItem(it.id, { provider: e.target.value })} />
                </div>
                <div>
                  <label className="label">Period</label>
                  <input className="field" placeholder="Nov 2026" value={it.period ?? ""} onChange={(e) => setItem(it.id, { period: e.target.value })} />
                </div>
                <div>
                  <label className="label">Amount from the bill ({pricing.homeCurrency})</label>
                  <input type="number" min="0" step="any" className="field" value={it.amount} onChange={(e) => setItem(it.id, { amount: num(e.target.value) })} />
                </div>
                <div>
                  <label className="label">Handling markup %</label>
                  <input type="number" min="0" className="field" value={it.markupPct} onChange={(e) => setItem(it.id, { markupPct: num(e.target.value) })} />
                </div>
                <p className="col-span-full text-xs text-muted">Printed under &ldquo;Third-party charges&rdquo;, after your services. Discount and tax don&apos;t apply to it.</p>
              </div>
            )}
          </div>
        ))}
      </section>

      <section className="card grid grid-cols-2 gap-3 md:grid-cols-4">
        <div>
          <label className="label">Discount %</label>
          <input type="number" min="0" max="100" className="field" value={invoice.discountPct} onChange={(e) => set({ discountPct: num(e.target.value) })} />
        </div>
        <div>
          <label className="label">Tax label</label>
          <input className="field" value={invoice.taxLabel} onChange={(e) => set({ taxLabel: e.target.value })} />
        </div>
        <div>
          <label className="label">Tax %</label>
          <input type="number" min="0" className="field" value={invoice.taxPct} onChange={(e) => set({ taxPct: num(e.target.value) })} />
        </div>
        <div>
          <label className="label">Deposit %</label>
          <input type="number" min="0" max="100" className="field" value={invoice.depositPct} onChange={(e) => set({ depositPct: num(e.target.value) })} />
        </div>
        <div className="col-span-full">
          <label className="label">Notes and terms</label>
          <textarea rows={3} className="field" value={invoice.notes} onChange={(e) => set({ notes: e.target.value })} />
        </div>
      </section>
    </div>
  );
}
