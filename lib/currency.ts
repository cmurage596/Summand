const FALLBACK_CURRENCIES = ["KES", "USD", "EUR", "GBP", "UGX", "TZS", "RWF", "NGN", "ZAR", "AED", "CAD", "AUD", "INR"];

/** Every ISO 4217 currency the runtime knows about, with the common ones first. */
export function listCurrencies(): string[] {
  let all: string[];
  try {
    all = Intl.supportedValuesOf("currency");
  } catch {
    return FALLBACK_CURRENCIES;
  }
  return [...FALLBACK_CURRENCIES, ...all.filter((c) => !FALLBACK_CURRENCIES.includes(c))];
}

export function currencyName(code: string): string {
  try {
    return new Intl.DisplayNames(["en"], { type: "currency" }).of(code) ?? code;
  } catch {
    return code;
  }
}

function fractionDigits(currency: string): number {
  try {
    return new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits ?? 2;
  } catch {
    return 2;
  }
}

/** Round to the currency's minor unit (2 decimals for USD, 0 for JPY, and so on). */
export function roundMoney(amount: number, currency: string): number {
  const f = 10 ** fractionDigits(currency);
  return Math.round((amount + Number.EPSILON) * f) / f;
}

export function formatMoney(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat("en", { style: "currency", currency, currencyDisplay: "code" }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

/** Live rate from a free, keyless API. Returns units of `to` per 1 unit of `from`, or null if unavailable. */
export async function fetchFxRate(from: string, to: string): Promise<number | null> {
  if (from === to) return 1;
  try {
    const res = await fetch(`https://open.er-api.com/v6/latest/${encodeURIComponent(from)}`);
    if (!res.ok) return null;
    const data = (await res.json()) as { result?: string; rates?: Record<string, number> };
    const rate = data.rates?.[to];
    return data.result === "success" && typeof rate === "number" ? rate : null;
  } catch {
    return null;
  }
}
