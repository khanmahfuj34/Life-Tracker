import Link from 'next/link';
import { CreditCard, ShieldCheck, WifiOff } from 'lucide-react';
import { AuthGuard } from '@/components/auth/auth-guard';
import { ThemeToggle } from '@/components/layout/theme-toggle';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard mode="guest">
      <div className="relative flex min-h-screen flex-col justify-between bg-background lg:grid lg:grid-cols-2">
      <div className="absolute right-4 top-4 z-10">
        <ThemeToggle />
      </div>

      {/* Left Brand Panel */}
      <div className="hidden flex-col justify-between border-r border-border bg-card p-10 lg:flex">
        <Link href="/dashboard" className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <CreditCard className="h-5 w-5" />
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight">Life Tracker</span>
            <p className="text-xs text-muted-foreground">Personal Finance PWA</p>
          </div>
        </Link>

        <div className="max-w-md space-y-6">
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Take control of your money. Understand your life.
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Track BDT income, expenses, wallets, budgets, savings goals, debts, and bills with
            exact poisha accounting and full offline synchronization.
          </p>
          <div className="space-y-3 pt-2">
            <div className="flex items-start gap-3 rounded-lg border border-border bg-background/60 p-3.5">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
              <div>
                <p className="text-sm font-medium">Bank-grade session security</p>
                <p className="text-xs text-muted-foreground">
                  Argon2id password hashing, in-memory JWTs, and rotating HttpOnly refresh tokens.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-lg border border-border bg-background/60 p-3.5">
              <WifiOff className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
              <div>
                <p className="text-sm font-medium">Offline-first transaction ledger</p>
                <p className="text-xs text-muted-foreground">
                  Record expenses anytime in IndexedDB and sync idempotently when back online.
                </p>
              </div>
            </div>
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          Built for clarity across mobile, tablet, and desktop.
        </p>
      </div>

      {/* Right Auth Form Panel */}
      <div className="flex flex-1 items-center justify-center p-6 sm:p-10">{children}</div>
      </div>
    </AuthGuard>
  );
}
