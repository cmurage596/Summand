# Summand

Invoices priced by the work itself: your level, the tools used, the time taken and the commitment the client needs.

Each work line is priced as:

```
hours × (1 + buffer) × hourly rate × level of work × stack × commitment × client type
```

and never below the market floor you set for that kind of job. Fixed items (CMS setup, a retainer month) sit beside the work lines as services. Third-party charges (hosting, domain) are entered by hand as an amount and print in their own section with their own subtotal. Discount and tax apply to your services only; third-party charges are passed on as entered. The deposit split comes last.

The defaults come from research on what Kenyan developers charge (October 2026), and every number is editable in Settings.

## Run it

```bash
npm install
cp .env.example .env.local   # optional: add Supabase keys, see docs/SUPABASE.md
npm run dev        # http://localhost:3000
npm test           # pricing engine, GitHub effort and database mapping tests
npm run build
```

## What it does

- **Any currency.** Rates are set in your home currency (KES by default). Invoices can be billed in any ISO currency, with a live exchange rate from open.er-api.com that you can override.
- **GitHub effort import.** Point it at a repo (and optionally a date range) and it estimates hours from commit timestamps, suggests the level of work and stack from `package.json` and the file tree, and lets you leave out other people's commits. Private repos need a read-only fine-grained token in Settings.
- **Private breakdown.** Next to the invoice you see how each factor moved the price and whether the market floor kicked in. It never prints.
- **Print / save as PDF** through the browser's print dialog.
- **Its own logo.** A Σ (the sign for a sum) with a dot for the summand, the term being added. It sits in the top bar, on the sign-in screen, in the browser tab and, in grey, at the foot of every printed quote and invoice.
- **Two colour themes.** Lamu (ocean blue, seafoam, coral on shell white; the default) and Vinyl (oxblood, mustard, olive on cream), each with a dark version. Light, Dark or Auto (follows the phone or computer setting, the default) sits next to them. Both are switched from the account menu (your initial, top right) or in Settings and remembered per browser. Printed quotes and invoices always stay light.
- **Quotes and invoices, saved.** Every quote and invoice is kept (with status: draft, sent, accepted, paid, void), clients can be saved and reused, and a quote turns into an invoice in one click.
- **Accounts on Supabase.** With Supabase keys set, you sign in (password or emailed link) and everything is stored in Postgres, protected by row-level security so each account sees only its own data. Setup steps: [docs/SUPABASE.md](docs/SUPABASE.md).
- **Works without a backend.** Leave the keys out and Summand runs browser-only, saving to localStorage. Data saved that way (including from v1) can be copied into an account after signing in.

## Where things live

| What | Where |
| --- | --- |
| Pricing types, defaults (rates, multipliers, floors) | `lib/pricing/` |
| Pricing engine | `lib/pricing/engine.ts` |
| Currency formatting and exchange rates | `lib/currency.ts` |
| GitHub effort estimate and stack/level suggestions | `lib/github.ts` |
| Profile and new-document defaults | `lib/storage.ts` |
| Saving: browser and Supabase stores | `lib/store.ts` |
| App types ↔ database rows | `lib/db.ts` |
| Supabase client (null when keys are missing) | `lib/supabase.ts` |
| Database schema and row-level security | `supabase/migrations/` |
| Invoice editor, preview, GitHub import | `components/` |
| Colour themes and light/dark mode (ids in `lib/theme.ts`, colours in `app/globals.css`) | `lib/theme.ts` |
| Logo: the Σ mark and the outlined "summand" wordmark, in theme colours | `components/Logo.tsx` |
| Browser tab and home-screen icons (Lamu colours; keep in step with the logo) | `app/icon.svg`, `app/favicon.ico`, `app/apple-icon.png` |
| Pages | `app/` |

The pricing engine has no UI or browser dependencies, so it can move to a server or API unchanged. Prices are worked out in the app; the database stores the inputs (hours, factors, rates), not the totals.
