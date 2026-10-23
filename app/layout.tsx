import type { Metadata } from "next";
import Link from "next/link";
import { AccountBar } from "@/components/AccountBar";
import { AppStateProvider } from "@/components/AppState";
import { ThemeToggle } from "@/components/ThemePicker";
import { BRAND } from "@/lib/brand";
import { THEME_SCRIPT } from "@/lib/theme";
import "./globals.css";

export const metadata: Metadata = {
  title: BRAND.tagline,
  description: "Quotes and invoices priced by the work: level, tools, time and commitment.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // The theme script sets data-theme on <html> before React loads, so React must not treat it as a mismatch.
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <AppStateProvider>
          <header className="no-print border-b-[3px] border-accent-2 bg-surface">
            <nav className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
              <Link href="/" className="text-lg font-semibold tracking-tight text-accent">
                {BRAND.name} <span className="text-xs font-normal text-muted">by {BRAND.by}</span>
              </Link>
              <Link href="/" className="text-sm text-muted hover:text-ink">
                Editor
              </Link>
              <Link href="/documents" className="text-sm text-muted hover:text-ink">
                Quotes &amp; invoices
              </Link>
              <Link href="/settings" className="text-sm text-muted hover:text-ink">
                Settings
              </Link>
              <div className="ml-auto flex items-center gap-3">
                <AccountBar />
                <ThemeToggle />
              </div>
            </nav>
          </header>
          <main className="mx-auto max-w-7xl px-4 py-6">{children}</main>
        </AppStateProvider>
      </body>
    </html>
  );
}
