"use client";

import { useState } from "react";
import { useAppState } from "@/components/AppState";
import { InvoiceEditor } from "@/components/InvoiceEditor";
import { InvoicePreview } from "@/components/InvoicePreview";
import { newInvoice } from "@/lib/storage";

export default function InvoicePage() {
  const { ready, update } = useAppState();
  const [showBreakdown, setShowBreakdown] = useState(true);

  function startNew() {
    if (!confirm("Start a new invoice? The current one will be cleared.")) return;
    update((s) => {
      const profile = { ...s.profile, nextInvoiceNumber: s.profile.nextInvoiceNumber + 1 };
      return { ...s, profile, invoice: newInvoice(profile, s.pricing) };
    });
  }

  if (!ready) return <p className="text-sm text-muted">Loading…</p>;

  return (
    <div className="grid gap-6 lg:grid-cols-2 print:block">
      <div className="no-print space-y-4">
        <div className="flex flex-wrap gap-2">
          <button className="btn-primary" onClick={() => window.print()}>
            Print / save as PDF
          </button>
          <button className="btn" onClick={startNew}>
            New invoice
          </button>
          <label className="ml-auto flex items-center gap-2 text-sm text-muted">
            <input type="checkbox" checked={showBreakdown} onChange={(e) => setShowBreakdown(e.target.checked)} />
            Show pricing breakdown
          </label>
        </div>
        <InvoiceEditor />
      </div>
      <div className="lg:sticky lg:top-6 lg:self-start">
        <InvoicePreview showBreakdown={showBreakdown} />
      </div>
    </div>
  );
}
