import Link from "next/link";
import { AccountBar } from "@/components/AccountBar";
import { AccountGate } from "@/components/AppState";
import { Logo } from "@/components/Logo";
import { BRAND } from "@/lib/brand";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AccountGate>
      <header className="no-print border-b-[3px] border-accent-2 bg-surface">
        <nav className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <Link href="/" className="flex items-center gap-2 text-ink">
            <Logo markClass="h-7 w-7" wordClass="h-[19px]" />
            <span className="mb-0.5 self-end text-xs text-muted">by {BRAND.by}</span>
          </Link>
          <Link href="/editor" className="text-sm text-muted hover:text-ink">
            Editor
          </Link>
          <Link href="/documents" className="text-sm text-muted hover:text-ink">
            Quotes &amp; invoices
          </Link>
          <AccountBar />
        </nav>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6">{children}</main>
    </AccountGate>
  );
}
