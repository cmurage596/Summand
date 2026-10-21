import type { DocumentKind, Invoice, PricingSettings } from "./pricing/types";

/** Who you are and how you get paid. Printed on every invoice. */
export interface Profile {
  name: string;
  email: string;
  phone: string;
  address: string;
  kraPin: string;
  paymentDetails: string;
  githubToken: string;
  nextInvoiceNumber: number;
  invoicePrefix: string;
  nextQuoteNumber: number;
  quotePrefix: string;
}

export const DEFAULT_PROFILE: Profile = {
  name: "",
  email: "",
  phone: "",
  address: "Nairobi, Kenya",
  kraPin: "",
  paymentDetails: "M-Pesa Till/Paybill: \nBank: \nAccount name: \nAccount number: ",
  githubToken: "",
  nextInvoiceNumber: 1,
  invoicePrefix: "INV-",
  nextQuoteNumber: 1,
  quotePrefix: "QUO-",
};

export function newId(): string {
  return Math.random().toString(36).slice(2, 10);
}

/** Ids for rows that are stored in the database (documents, clients). */
export function newUuid(): string {
  return crypto.randomUUID();
}

export function isUuid(id: string | undefined): boolean {
  return !!id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}

export function documentNumber(profile: Profile, kind: DocumentKind): string {
  const [prefix, n] = kind === "quote" ? [profile.quotePrefix, profile.nextQuoteNumber] : [profile.invoicePrefix, profile.nextInvoiceNumber];
  return `${prefix}${String(n).padStart(4, "0")}`;
}

/** The profile after a document number has been used. */
export function bumpNumber(profile: Profile, kind: DocumentKind): Profile {
  return kind === "quote" ? { ...profile, nextQuoteNumber: profile.nextQuoteNumber + 1 } : { ...profile, nextInvoiceNumber: profile.nextInvoiceNumber + 1 };
}

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function newInvoice(profile: Profile, pricing: PricingSettings, kind: DocumentKind = "invoice"): Invoice {
  const today = new Date();
  const due = new Date(today.getTime() + 14 * 86_400_000);
  return {
    id: newUuid(),
    kind,
    status: "draft",
    number: documentNumber(profile, kind),
    issueDate: isoDate(today),
    dueDate: isoDate(due),
    currency: pricing.homeCurrency,
    fxRate: 1,
    client: { name: "", email: "", address: "", type: "local" },
    items: [],
    discountPct: 0,
    taxPct: 0,
    taxLabel: "VAT",
    depositPct: 50,
    notes: "50% deposit before work starts, balance on delivery. Thank you for your business.",
  };
}
