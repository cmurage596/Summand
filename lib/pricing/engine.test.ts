import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS } from "./defaults";
import { priceInvoice, priceWorkItem } from "./engine";
import type { Invoice, WorkItem } from "./types";

const noBuffer = { ...DEFAULT_SETTINGS, bufferPct: 0 };

const work = (patch: Partial<WorkItem> = {}): WorkItem => ({
  id: "w",
  kind: "work",
  description: "Build",
  hours: 25,
  complexity: "standard",
  stack: "modern",
  commitment: "standard",
  ...patch,
});

const invoice = (patch: Partial<Invoice> = {}): Invoice => ({
  id: "i",
  kind: "invoice",
  status: "draft",
  number: "INV-0001",
  issueDate: "2026-10-21",
  dueDate: "2026-11-04",
  currency: "KES",
  fxRate: 1,
  client: { name: "", email: "", address: "", type: "local" },
  items: [],
  discountPct: 0,
  taxPct: 0,
  taxLabel: "VAT",
  depositPct: 50,
  notes: "",
  ...patch,
});

describe("priceWorkItem", () => {
  it("matches the research sanity check for a 5-page business site", () => {
    const line = priceWorkItem(work({ complexity: "simple", stack: "nocode" }), noBuffer, "local", 1, "KES");
    expect(line.amount).toBe(36000);
  });

  it("applies rush and corporate multipliers together", () => {
    const line = priceWorkItem(work({ hours: 50, complexity: "complex", commitment: "rush" }), noBuffer, "corporate", 1, "KES");
    expect(line.amount).toBe(253500);
  });

  it("adds the estimate buffer to billed hours", () => {
    const line = priceWorkItem(work({ hours: 10 }), { ...noBuffer, bufferPct: 20 }, "local", 1, "KES");
    expect(line.breakdown?.billedHours).toBe(12);
    expect(line.amount).toBe(24000);
  });

  it("never prices below the market floor", () => {
    const line = priceWorkItem(work({ hours: 5, floor: 20000 }), noBuffer, "local", 1, "KES");
    expect(line.amount).toBe(20000);
    expect(line.breakdown?.floorApplied).toBe(true);
  });

  it("converts to the invoice currency and rounds to its minor unit", () => {
    const line = priceWorkItem(work({ hours: 1 }), noBuffer, "local", 1 / 129, "USD");
    expect(line.amount).toBe(15.5);
  });

  it("rounds zero-decimal currencies to whole units", () => {
    const line = priceWorkItem(work({ hours: 1 }), noBuffer, "local", 1.1234, "JPY");
    expect(line.amount).toBe(2247);
  });
});

describe("priceInvoice", () => {
  it("totals work, fixed items and pass-through costs, then discount, tax and deposit", () => {
    const totals = priceInvoice(
      invoice({
        items: [
          work({ hours: 10 }),
          { id: "f", kind: "fixed", description: "CMS setup", quantity: 1, unitPrice: 5000 },
          { id: "c", kind: "cost", description: "Domain", amount: 1500, markupPct: 10 },
        ],
        discountPct: 10,
        taxPct: 16,
      }),
      noBuffer,
    );
    expect(totals.subtotal).toBe(20000 + 5000 + 1650);
    expect(totals.discount).toBe(2665);
    expect(totals.tax).toBe(3837.6);
    expect(totals.total).toBe(27822.6);
    expect(totals.deposit).toBe(13911.3);
    expect(totals.balance).toBe(13911.3);
  });
});
