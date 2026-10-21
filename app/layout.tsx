import type { Metadata } from "next";
import Link from "next/link";
import { AccountBar } from "@/components/AccountBar";
import { AppStateProvider } from "@/components/AppState";
import "./globals.css";

export const metadata: Metadata = {
  title: "Quotient",
  description: "Invoices priced by the work: level, tools, time and commitment.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AppStateProvider>
          <header className="no-print border-b border-line bg-surface">
            <nav className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
              <Link href="/" className="text-lg font-semibold tracking-tight">
                Quotient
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
              <AccountBar />
            </nav>
          </header>
          <main className="mx-auto max-w-7xl px-4 py-6">{children}</main>
        </AppStateProvider>
      </body>
    </html>
  );
}
