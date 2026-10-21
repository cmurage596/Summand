import type { Commitment, Complexity, ClientType, Level, Multipliers, PricingSettings, Stack } from "./types";

// Multipliers and rates come from the Kenyan market research (Oct 2026). All are editable in Settings.

export const DEFAULT_MULTIPLIERS: Multipliers = {
  complexity: { simple: 0.8, standard: 1, complex: 1.3, critical: 1.6 },
  stack: { nocode: 0.9, modern: 1, mobile: 1.15, cloud: 1.3 },
  commitment: { flexible: 0.9, standard: 1, priority: 1.25, rush: 1.5 },
  // International: mid-level Kenyan devs earn ~$23/hr on contracts vs ~$15.50 at the local KES rate.
  clientType: { local: 1, corporate: 1.3, international: 1.5 },
};

export const LABELS = {
  level: { junior: "Junior (0–2 yrs)", mid: "Mid (2–5 yrs)", senior: "Senior (5–8 yrs)", lead: "Lead / specialist (8+ yrs)" },
  complexity: {
    simple: "Simple: static pages, content edits",
    standard: "Standard: CRUD, forms, auth, integrations",
    complex: "Complex: custom logic, dashboards, backends",
    critical: "Critical: payments, M-Pesa, sensitive data",
  },
  stack: {
    nocode: "WordPress / HTML / no-code",
    modern: "Modern full-stack (React, Next, Astro, Node…)",
    mobile: "Mobile (Flutter, React Native)",
    cloud: "Cloud / DevOps / data / ML",
  },
  commitment: {
    flexible: "Flexible: no hard deadline",
    standard: "Standard timeline",
    priority: "Priority: tight deadline",
    rush: "Rush: under a week, evenings/weekends",
  },
  clientType: { local: "Local / SME", corporate: "Corporate / NGO / government", international: "International" },
} satisfies {
  level: Record<Level, string>;
  complexity: Record<Complexity, string>;
  stack: Record<Stack, string>;
  commitment: Record<Commitment, string>;
  clientType: Record<ClientType, string>;
};

/** Suggested hourly rate by level, for local (KES) and international (USD) work. */
export const LEVEL_RATES: Record<Level, { KES: number; USD: number }> = {
  junior: { KES: 1000, USD: 15 },
  mid: { KES: 2000, USD: 25 },
  senior: { KES: 3750, USD: 35 },
  lead: { KES: 6250, USD: 55 },
};

/** Market minimums for common Kenyan projects, in KES. Used as optional floors on work items. */
export const PROJECT_FLOORS_KES = [
  { label: "No floor", amount: 0 },
  { label: "Landing page", amount: 10000 },
  { label: "Business website (5–7 pages)", amount: 20000 },
  { label: "Site with bookings", amount: 35000 },
  { label: "E-commerce with M-Pesa", amount: 60000 },
  { label: "Custom web app", amount: 100000 },
  { label: "Mobile app", amount: 150000 },
];

/**
 * Common third-party charges. Amounts are left for you to fill in from the provider's bill,
 * since they change with the plan, the exchange rate and the provider's pricing.
 */
export const THIRD_PARTY_PRESETS: { provider: string; description: string; period: string }[] = [
  { provider: "Vercel", description: "Hosting (Pro plan)", period: "per month" },
  { provider: "Supabase", description: "Database and auth (Pro plan)", period: "per month" },
  { provider: "Cloudflare", description: "DNS, CDN and protection", period: "per month" },
  { provider: "Domain registrar", description: "Domain name renewal", period: "1 year" },
  { provider: "Google Workspace", description: "Business email", period: "per user per month" },
  { provider: "Safaricom", description: "M-Pesa Daraja API / Till setup", period: "one-off" },
  { provider: "Resend", description: "Transactional email", period: "per month" },
  { provider: "Other", description: "", period: "" },
];

/** Starting point inferred from the user's repos (Next.js, Astro, serverless work): upper mid-level. */
export const DEFAULT_SETTINGS: PricingSettings = {
  homeCurrency: "KES",
  level: "mid",
  hourlyRate: LEVEL_RATES.mid.KES,
  bufferPct: 15,
  multipliers: DEFAULT_MULTIPLIERS,
};
