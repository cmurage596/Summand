# Quotient

Invoices priced by the work itself: your level, the tools used, the time taken and the commitment the client needs.

Each work line is priced as:

```
hours × (1 + buffer) × hourly rate × level of work × stack × commitment × client type
```

and never below the market floor you set for that kind of job. Fixed items (CMS setup, a retainer month) and pass-through costs (domains, hosting, APIs) sit beside the work lines. Discount, tax and a deposit split come last.

The defaults come from research on what Kenyan developers charge (October 2026), and every number is editable in Settings.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # pricing engine and GitHub effort tests
npm run build
```

## What it does

- **Any currency.** Rates are set in your home currency (KES by default). Invoices can be billed in any ISO currency, with a live exchange rate from open.er-api.com that you can override.
- **GitHub effort import.** Point it at a repo (and optionally a date range) and it estimates hours from commit timestamps, suggests the level of work and stack from `package.json` and the file tree, and lets you leave out other people's commits. Private repos need a read-only fine-grained token in Settings.
- **Private breakdown.** Next to the invoice you see how each factor moved the price and whether the market floor kicked in. It never prints.
- **Print / save as PDF** through the browser's print dialog.
- Everything is stored in your browser's localStorage. There is no backend yet.

## Where things live

| What | Where |
| --- | --- |
| Pricing types, defaults (rates, multipliers, floors) | `lib/pricing/` |
| Pricing engine | `lib/pricing/engine.ts` |
| Currency formatting and exchange rates | `lib/currency.ts` |
| GitHub effort estimate and stack/level suggestions | `lib/github.ts` |
| Saved state | `lib/storage.ts` |
| Invoice editor, preview, GitHub import | `components/` |
| Pages | `app/` |

The pricing engine has no UI or browser dependencies, so it can move to a server or API unchanged when Quotient gets accounts.
