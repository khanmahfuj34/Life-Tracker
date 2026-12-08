'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowLeftRight, Home, PieChart, Plus, User } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useUiStore } from '@/stores/ui.store';

interface NavTab {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

const LEFT_TABS: readonly NavTab[] = [
  { label: 'Home', href: '/dashboard', icon: Home },
  { label: 'Transactions', href: '/transactions', icon: ArrowLeftRight },
];

const RIGHT_TABS: readonly NavTab[] = [
  { label: 'Budgets', href: '/budgets', icon: PieChart },
  { label: 'Profile', href: '/settings', icon: User },
];

export function BottomNav() {
  const pathname = usePathname();
  const router = useRouter();
  const requestNewTransaction = useUiStore((s) => s.requestNewTransaction);

  const handleQuickAdd = () => {
    requestNewTransaction();
    if (pathname !== '/transactions') {
      router.push('/transactions');
    }
  };

  const renderTab = (item: NavTab) => {
    const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
    const Icon = item.icon;

    return (
      <Link
        key={item.href}
        href={item.href}
        aria-current={isActive ? 'page' : undefined}
        className={cn(
          'relative flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-[18px] px-1 py-1.5 text-center transition-all duration-200 select-none active:scale-95',
          isActive
            ? 'clay-nav-active text-[#0B944F] font-bold dark:text-emerald-300'
            : 'text-slate-600 hover:text-foreground dark:text-slate-400',
        )}
      >
        <Icon
          className={cn(
            'h-[19px] w-[19px] shrink-0 transition-transform duration-200',
            isActive ? 'stroke-[2.2] scale-105' : 'stroke-[1.75]',
          )}
        />
        <span className="max-w-full whitespace-nowrap text-[10px] leading-tight tracking-[-0.01em] min-[390px]:text-[10.5px]">
          {item.label}
        </span>
      </Link>
    );
  };

  return (
    <nav
      aria-label="Bottom navigation"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 lg:hidden"
    >
      <div className="pointer-events-auto relative mx-auto max-w-lg">
        {/* Smooth 3D Curved White/Dark Dock Backdrop with Center Upward Cradle */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -top-5 bottom-0 overflow-visible"
        >
          <svg
            viewBox="0 0 400 90"
            preserveAspectRatio="none"
            className="h-full w-full drop-shadow-[0_-10px_24px_rgba(15,28,30,0.09)] dark:drop-shadow-[0_-10px_28px_rgba(0,0,0,0.52)]"
          >
            <path
              d="M 0,38 C 0,23 12,17 28,17 L 142,17 C 160,17 170,2 200,2 C 230,2 240,17 258,17 L 372,17 C 388,17 400,23 400,38 L 400,90 L 0,90 Z"
              className="fill-white/96 dark:fill-[#111c25]/96"
            />
            <path
              d="M 0,38 C 0,23 12,17 28,17 L 142,17 C 160,17 170,2 200,2 C 230,2 240,17 258,17 L 372,17 C 388,17 400,23 400,38"
              fill="none"
              strokeWidth="1.4"
              className="stroke-white dark:stroke-white/10"
            />
          </svg>
        </div>

        {/* Navigation Grid */}
        <div className="relative z-10 grid grid-cols-5 items-end gap-0.5 px-1.5 pt-1.5 pb-[calc(0.55rem+env(safe-area-inset-bottom,0px))] min-[390px]:gap-1 min-[390px]:px-2.5">
          {LEFT_TABS.map(renderTab)}

          {/* Center Floating 3D Glossy Emerald '+' FAB */}
          <div className="flex flex-col items-center justify-end pb-1.5">
            <button
              type="button"
              onClick={handleQuickAdd}
              aria-label="Add new transaction"
              className="clay-fab -mt-8 flex h-[54px] w-[54px] cursor-pointer items-center justify-center rounded-full text-white transition-all duration-150 select-none hover:brightness-105 active:translate-y-[1px] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 min-[390px]:h-[56px] min-[390px]:w-[56px]"
            >
              <Plus className="h-7 w-7 stroke-[2.8]" />
            </button>
          </div>

          {RIGHT_TABS.map(renderTab)}
        </div>
      </div>
    </nav>
  );
}
