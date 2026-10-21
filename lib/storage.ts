"use client";

import { DEFAULT_SETTINGS } from "./pricing/defaults";
import type { Invoice, PricingSettings } from "./pricing/types";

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
}

export interface AppState {
  profile: Profile;
  pricing: PricingSettings;
  invoice: Invoice;
}

const KEY = "quotient:v1";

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
};

export function newId(): string {
  return Math.random().toString(36).slice(2, 10);
}

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function newInvoice(profile: Profile, pricing: PricingSettings): Invoice {
  const today = new Date();
  const due = new Date(today.getTime() + 14 * 86_400_000);
  return {
    id: newId(),
    number: `${profile.invoicePrefix}${String(profile.nextInvoiceNumber).padStart(4, "0")}`,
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

export function loadState(): AppState {
  const fallback = (): AppState => ({
    profile: DEFAULT_PROFILE,
    pricing: DEFAULT_SETTINGS,
    invoice: newInvoice(DEFAULT_PROFILE, DEFAULT_SETTINGS),
  });
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return fallback();
    const saved = JSON.parse(raw) as Partial<AppState>;
    const base = fallback();
    return {
      profile: { ...base.profile, ...saved.profile },
      pricing: { ...base.pricing, ...saved.pricing, multipliers: { ...base.pricing.multipliers, ...saved.pricing?.multipliers } },
      invoice: saved.invoice ?? base.invoice,
    };
  } catch {
    return fallback();
  }
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Storage can be unavailable (private mode); the app still works for the session.
  }
}
