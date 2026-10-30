"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAppState } from "@/components/AppState";
import { STATUS_LABELS } from "@/components/InvoiceEditor";
import { LABELS } from "@/lib/pricing/defaults";
import { formatMoney } from "@/lib/currency";
import { priceInvoice } from "@/lib/pricing/engine";
import type { DocumentKind } from "@/lib/pricing/types";

export default function DocumentsPage() {
  const app = useAppState();
  const { ready, documents, clients, pricing, mode } = app;
  const router = useRouter();
  const [filter, setFilter] = useState<DocumentKind | "all">("all");
  const [copying, setCopying] = useState(false);

  if (!ready) return <p className="text-sm text-muted">Loading…</p>;

  const shown = documents.filter((d) => filter === "all" || d.kind === filter);
  const go = (fn: () => void) => {
    fn();
    router.push("/editor");
  };

  async function copy() {
    setCopying(true);
    try {
      await app.copyLocal();
    } finally {
      setCopying(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {app.canCopyLocal && (
        <section className="card flex flex-wrap items-center gap-3 text-sm">
          <p className="mr-auto">This browser has quotes, invoices or settings from before you signed in. Copy them into your account?</p>
          <button className="btn-primary" onClick={copy} disabled={copying}>
            {copying ? "Copying…" : "Copy to my account"}
          </button>
        </section>
      )}

      <section className="card space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="mr-auto text-sm font-semibold">Quotes and invoices</h2>
          <select className="field w-auto" value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)}>
            <option value="all">All</option>
            <option value="quote">Quotes</option>
            <option value="invoice">Invoices</option>
          </select>
          <button className="btn" onClick={() => go(() => app.newDocument("quote"))}>
            New quote
          </button>
          <button className="btn-primary" onClick={() => go(() => app.newDocument("invoice"))}>
            New invoice
          </button>
        </div>
        {shown.length === 0 ? (
          <p className="text-sm text-muted">Nothing saved yet. A quote or invoice is saved as soon as it has a client or a line item.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line text-left text-xs text-muted">
                  <th className="py-2 font-medium">Number</th>
                  <th className="py-2 font-medium">Client</th>
                  <th className="py-2 font-medium">Issued</th>
                  <th className="py-2 font-medium">Status</th>
                  <th className="py-2 text-right font-medium">Total</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {shown.map((d) => (
                  <tr key={d.id} className="border-b border-line last:border-0">
                    <td className="py-2">
                      <button className="font-medium hover:underline" onClick={() => go(() => app.openDocument(d.id))}>
                        {d.number || "(no number)"}
                      </button>
                      <span className="ml-2 rounded bg-accent-soft px-1.5 py-0.5 text-[10px] font-semibold uppercase text-accent">{d.kind}</span>
                    </td>
                    <td className="py-2">{d.client.name || <span className="text-muted">No client</span>}</td>
                    <td className="py-2 whitespace-nowrap">{d.issueDate}</td>
                    <td className="py-2">{STATUS_LABELS[d.status]}</td>
                    <td className="py-2 text-right whitespace-nowrap">{formatMoney(priceInvoice(d, pricing).total, d.currency)}</td>
                    <td className="py-2 text-right whitespace-nowrap">
                      {d.kind === "quote" && (
                        <button className="mr-3 text-xs text-accent hover:underline" onClick={() => go(() => app.convertToInvoice(d))}>
                          Turn into invoice
                        </button>
                      )}
                      <button
                        className="text-xs text-muted hover:text-warn"
                        onClick={() => confirm(`Delete ${d.kind} ${d.number}? This can't be undone.`) && app.deleteDocument(d.id)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card space-y-3">
        <h2 className="text-sm font-semibold">Clients</h2>
        {clients.length === 0 ? (
          <p className="text-sm text-muted">Use &ldquo;Save client&rdquo; in the editor to keep a client for next time.</p>
        ) : (
          <ul className="divide-y divide-line text-sm">
            {clients.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center gap-x-3 py-2">
                <span className="font-medium">{c.name}</span>
                <span className="text-muted">{c.email}</span>
                <span className="text-xs text-muted">{LABELS.clientType[c.type]}</span>
                <button
                  className="ml-auto text-xs text-muted hover:text-warn"
                  onClick={() => confirm(`Remove ${c.name} from your clients? Their quotes and invoices stay.`) && app.deleteClient(c.id)}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {mode === "local" && (
        <p className="text-xs text-muted">Everything here is kept in this browser. Add Supabase keys (see the README) to sign in and keep it in your account.</p>
      )}
    </div>
  );
}
