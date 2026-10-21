import { roundMoney } from "../currency";
import type { ClientType, Invoice, LineItem, PricingSettings, WorkItem } from "./types";

export interface WorkBreakdown {
  estimatedHours: number;
  billedHours: number;
  rate: number;
  complexity: number;
  stack: number;
  commitment: number;
  clientType: number;
  formulaAmount: number;
  floor: number;
  floorApplied: boolean;
}

export interface PricedLine {
  item: LineItem;
  amount: number;
  /** Only work items have a factor breakdown. */
  breakdown?: WorkBreakdown;
}

export interface InvoiceTotals {
  lines: PricedLine[];
  /** Your work and fixed items. Discount and tax apply to these. */
  services: PricedLine[];
  servicesSubtotal: number;
  /** Third-party charges passed on at the entered amount; the provider's own tax is already in it. */
  thirdParty: PricedLine[];
  thirdPartySubtotal: number;
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  deposit: number;
  balance: number;
}

/** Price one work item in invoice currency: hours × rate × complexity × stack × commitment × client type. */
export function priceWorkItem(
  item: WorkItem,
  settings: PricingSettings,
  clientType: ClientType,
  fxRate: number,
  currency: string,
): PricedLine {
  const m = settings.multipliers;
  const billedHours = Math.max(0, item.hours) * (1 + settings.bufferPct / 100);
  const rate = settings.hourlyRate * fxRate;
  const factors = {
    complexity: m.complexity[item.complexity],
    stack: m.stack[item.stack],
    commitment: m.commitment[item.commitment],
    clientType: m.clientType[clientType],
  };
  const formulaAmount = billedHours * rate * factors.complexity * factors.stack * factors.commitment * factors.clientType;
  const floor = (item.floor ?? 0) * fxRate;
  const floorApplied = floor > formulaAmount;
  return {
    item,
    amount: roundMoney(floorApplied ? floor : formulaAmount, currency),
    breakdown: {
      estimatedHours: item.hours,
      billedHours,
      rate,
      ...factors,
      formulaAmount,
      floor,
      floorApplied,
    },
  };
}

export function priceLine(item: LineItem, settings: PricingSettings, invoice: Invoice): PricedLine {
  const { fxRate, currency } = invoice;
  switch (item.kind) {
    case "work":
      return priceWorkItem(item, settings, invoice.client.type, fxRate, currency);
    case "fixed":
      return { item, amount: roundMoney(item.quantity * item.unitPrice * fxRate, currency) };
    case "cost":
      return { item, amount: roundMoney(item.amount * (1 + item.markupPct / 100) * fxRate, currency) };
  }
}

export function priceInvoice(invoice: Invoice, settings: PricingSettings): InvoiceTotals {
  const c = invoice.currency;
  const lines = invoice.items.map((item) => priceLine(item, settings, invoice));
  const sum = (ls: PricedLine[]) => roundMoney(ls.reduce((acc, l) => acc + l.amount, 0), c);
  const services = lines.filter((l) => l.item.kind !== "cost");
  const thirdParty = lines.filter((l) => l.item.kind === "cost");
  const servicesSubtotal = sum(services);
  const thirdPartySubtotal = sum(thirdParty);
  const subtotal = roundMoney(servicesSubtotal + thirdPartySubtotal, c);
  // Discount and tax are yours to give and charge, so they touch only your services.
  const discount = roundMoney((servicesSubtotal * invoice.discountPct) / 100, c);
  const tax = roundMoney(((servicesSubtotal - discount) * invoice.taxPct) / 100, c);
  const total = roundMoney(servicesSubtotal - discount + tax + thirdPartySubtotal, c);
  const deposit = roundMoney((total * invoice.depositPct) / 100, c);
  return {
    lines,
    services,
    servicesSubtotal,
    thirdParty,
    thirdPartySubtotal,
    subtotal,
    discount,
    tax,
    total,
    deposit,
    balance: roundMoney(total - deposit, c),
  };
}
