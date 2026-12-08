'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ArrowLeftRight,
  BarChart3,
  CalendarClock,
  CloudOff,
  HandCoins,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  PiggyBank,
  Plus,
  RefreshCw,
  Settings,
  Tags,
  Target,
  Wallet,
  Wifi,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Leaf3DIcon } from '@/components/ui/illustrations-3d';
import { cn } from '@/lib/utils';
import { syncNow } from '@/offline/sync-engine';
import { authService } from '@/services/auth.service';
import { useAuthStore } from '@/stores/auth.store';
import { useOfflineStore } from '@/stores/offline.store';
import { useUiStore } from '@/stores/ui.store';
import { BottomNav } from './bottom-nav';
import { ThemeToggle } from './theme-toggle';

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: readonly NavItem[] = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Transactions', href: '/transactions', icon: ArrowLeftRight },
  { label: 'Wallets', href: '/wallets', icon: Wallet },
  { label: 'Categories', href: '/categories', icon: Tags },
  { label: 'Budgets', href: '/budgets', icon: Target },
  { label: 'Savings', href: '/savings', icon: PiggyBank },
  { label: 'Debts', href: '/debts', icon: HandCoins },
  { label: 'Bills', href: '/bills', icon: CalendarClock },
  { label: 'Analytics', href: '/analytics', icon: BarChart3 },
  { label: 'Settings', href: '/settings', icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    sidebarCollapsed,
    mobileMenuOpen,
    toggleSidebar,
    setMobileMenuOpen,
    requestNewTransaction,
  } = useUiStore();
  const { isOnline, pendingCount, isSyncing } = useOfflineStore();
  const user = useAuthStore((s) => s.user);
  const [headerScrolled, setHeaderScrolled] = React.useState(false);

  React.useEffect(() => {
    const onScroll = () => setHeaderScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const initials = React.useMemo(() => {
    if (!user?.name) return 'LT';
    return user.name
      .split(' ')
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
  }, [user]);

  const handleLogout = async () => {
    await authService.logout();
    router.push('/login');
  };

  const handleQuickAdd = () => {
    requestNewTransaction();
    if (pathname !== '/transactions') {
      router.push('/transactions');
    }
  };

  const renderNavLinks = (collapsed = false, onNavigate?: () => void) => (
    <nav className="flex-1 space-y-1.5 px-3 py-3.5" aria-label="Primary navigation">
      {NAV_ITEMS.map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              'flex min-h-[44px] items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition-all duration-150 active:scale-[0.98]',
              active
                ? 'clay-tab-active text-white'
                : 'text-muted-foreground hover:bg-secondary/80 hover:text-foreground',
              collapsed && 'justify-center px-2',
            )}
            title={collapsed ? item.label : undefined}
          >
            <Icon className="h-4 w-4 shrink-0" />
            {!collapsed && <span>{item.label}</span>}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="relative flex min-h-[100dvh]">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden border-r border-border/70 bg-card/85 backdrop-blur-md transition-all duration-200 lg:flex lg:flex-col',
          sidebarCollapsed ? 'lg:w-[74px]' : 'lg:w-64',
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-border/70 px-4">
          <Link href="/dashboard" className="flex items-center gap-2.5 overflow-hidden">
            <div className="clay-icon-mint flex h-9 w-9 shrink-0 items-center justify-center rounded-xl">
              <Leaf3DIcon className="h-5 w-5" />
            </div>
            {!sidebarCollapsed && (
              <div className="flex flex-col">
                <span className="text-sm font-extrabold tracking-tight text-foreground">
                  Life Tracker
                </span>
                <span className="text-[11px] font-medium text-muted-foreground">
                  Personal Finance
                </span>
              </div>
            )}
          </Link>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 min-h-[32px] min-w-[32px] shrink-0 rounded-xl"
            onClick={toggleSidebar}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </Button>
        </div>
        {renderNavLinks(sidebarCollapsed)}
        {!sidebarCollapsed && (
          <div className="border-t border-border/70 p-3.5">
            <div className="clay-card rounded-2xl p-3 text-xs">
              <div className="flex items-center justify-between font-semibold">
                <span>Currency</span>
                <span className="font-mono text-primary">BDT (৳)</span>
              </div>
              <p className="mt-1 text-muted-foreground">Poisha-exact ledger accounting</p>
            </div>
          </div>
        )}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex h-[100dvh] w-72 max-w-[82vw] flex-col overflow-y-auto border-r border-border/70 bg-card/98 pt-[env(safe-area-inset-top,0px)] pb-[env(safe-area-inset-bottom,0px)] shadow-2xl backdrop-blur-xl">
            <div className="flex h-16 items-center justify-between border-b border-border/60 px-4">
              <Link
                href="/dashboard"
                className="flex items-center gap-2.5"
                onClick={() => setMobileMenuOpen(false)}
              >
                <div className="clay-icon-mint flex h-9 w-9 items-center justify-center rounded-xl">
                  <Leaf3DIcon className="h-5 w-5" />
                </div>
                <span className="text-base font-extrabold tracking-tight">Life Tracker</span>
              </Link>
              <button
                type="button"
                className="clay-circle flex h-10 w-10 min-h-[40px] min-w-[40px] items-center justify-center rounded-full text-foreground active:scale-95"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {renderNavLinks(false, () => setMobileMenuOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header
          className={cn(
            'sticky top-0 z-30 pt-[env(safe-area-inset-top,0px)] transition-colors duration-200 lg:border-b lg:border-border/60 lg:bg-background/80 lg:backdrop-blur-xl',
            headerScrolled
              ? 'bg-background/85 shadow-[0_6px_18px_-10px_rgba(15,28,30,0.16)] backdrop-blur-xl'
              : 'bg-transparent',
          )}
        >
          <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-2 px-4 sm:h-16 sm:px-5 lg:px-6">
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                className="clay-circle flex h-10 w-10 min-h-[40px] min-w-[40px] shrink-0 cursor-pointer items-center justify-center rounded-full text-foreground transition-all duration-150 select-none active:translate-y-[1px] active:scale-95 lg:hidden"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
              >
                <Menu className="h-[18px] w-[18px]" />
              </button>

              {/* 3D Clay Online/Offline & Pending Sync Indicator */}
              <div className="flex min-w-0 items-center gap-2">
                <div
                  className={cn(
                    'inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold tracking-tight select-none',
                    isOnline
                      ? 'clay-online-pill text-[#088A4B] dark:text-emerald-300'
                      : 'clay-offline-pill text-amber-800 dark:text-amber-300',
                  )}
                >
                  {isOnline ? (
                    <Wifi className="h-3.5 w-3.5 shrink-0 stroke-[2.4]" />
                  ) : (
                    <CloudOff className="h-3.5 w-3.5 shrink-0 stroke-[2.2]" />
                  )}
                  <span>{isOnline ? 'Online' : 'Offline'}</span>
                </div>

                {pendingCount > 0 && (
                  <button
                    type="button"
                    className="clay-circle inline-flex h-9 cursor-pointer items-center gap-1 rounded-full px-3 text-xs font-semibold text-foreground transition-transform active:scale-95 disabled:opacity-50"
                    onClick={() => void syncNow()}
                    disabled={!isOnline || isSyncing}
                    title="Sync pending offline transactions"
                  >
                    <RefreshCw className={cn('h-3 w-3 text-primary', isSyncing && 'animate-spin')} />
                    <span className="tabular-nums">{pendingCount}</span>
                  </button>
                )}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2.5">
              <button
                type="button"
                onClick={handleQuickAdd}
                className="clay-tab-active hidden h-10 cursor-pointer items-center gap-1.5 rounded-full px-4 text-xs font-bold text-white transition-all duration-150 hover:brightness-105 active:scale-95 lg:inline-flex"
              >
                <Plus className="h-4 w-4 stroke-[2.6]" />
                <span>Add Transaction</span>
              </button>

              <ThemeToggle />

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="clay-avatar flex h-10 w-10 min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center rounded-full text-xs font-extrabold tracking-tight text-[#07713E] transition-all duration-150 select-none hover:brightness-[0.98] active:translate-y-[1px] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:text-emerald-200"
                    aria-label="User menu"
                  >
                    {initials}
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="clay-card rounded-2xl border-0 p-1.5">
                  <div className="px-2.5 py-2">
                    <p className="text-sm font-semibold">{user?.name ?? 'Guest Session'}</p>
                    <p className="text-xs text-muted-foreground">
                      {user?.email ?? 'Sign in to sync across devices'}
                    </p>
                  </div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild className="rounded-xl">
                    <Link href="/settings">
                      <Settings className="h-4 w-4" />
                      Settings
                    </Link>
                  </DropdownMenuItem>
                  {user ? (
                    <DropdownMenuItem
                      onClick={() => void handleLogout()}
                      className="rounded-xl text-destructive"
                    >
                      <LogOut className="h-4 w-4" />
                      Sign out
                    </DropdownMenuItem>
                  ) : (
                    <DropdownMenuItem asChild className="rounded-xl">
                      <Link href="/login">Sign in</Link>
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-3.5 pt-0.5 pb-[calc(6.75rem+env(safe-area-inset-bottom,0px))] min-[390px]:px-4 sm:px-5 sm:pt-3 lg:px-6 lg:py-6">
          {children}
        </main>
      </div>

      <BottomNav />
    </div>
  );
}
