// Converts between the app's types and the rows in supabase/migrations. No browser or network code here.
import { DEFAULT_MULTIPLIERS, DEFAULT_SETTINGS } from "./pricing/defaults";
import type { Client, ClientType, Invoice, LineItem, PricingSettings, SavedClient } from "./pricing/types";
import { DEFAULT_PROFILE, type Profile } from "./storage";

export interface ProfileRow {
  user_id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  kra_pin: string;
  payment_details: string;
  invoice_prefix: string;
  next_invoice_number: number;
  quote_prefix: string;
  next_quote_number: number;
  pricing: Partial<PricingSettings>;
}

export interface ClientRow {
  id: string;
  name: string;
  email: string;
  address: string;
  type: ClientType;
}

export interface DocumentRow {
  id: string;
  kind: Invoice["kind"];
  status: Invoice["status"];
  number: string;
  client_id: string | null;
  client: Partial<Client>;
  quote_id: string | null;
  issue_date: string;
  due_date: string | null;
  currency: string;
  fx_rate: number | string;
  items: LineItem[];
  discount_pct: number | string;
  tax_pct: number | string;
  tax_label: string;
  deposit_pct: number | string;
  notes: string;
  created_at?: string;
  updated_at?: string;
}

/** Pricing saved before a setting existed falls back to today's default for it. */
export function mergePricing(saved: Partial<PricingSettings> | undefined): PricingSettings {
  return {
    ...DEFAULT_SETTINGS,
    ...saved,
    multipliers: {
      complexity: { ...DEFAULT_MULTIPLIERS.complexity, ...saved?.multipliers?.complexity },
      stack: { ...DEFAULT_MULTIPLIERS.stack, ...saved?.multipliers?.stack },
      commitment: { ...DEFAULT_MULTIPLIERS.commitment, ...saved?.multipliers?.commitment },
      clientType: { ...DEFAULT_MULTIPLIERS.clientType, ...saved?.multipliers?.clientType },
    },
  };
}

/** The GitHub token is never part of a row; it stays in the browser. */
export function profileFromRow(row: ProfileRow, githubToken = ""): { profile: Profile; pricing: PricingSettings } {
  return {
    profile: {
      ...DEFAULT_PROFILE,
      name: row.name,
      email: row.email,
      phone: row.phone,
      address: row.address || DEFAULT_PROFILE.address,
      kraPin: row.kra_pin,
      paymentDetails: row.payment_details || DEFAULT_PROFILE.paymentDetails,
      invoicePrefix: row.invoice_prefix,
      nextInvoiceNumber: row.next_invoice_number,
      quotePrefix: row.quote_prefix,
      nextQuoteNumber: row.next_quote_number,
      githubToken,
    },
    pricing: mergePricing(row.pricing),
  };
}

export function profileToRow(userId: string, profile: Profile, pricing: PricingSettings): ProfileRow {
  return {
    user_id: userId,
    name: profile.name,
    email: profile.email,
    phone: profile.phone,
    address: profile.address,
    kra_pin: profile.kraPin,
    payment_details: profile.paymentDetails,
    invoice_prefix: profile.invoicePrefix,
    next_invoice_number: Math.max(1, Math.floor(profile.nextInvoiceNumber) || 1),
    quote_prefix: profile.quotePrefix,
    next_quote_number: Math.max(1, Math.floor(profile.nextQuoteNumber) || 1),
    pricing,
  };
}

export function clientFromRow(row: ClientRow): SavedClient {
  return { id: row.id, name: row.name, email: row.email, address: row.address, type: row.type };
}

export function clientToRow(c: SavedClient): ClientRow {
  return { id: c.id, name: c.name, email: c.email, address: c.address, type: c.type };
}

export function documentFromRow(row: DocumentRow): Invoice {
  return {
    id: row.id,
    kind: row.kind,
    status: row.status,
    number: row.number,
    clientId: row.client_id ?? undefined,
    quoteId: row.quote_id ?? undefined,
    client: { name: "", email: "", address: "", type: "local", ...row.client },
    issueDate: row.issue_date,
    dueDate: row.due_date ?? "",
    currency: row.currency.trim(),
    // Postgres numerics arrive as strings.
    fxRate: Number(row.fx_rate),
    items: row.items ?? [],
    discountPct: Number(row.discount_pct),
    taxPct: Number(row.tax_pct),
    taxLabel: row.tax_label,
    depositPct: Number(row.deposit_pct),
    notes: row.notes,
  };
}

export function documentToRow(doc: Invoice): DocumentRow {
  return {
    id: doc.id,
    kind: doc.kind,
    status: doc.status,
    number: doc.number,
    client_id: doc.clientId ?? null,
    client: doc.client,
    quote_id: doc.quoteId ?? null,
    issue_date: doc.issueDate || new Date().toISOString().slice(0, 10),
    due_date: doc.dueDate || null,
    currency: doc.currency,
    fx_rate: doc.fxRate,
    items: doc.items,
    discount_pct: doc.discountPct,
    tax_pct: doc.taxPct,
    tax_label: doc.taxLabel,
    deposit_pct: doc.depositPct,
    notes: doc.notes,
  };
}

/**
 * Fills in fields that documents saved by older versions lack, and gives them database-safe ids.
 * Quotient v1 stored one invoice with an 8-character id and no kind or status.
 */
export function normalizeDocument(doc: Partial<Invoice> & Pick<Invoice, "id">, makeId: () => string): Invoice {
  const base: Invoice = {
    id: doc.id,
    kind: "invoice",
    status: "draft",
    number: "",
    issueDate: "",
    dueDate: "",
    currency: DEFAULT_SETTINGS.homeCurrency,
    fxRate: 1,
    client: { name: "", email: "", address: "", type: "local" },
    items: [],
    discountPct: 0,
    taxPct: 0,
    taxLabel: "VAT",
    depositPct: 0,
    notes: "",
  };
  const merged = { ...base, ...doc, client: { ...base.client, ...doc.client } };
  return isUuidLike(merged.id) ? merged : { ...merged, id: makeId() };
}

function isUuidLike(id: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}

/** A blank draft nobody has typed into yet is not worth a row. */
export function isWorthSaving(doc: Invoice): boolean {
  return doc.items.length > 0 || doc.client.name.trim() !== "" || doc.status !== "draft";
}
