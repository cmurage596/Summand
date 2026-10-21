export type Level = "junior" | "mid" | "senior" | "lead";
export type Complexity = "simple" | "standard" | "complex" | "critical";
export type Stack = "nocode" | "modern" | "mobile" | "cloud";
export type Commitment = "flexible" | "standard" | "priority" | "rush";
export type ClientType = "local" | "corporate" | "international";

export interface Multipliers {
  complexity: Record<Complexity, number>;
  stack: Record<Stack, number>;
  commitment: Record<Commitment, number>;
  clientType: Record<ClientType, number>;
}

/** Everything the pricing engine needs to know about you. Rates are in your home currency. */
export interface PricingSettings {
  homeCurrency: string;
  level: Level;
  hourlyRate: number;
  /** Extra time added to every estimate for revisions and unknowns, e.g. 15 = +15%. */
  bufferPct: number;
  multipliers: Multipliers;
}

/** Billable work, priced from hours and the four factors. */
export interface WorkItem {
  id: string;
  kind: "work";
  description: string;
  hours: number;
  complexity: Complexity;
  stack: Stack;
  commitment: Commitment;
  /** Market minimum for this kind of job, in home currency. The line never prices below it. */
  floor?: number;
  /** Where the hours came from, e.g. a GitHub import summary. Shown only in the private breakdown. */
  source?: string;
}

/** A flat-priced deliverable such as CMS setup or a retainer month, in home currency. */
export interface FixedItem {
  id: string;
  kind: "fixed";
  description: string;
  quantity: number;
  unitPrice: number;
}

/**
 * A third-party charge passed on to the client (hosting, domain, email, APIs), in home currency.
 * Entered by hand from the provider's bill; printed in its own section, apart from your services.
 */
export interface CostItem {
  id: string;
  kind: "cost";
  description: string;
  /** Who bills it, e.g. "Vercel", "Supabase", "Safaricom". Printed next to the description. */
  provider?: string;
  /** What the charge covers, e.g. "Nov 2026" or "1 year". */
  period?: string;
  amount: number;
  markupPct: number;
}

export type LineItem = WorkItem | FixedItem | CostItem;

export interface Client {
  name: string;
  email: string;
  address: string;
  type: ClientType;
}

/** A client kept in your client list, to reuse on new quotes and invoices. */
export interface SavedClient extends Client {
  id: string;
}

export type DocumentKind = "quote" | "invoice";
export type DocumentStatus = "draft" | "sent" | "accepted" | "paid" | "void";

/** A quote or an invoice. Both are priced the same way. */
export interface Invoice {
  id: string;
  kind: DocumentKind;
  status: DocumentStatus;
  number: string;
  issueDate: string;
  dueDate: string;
  /** ISO 4217 code the invoice is billed in. */
  currency: string;
  /** Units of invoice currency per 1 unit of home currency. 1 when they match. */
  fxRate: number;
  client: Client;
  /** The saved client this document was made for, if any. `client` is the copy printed on it. */
  clientId?: string;
  /** For an invoice made from a quote, that quote's id. */
  quoteId?: string;
  items: LineItem[];
  discountPct: number;
  taxPct: number;
  taxLabel: string;
  depositPct: number;
  notes: string;
}
