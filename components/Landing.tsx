"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { BRAND } from "@/lib/brand";
import { formatMoney } from "@/lib/currency";
import { LABELS, DEFAULT_SETTINGS } from "@/lib/pricing/defaults";
import { priceWorkItem } from "@/lib/pricing/engine";
import type { ClientType, WorkItem } from "@/lib/pricing/types";

const CURRENCY = DEFAULT_SETTINGS.homeCurrency;

const SAMPLES = [
  { kind: "Quote", status: "Draft", client: "Acme Studio", title: "Landing page", wash: "color-mix(in srgb, var(--q-accent) 14%, var(--q-surface))", ink: "var(--q-accent)" },
  { kind: "Invoice", status: "Sent", client: "Acme Studio", title: "The same job, sent", wash: "color-mix(in srgb, var(--q-accent-2) 34%, var(--q-surface))", ink: "var(--q-accent)" },
  { kind: "Invoice", status: "Paid", client: "Elmvale Agency", title: "Business website", wash: "color-mix(in srgb, var(--q-accent-3) 18%, var(--q-surface))", ink: "var(--q-accent-3)" },
];

const STEPS = [
  { title: "Hours", body: "The time the work takes, with room for revisions.", wash: "var(--q-accent)" },
  { title: "The work", body: "Level, tools and how soon the client needs it.", wash: "var(--q-accent-2)" },
  { title: "The client", body: "A local shop, a company, or a client abroad.", wash: "var(--q-accent-3)" },
  { title: "The floor", body: "The total never drops below the minimum you set.", wash: "var(--q-accent)" },
];

function quote(hours: number, clientType: ClientType) {
  const item: WorkItem = {
    id: "landing",
    kind: "work",
    description: "Landing page",
    hours,
    complexity: "standard",
    stack: "modern",
    commitment: "standard",
  };
  return priceWorkItem(item, DEFAULT_SETTINGS, clientType, 1, CURRENCY);
}

export function Landing() {
  const [hours, setHours] = useState(8);
  const [clientType, setClientType] = useState<ClientType>("local");
  const [demoOpen, setDemoOpen] = useState(false);
  const priced = useMemo(() => quote(Number.isFinite(hours) ? hours : 0, clientType), [hours, clientType]);

  useEffect(() => {
    if (!demoOpen) return;
    document.getElementById("hours")?.focus();
  }, [demoOpen]);

  return (
    <div className="scroll-smooth">
      <header className="sticky top-0 z-30 border-b-[3px] border-accent-2 bg-surface/95 backdrop-blur">
        <nav className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <Link href="/" className="mr-auto flex items-center gap-2 text-ink">
            <Logo markClass="h-7 w-7" wordClass="h-[19px]" />
            <span className="mb-0.5 self-end text-xs text-muted">by {BRAND.by}</span>
          </Link>
          <a href="#example" className="text-sm text-muted hover:text-ink">
            Example
          </a>
          <a href="#method" className="text-sm text-muted hover:text-ink">
            Price
          </a>
          <a href="#breakdown" className="text-sm text-muted hover:text-ink">
            Breakdown
          </a>
          <Link href="/editor" className="btn-primary">
            Start a quote
          </Link>
        </nav>
      </header>

      <section className="relative overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0"
          aria-hidden="true"
          style={{
            backgroundImage:
              "linear-gradient(180deg, color-mix(in srgb, var(--q-accent) 18%, var(--q-canvas)), var(--q-canvas) 70%)",
          }}
        />
        <div className="pointer-events-none absolute -top-16 -left-16 h-56 w-56 rounded-full bg-accent-3/30 blur-2xl" aria-hidden="true" />
        <div className="pointer-events-none absolute top-10 right-0 h-64 w-64 rounded-full bg-accent/25 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute top-28 left-1/3 h-40 w-40 rounded-full bg-accent-2/50 blur-2xl" aria-hidden="true" />
        <svg className="pointer-events-none absolute inset-x-0 bottom-0 h-44 w-full text-accent-2" viewBox="0 0 1440 180" preserveAspectRatio="none" aria-hidden="true">
          <path fill="var(--q-accent)" opacity="0.18" d="M0 70c180 50 300-50 520-20s300 70 500 30 250-40 420-10v110H0Z" />
          <path fill="currentColor" opacity="0.85" d="M0 110c160 36 340-40 540-8s360 48 560 12 200-28 340-8v74H0Z" />
          <path fill="var(--q-accent-3)" opacity="0.35" d="M0 146c220 20 380-24 620-6s360 28 500 8 180-16 320-6v38H0Z" />
        </svg>
        <div className="relative mx-auto max-w-3xl px-4 pt-16 pb-24 text-center sm:pt-24">
          <p className="text-[11px] font-semibold tracking-[0.22em] text-accent uppercase">Quotes and invoices</p>
          <h1 className="mt-4 text-4xl font-semibold tracking-tight text-balance sm:text-6xl">
            Invoices priced by <span className="text-accent italic">the work</span>.
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-base text-muted sm:text-lg">
            Hours, the tools, the level of work and the commitment the client needs. Never below the floor you set.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link href="/editor" className="btn-primary px-4 py-2">
              Start a quote
            </Link>
            <a href="#example" className="btn bg-surface px-4 py-2">
              See an example
            </a>
          </div>
        </div>
      </section>

      <section id="example" className="mx-auto max-w-5xl scroll-mt-8 px-4 pt-16">
        <h2 className="text-2xl font-semibold tracking-tight">What the client receives</h2>
        <p className="mt-2 max-w-2xl text-sm text-muted">A quote, then an invoice, then a paid one. The workings stay off the page they see.</p>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {SAMPLES.map((sample) => (
            <article key={sample.title} className="flex flex-col gap-3 rounded-lg border border-line p-4" style={{ background: sample.wash }}>
              <div className="flex items-center gap-2 text-xs">
                <span className="rounded-full px-2 py-0.5 font-semibold tracking-wide text-on-accent uppercase" style={{ background: sample.ink }}>
                  {sample.kind}
                </span>
                <span className="text-muted">{sample.status}</span>
              </div>
              <div>
                <h3 className="font-semibold">{sample.title}</h3>
                <p className="text-sm text-muted">{sample.client}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section id="demo" className="mx-auto max-w-3xl scroll-mt-24 px-4 pt-24 text-center">
        <h2 className="text-2xl font-semibold tracking-tight">See how a price comes out</h2>
        <p className="mt-2 text-sm text-muted">Hours and the kind of client. The rest of the sum stays in the editor.</p>
        {demoOpen ? (
          <form className="mt-6 grid gap-4 rounded-2xl border border-line bg-surface p-4 text-left shadow-sm sm:grid-cols-[minmax(0,9rem)_1fr_auto] sm:items-end" onSubmit={(e) => e.preventDefault()}>
            <div>
              <label className="label" htmlFor="hours">
                Estimated hours
              </label>
              <input
                id="hours"
                className="field"
                type="number"
                min="0"
                step="0.5"
                value={hours}
                onChange={(e) => setHours(e.target.value === "" ? 0 : Number(e.target.value))}
              />
            </div>
            <div>
              <label className="label" htmlFor="client-type">
                Client type
              </label>
              <select id="client-type" className="field" value={clientType} onChange={(e) => setClientType(e.target.value as ClientType)}>
                {(Object.keys(LABELS.clientType) as ClientType[]).map((key) => (
                  <option key={key} value={key}>
                    {LABELS.clientType[key]}
                  </option>
                ))}
              </select>
            </div>
            <div className="rounded-xl bg-accent-3/15 px-4 py-2 sm:text-right">
              <p className="label">Total</p>
              <p className="text-2xl font-semibold tracking-tight text-accent" aria-live="polite">
                {formatMoney(priced.amount, CURRENCY)}
              </p>
            </div>
          </form>
        ) : (
          <button type="button" className="btn-primary mt-6 px-4 py-2" onClick={() => setDemoOpen(true)}>
            See how it works
          </button>
        )}
      </section>

      <section id="method" className="mx-auto max-w-5xl scroll-mt-8 px-4 pt-20">
        <h2 className="text-2xl font-semibold tracking-tight">How a price is made</h2>
        <p className="mt-2 max-w-2xl text-sm text-muted">Four things, in order. The editor shows the private sum. This page does not.</p>
        <ol className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step) => (
            <li key={step.title} className="card relative overflow-hidden">
              <span className="absolute inset-y-0 left-0 w-1.5" style={{ background: step.wash }} aria-hidden="true" />
              <h3 className="pl-3 font-semibold">{step.title}</h3>
              <p className="mt-2 pl-3 text-sm text-muted">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="breakdown" className="mx-auto max-w-5xl scroll-mt-8 px-4 pt-20">
        <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
          <div className="rounded-2xl bg-accent p-6 text-on-accent">
            <h2 className="text-2xl font-semibold tracking-tight">The private breakdown</h2>
            <p className="mt-3 max-w-md text-sm text-on-accent/80">
              Beside the invoice you see how each part moved the price, and whether the floor stepped in. It never prints.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
            <article className="rounded-lg border border-line p-4" style={{ background: "color-mix(in srgb, var(--q-accent-2) 28%, var(--q-surface))" }}>
              <h3 className="text-sm font-semibold">Third-party charges</h3>
              <p className="mt-2 text-sm text-muted">Hosting and a domain sit in their own section, passed on as entered.</p>
            </article>
            <article className="rounded-lg border border-line p-4" style={{ background: "color-mix(in srgb, var(--q-accent-3) 16%, var(--q-surface))" }}>
              <h3 className="text-sm font-semibold">Deposit last</h3>
              <p className="mt-2 text-sm text-muted">Discount and tax touch your services only. The deposit split comes after.</p>
            </article>
          </div>
        </div>
      </section>

      <section id="start" className="mx-auto max-w-3xl scroll-mt-8 px-4 pt-20">
        <div
          className="rounded-2xl px-6 py-10 text-center"
          style={{ background: "linear-gradient(120deg, color-mix(in srgb, var(--q-accent-2) 45%, var(--q-surface)), color-mix(in srgb, var(--q-accent-3) 22%, var(--q-surface)))" }}
        >
          <h2 className="text-2xl font-semibold tracking-tight">Open the editor</h2>
          <p className="mt-2 text-sm text-muted">It keeps the last quote on this browser. Sign in when you want the quotes kept in your account.</p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link href="/editor" className="btn-primary px-4 py-2">
              Start a quote
            </Link>
            <a href="#example" className="btn bg-surface px-4 py-2">
              See the samples
            </a>
          </div>
        </div>
      </section>

      <footer className="mx-auto mt-16 flex max-w-5xl flex-wrap items-center gap-3 border-t border-accent-2 px-4 py-8 text-sm text-muted">
        <Logo markClass="h-6 w-6" wordClass="h-4" />
        <a href={BRAND.url} className="hover:text-ink">
          {BRAND.by}
        </a>
        <Link href="/editor" className="ml-auto hover:text-ink">
          Editor
        </Link>
      </footer>
    </div>
  );
}
