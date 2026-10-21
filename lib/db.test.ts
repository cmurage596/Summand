import { describe, expect, it } from "vitest";
import { documentFromRow, documentToRow, isWorthSaving, mergePricing, normalizeDocument, profileFromRow, profileToRow } from "./db";
import { DEFAULT_SETTINGS } from "./pricing/defaults";
import { DEFAULT_PROFILE, newInvoice } from "./storage";

const uuid = "3f1c2b8e-1d2a-4c5b-9e8f-0a1b2c3d4e5f";

describe("documents", () => {
  it("round-trips through a row, including Postgres numerics that arrive as strings", () => {
    const doc = { ...newInvoice(DEFAULT_PROFILE, DEFAULT_SETTINGS, "quote"), id: uuid, clientId: uuid, fxRate: 0.0077 };
    const row = documentToRow(doc);
    expect(row.kind).toBe("quote");
    expect(row.client_id).toBe(uuid);
    expect(row.quote_id).toBeNull();
    const back = documentFromRow({ ...row, fx_rate: "0.0077", tax_pct: "16", discount_pct: "0", deposit_pct: "50", currency: "USD" });
    expect(back.fxRate).toBe(0.0077);
    expect(back.taxPct).toBe(16);
    expect(back.quoteId).toBeUndefined();
    expect(back.items).toEqual(doc.items);
  });

  it("upgrades a v1 invoice: adds kind and status, and swaps its short id for a uuid", () => {
    const v1 = { id: "ab12cd34", number: "INV-0003", items: [] };
    const doc = normalizeDocument(v1, () => uuid);
    expect(doc).toMatchObject({ id: uuid, kind: "invoice", status: "draft", number: "INV-0003" });
    expect(normalizeDocument({ ...v1, id: uuid }, () => "never").id).toBe(uuid);
  });

  it("does not save blank drafts", () => {
    const blank = newInvoice(DEFAULT_PROFILE, DEFAULT_SETTINGS);
    expect(isWorthSaving(blank)).toBe(false);
    expect(isWorthSaving({ ...blank, client: { ...blank.client, name: "Acme" } })).toBe(true);
  });
});

describe("profiles", () => {
  it("keeps the GitHub token out of the row", () => {
    const row = profileToRow(uuid, { ...DEFAULT_PROFILE, githubToken: "github_pat_secret" }, DEFAULT_SETTINGS);
    expect(JSON.stringify(row)).not.toContain("github_pat_secret");
    expect(profileFromRow(row, "from-browser").profile.githubToken).toBe("from-browser");
  });

  it("fills pricing settings an older row doesn't have", () => {
    const pricing = mergePricing({ hourlyRate: 2500, multipliers: { stack: { cloud: 1.4 } } as never });
    expect(pricing.hourlyRate).toBe(2500);
    expect(pricing.multipliers.stack.cloud).toBe(1.4);
    expect(pricing.multipliers.stack.modern).toBe(DEFAULT_SETTINGS.multipliers.stack.modern);
    expect(pricing.multipliers.commitment).toEqual(DEFAULT_SETTINGS.multipliers.commitment);
  });
});
