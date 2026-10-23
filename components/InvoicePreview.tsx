"use client";

import { useAppState } from "./AppState";
import { BRAND } from "@/lib/brand";
import { Logo } from "./Logo";
import { formatMoney } from "@/lib/currency";
import { priceInvoice, type PricedLine } from "@/lib/pricing/engine";

const x = (n: number) => `×${n.toFixed(2).replace(/\.?0+$/, "")}`;

function lineDetail(line: PricedLine, currency: string): string {
  const it = line.item;
  if (it.kind === "fixed") return it.quantity === 1 ? "" : `${it.quantity} × ${formatMoney(line.amount / it.quantity, currency)}`;
  if (it.kind === "cost") return "";
  return "";
}

export function InvoicePreview({ showBreakdown }: { showBreakdown: boolean }) {
  const { invoice, pricing, profile } = useAppState();
  const totals = priceInvoice(invoice, pricing);
  const c = invoice.currency;
  const money = (n: number) => formatMoney(n, c);

  return (
    <div className="space-y-4">
      {c !== pricing.homeCurrency && !(invoice.fxRate > 0) && (
        <p className="no-print rounded-md border border-warn bg-surface p-3 text-sm text-warn">
          Enter the exchange rate ({c} per 1 {pricing.homeCurrency}) to price this invoice in {c}.
        </p>
      )}
      {/* The sheet stays light in dark mode, so it shows what the client gets. */}
      <article data-mode="light" className="print-sheet card space-y-6 p-8 text-sm text-ink shadow-sm">
        <header className="flex justify-between gap-6">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{invoice.kind === "quote" ? "Quote" : "Invoice"}</h1>
            <p className="text-muted">{invoice.number}</p>
          </div>
          <div className="text-right">
            <p className="font-semibold">{profile.name || "Your name"}</p>
            {profile.email && <p>{profile.email}</p>}
            {profile.phone && <p>{profile.phone}</p>}
            {profile.address && <p className="whitespace-pre-line">{profile.address}</p>}
            {profile.kraPin && <p>KRA PIN: {profile.kraPin}</p>}
          </div>
        </header>

        <section className="grid grid-cols-2 gap-6">
          <div>
            <p className="label">Bill to</p>
            <p className="font-medium">{invoice.client.name || "Client name"}</p>
            {invoice.client.email && <p>{invoice.client.email}</p>}
            {invoice.client.address && <p>{invoice.client.address}</p>}
          </div>
          <div className="text-right">
            <p>
              <span className="text-muted">Issued </span>
              {invoice.issueDate}
            </p>
            <p>
              <span className="text-muted">{invoice.kind === "quote" ? "Valid until " : "Due "}</span>
              {invoice.dueDate}
            </p>
          </div>
        </section>

        <LineTable
          title={totals.thirdParty.length ? "Services" : undefined}
          lines={totals.services}
          money={money}
          currency={c}
          subtotal={totals.thirdParty.length ? totals.servicesSubtotal : undefined}
          empty="No services on this document."
        />
        {totals.thirdParty.length > 0 && (
          <LineTable
            title="Third-party charges"
            lines={totals.thirdParty}
            money={money}
            currency={c}
            subtotal={totals.thirdPartySubtotal}
          />
        )}

        <section className="ml-auto w-full max-w-xs space-y-1 tabular-nums">
          {totals.thirdParty.length ? (
            <>
              <Row label="Services" value={money(totals.servicesSubtotal)} />
              {totals.discount > 0 && <Row label={`Discount (${invoice.discountPct}%)`} value={`−${money(totals.discount)}`} />}
              {totals.tax > 0 && <Row label={`${invoice.taxLabel} (${invoice.taxPct}%)`} value={money(totals.tax)} />}
              <Row label="Third-party charges" value={money(totals.thirdPartySubtotal)} />
            </>
          ) : (
            <>
              <Row label="Subtotal" value={money(totals.subtotal)} />
              {totals.discount > 0 && <Row label={`Discount (${invoice.discountPct}%)`} value={`−${money(totals.discount)}`} />}
              {totals.tax > 0 && <Row label={`${invoice.taxLabel} (${invoice.taxPct}%)`} value={money(totals.tax)} />}
            </>
          )}
          <Row label="Total" value={money(totals.total)} strong />
          {invoice.depositPct > 0 && (
            <>
              <Row label={`Deposit due now (${invoice.depositPct}%)`} value={money(totals.deposit)} />
              <Row label="Balance on delivery" value={money(totals.balance)} />
            </>
          )}
        </section>

        {(profile.paymentDetails || invoice.notes) && (
          <footer className="grid gap-4 border-t border-line pt-4 md:grid-cols-2">
            {profile.paymentDetails && (
              <div>
                <p className="label">How to pay</p>
                <p className="whitespace-pre-line">{profile.paymentDetails}</p>
              </div>
            )}
            {invoice.notes && (
              <div>
                <p className="label">Notes</p>
                <p className="whitespace-pre-line">{invoice.notes}</p>
              </div>
            )}
          </footer>
        )}
        {/* Grey, so it never competes with your own name on the page. */}
        <p className="flex items-end justify-center gap-1.5 border-t border-line pt-3 text-[11px] leading-none tracking-wide text-muted">
          <Logo markClass="h-3.5 w-3.5" wordClass="h-2.5" mono />
          <a href={BRAND.url} className="text-muted">
            by {BRAND.by}
          </a>
        </p>
      </article>

      {showBreakdown && (
        <aside className="no-print card space-y-2 text-sm">
          <h2 className="font-semibold">Private pricing breakdown</h2>
          <p className="text-xs text-muted">
            Only you see this. Hours include your {pricing.bufferPct}% buffer; rate is {formatMoney(pricing.hourlyRate, pricing.homeCurrency)}/hr
            {c !== pricing.homeCurrency && ` (${money(pricing.hourlyRate * invoice.fxRate)}/hr in ${c})`}.
          </p>
          {totals.lines.map(({ item, amount, breakdown: b }) =>
            b ? (
              <div key={item.id} className="rounded-md bg-canvas p-2">
                <p className="font-medium">{item.description || "Untitled work"}</p>
                <p className="tabular-nums text-muted">
                  {b.billedHours.toFixed(1)} h × {money(b.rate)} · level {x(b.complexity)} · stack {x(b.stack)} · commitment {x(b.commitment)} · client{" "}
                  {x(b.clientType)} = {money(b.formulaAmount)}
                </p>
                {b.floorApplied && (
                  <p className="text-warn">
                    Below the market floor, so billed at {money(amount)}. You may be underestimating hours or working fast; the floor protects your price.
                  </p>
                )}
              </div>
            ) : null,
          )}
          {!totals.lines.some((l) => l.breakdown) && <p className="text-muted">Add a work item to see how each factor moves the price.</p>}
        </aside>
      )}
    </div>
  );
}

function LineTable({
  title,
  note,
  lines,
  money,
  currency,
  subtotal,
  empty,
}: {
  title?: string;
  note?: string;
  lines: PricedLine[];
  money: (n: number) => string;
  currency: string;
  subtotal?: number;
  empty?: string;
}) {
  return (
    <section className="space-y-1">
      {title && <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">{title}</h2>}
      {note && <p className="text-xs text-muted">{note}</p>}
      <table className="w-full">
        <thead>
          <tr className="border-b border-line text-left text-xs text-muted">
            <th className="py-2 font-medium">Description</th>
            <th className="py-2 text-right font-medium">Amount</th>
          </tr>
        </thead>
        <tbody>
          {lines.length === 0 && empty && (
            <tr>
              <td colSpan={2} className="py-2 text-xs text-muted">
                {empty}
              </td>
            </tr>
          )}
          {lines.map((line) => (
            <tr key={line.item.id} className="border-b border-line align-top">
              <td className="py-2">
                <p>{line.item.description || "Untitled item"}</p>
                {lineDetail(line, currency) && <p className="text-xs text-muted">{lineDetail(line, currency)}</p>}
              </td>
              <td className="py-2 text-right tabular-nums">{money(line.amount)}</td>
            </tr>
          ))}
          {subtotal !== undefined && lines.length > 0 && (
            <tr className="text-xs text-muted">
              <td className="py-1 text-right">Subtotal</td>
              <td className="py-1 text-right tabular-nums">{money(subtotal)}</td>
            </tr>
          )}
        </tbody>
      </table>
    </section>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex justify-between gap-4 ${strong ? "border-t border-line pt-1 text-base font-semibold" : ""}`}>
      <span className={strong ? "" : "text-muted"}>{label}</span>
      <span>{value}</span>
    </div>
  );
}
