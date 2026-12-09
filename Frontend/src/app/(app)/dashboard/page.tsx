'use client';

import * as React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowDownLeft,
  ArrowDownRight,
  ArrowLeftRight,
  ArrowUpRight,
  CalendarClock,
  ChevronRight,
  Landmark,
  Target,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  TransactionStatus,
  TransactionType,
  addMinor,
  calculatePercentageBasisPoints,
  formatBdt,
  subtractMinor,
} from '@/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  CoinsSprout3D,
  Leaf3DIcon,
  WalletCoinHeader3D,
  WalletCoinHero3D,
} from '@/components/ui/illustrations-3d';
import { Progress } from '@/components/ui/progress';
import { isDateInDashboardPeriod } from '@/lib/period-filter';
import { cn } from '@/lib/utils';
import { db } from '@/offline/database';
import { financeService } from '@/services/finance.service';
import { useAuthStore } from '@/stores/auth.store';
import { useOfflineStore } from '@/stores/offline.store';
import { DashboardPeriod, useUiStore } from '@/stores/ui.store';
import { CashFlowPoint, CategorySlice, DashboardCharts } from './dashboard-charts';

const PERIOD_OPTIONS: {
  value: DashboardPeriod;
  label: string;
  phrase: string;
}[] = [
  { value: 'TODAY', label: 'Today', phrase: 'today' },
  { value: 'THIS_WEEK', label: 'This Week', phrase: 'this week' },
  { value: 'THIS_MONTH', label: 'This Month', phrase: 'this month' },
  { value: 'LAST_MONTH', label: 'Last Month', phrase: 'last month' },
  { value: 'THIS_YEAR', label: 'This Year', phrase: 'this year' },
];

function getHeroAmountClass(formatted: string): string {
  if (formatted.length >= 14) {
    return 'text-[19px] min-[390px]:text-[21px] sm:text-3xl lg:text-4xl';
  }
  if (formatted.length >= 11) {
    return 'text-[22px] min-[390px]:text-[24px] sm:text-3xl lg:text-[38px]';
  }
  return 'text-[27px] min-[390px]:text-[30px] sm:text-4xl lg:text-[42px]';
}

function getKpiAmountClass(formatted: string): string {
  if (formatted.length >= 14) {
    return 'text-[14px] min-[390px]:text-[15.5px] sm:text-xl';
  }
  if (formatted.length >= 11) {
    return 'text-[16px] min-[390px]:text-[17.5px] sm:text-xl';
  }
  return 'text-[20px] min-[390px]:text-[22px] sm:text-2xl';
}

export default function DashboardPage() {
  const { dashboardPeriod, setDashboardPeriod } = useUiStore();
  const user = useAuthStore((s) => s.user);
  const accessToken = useAuthStore((s) => s.accessToken);
  const isOnline = useOfflineStore((s) => s.isOnline);
  const useLiveApi = Boolean(user && isOnline);
  const canFetchLiveApi = Boolean(user && accessToken && isOnline);

  const activePeriodMeta = React.useMemo(
    () => PERIOD_OPTIONS.find((opt) => opt.value === dashboardPeriod) ?? PERIOD_OPTIONS[2],
    [dashboardPeriod],
  );

  const summaryQuery = useQuery({
    queryKey: ['dashboard-summary', user?.id, dashboardPeriod],
    queryFn: () => financeService.getDashboardSummary(dashboardPeriod),
    enabled: canFetchLiveApi,
  });

  const cashFlowQuery = useQuery({
    queryKey: ['dashboard-cash-flow', user?.id, dashboardPeriod],
    queryFn: () => financeService.getDashboardCashFlow(dashboardPeriod),
    enabled: canFetchLiveApi,
  });

  const categoriesQuery = useQuery({
    queryKey: ['dashboard-categories', user?.id, dashboardPeriod],
    queryFn: () => financeService.getDashboardCategories(dashboardPeriod),
    enabled: canFetchLiveApi,
  });

  const recentQuery = useQuery({
    queryKey: ['transactions', 'recent', user?.id],
    queryFn: () => financeService.listTransactions({ page: 1, limit: 5 }),
    enabled: canFetchLiveApi,
  });

  const walletsQuery = useQuery({
    queryKey: ['wallets', user?.id],
    queryFn: () => financeService.listWallets(false),
    enabled: canFetchLiveApi,
  });

  const budgetsQuery = useQuery({
    queryKey: ['budgets', user?.id],
    queryFn: () => financeService.listBudgets(),
    enabled: canFetchLiveApi,
  });

  const savingsQuery = useQuery({
    queryKey: ['savings-goals', user?.id],
    queryFn: () => financeService.listSavingsGoals(),
    enabled: canFetchLiveApi,
  });

  const billsQuery = useQuery({
    queryKey: ['bills', 'upcoming', user?.id],
    queryFn: () => financeService.listUpcomingBills(),
    enabled: canFetchLiveApi,
  });

  const localWallets = useLiveQuery(() => db.wallets.toArray(), [], []);
  const localTransactions = useLiveQuery(
    () => db.transactions.orderBy('transactionDate').reverse().toArray(),
    [],
    [],
  );
  const localBudgets = useLiveQuery(() => db.budgets.toArray(), [], []);
  const localSavings = useLiveQuery(() => db.savings.toArray(), [], []);
  const localBills = useLiveQuery(() => db.bills.toArray(), [], []);

  const metrics = React.useMemo(() => {
    if (useLiveApi) {
      if (!summaryQuery.data) {
        return {
          totalBalance: 0n,
          income: 0n,
          expense: 0n,
          netSavings: 0n,
          walletCount: 0,
        };
      }
      return {
        totalBalance: BigInt(summaryQuery.data.totalBalanceMinor),
        income: BigInt(summaryQuery.data.incomeMinor),
        expense: BigInt(summaryQuery.data.expenseMinor),
        netSavings: BigInt(summaryQuery.data.netSavingsMinor),
        walletCount: summaryQuery.data.activeWalletCount,
      };
    }

    let totalBalance = 0n;
    for (const w of localWallets) {
      if (!w.isArchived) totalBalance = addMinor(totalBalance, w.balanceMinor);
    }

    let income = 0n;
    let expense = 0n;
    for (const tx of localTransactions) {
      if (tx.status !== TransactionStatus.POSTED) continue;
      if (!isDateInDashboardPeriod(tx.transactionDate, dashboardPeriod)) continue;
      if (tx.type === TransactionType.INCOME) income = addMinor(income, tx.amountMinor);
      else if (tx.type === TransactionType.EXPENSE) expense = addMinor(expense, tx.amountMinor);
    }

    return {
      totalBalance,
      income,
      expense,
      netSavings: subtractMinor(income, expense),
      walletCount: localWallets.filter((w) => !w.isArchived).length,
    };
  }, [useLiveApi, summaryQuery.data, localWallets, localTransactions, dashboardPeriod]);

  const cashFlowData: CashFlowPoint[] = React.useMemo(() => {
    if (useLiveApi) {
      if (!cashFlowQuery.data) return [];
      return cashFlowQuery.data.map((pt) => ({
        label: pt.label,
        income: Number(BigInt(pt.incomeMinor)) / 100,
        expense: Number(BigInt(pt.expenseMinor)) / 100,
      }));
    }

    const byDate = new Map<string, { income: number; expense: number }>();
    for (const tx of [...localTransactions].reverse()) {
      if (tx.status !== TransactionStatus.POSTED || tx.type === TransactionType.TRANSFER) continue;
      if (!isDateInDashboardPeriod(tx.transactionDate, dashboardPeriod)) continue;
      const day = tx.transactionDate.slice(0, 10);
      const entry = byDate.get(day) ?? { income: 0, expense: 0 };
      const majorVal = Number(BigInt(tx.amountMinor)) / 100;
      if (tx.type === TransactionType.INCOME) entry.income += majorVal;
      if (tx.type === TransactionType.EXPENSE) entry.expense += majorVal;
      byDate.set(day, entry);
    }
    return Array.from(byDate.entries()).map(([label, vals]) => ({
      label,
      income: vals.income,
      expense: vals.expense,
    }));
  }, [useLiveApi, cashFlowQuery.data, localTransactions, dashboardPeriod]);

  const categoryData: CategorySlice[] = React.useMemo(() => {
    if (useLiveApi) {
      if (!categoriesQuery.data) return [];
      return categoriesQuery.data.map((c) => ({
        name: c.name,
        value: Number(BigInt(c.amountMinor)) / 100,
        color: c.color,
      }));
    }
    const expenseSum = Number(metrics.expense) / 100;
    return expenseSum > 0 ? [{ name: 'General Expenses', value: expenseSum, color: '#0ea259' }] : [];
  }, [useLiveApi, categoriesQuery.data, metrics.expense]);

  const activeWallets = React.useMemo(() => {
    const source = useLiveApi ? (walletsQuery.data?.wallets ?? []) : localWallets;
    return source.filter((w) => !w.isArchived);
  }, [useLiveApi, walletsQuery.data, localWallets]);

  const recentItems = useLiveApi ? (recentQuery.data?.items ?? []) : localTransactions.slice(0, 5);
  const budgets = useLiveApi ? (budgetsQuery.data ?? []) : [];
  const savingsGoals = useLiveApi ? (savingsQuery.data ?? []) : localSavings;
  const upcomingBills = useLiveApi ? (billsQuery.data ?? []) : localBills;

  const formattedBalance = formatBdt(metrics.totalBalance);
  const formattedIncome = formatBdt(metrics.income);
  const formattedExpense = formatBdt(metrics.expense);
  const formattedNetSavings = formatBdt(metrics.netSavings);

  return (
    <div className="space-y-3 sm:space-y-5">
      {/* Hero Brand Header + 3D Wallet Illustration */}
      <section className="space-y-2.5 sm:space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="inline-flex items-center gap-1.5">
              <Leaf3DIcon className="h-[20px] w-[20px] sm:h-[22px] sm:w-[22px]" />
              <span className="text-[13.5px] font-bold tracking-tight text-foreground sm:text-sm">
                Life Tracker
              </span>
            </div>
            <h1 className="mt-0.5 text-[22px] font-bold leading-[1.14] tracking-[-0.025em] text-foreground min-[390px]:text-[25px] sm:text-3xl">
              Financial Overview
            </h1>
            <p className="mt-0.5 text-[11.5px] font-medium text-muted-foreground min-[390px]:text-xs sm:text-sm">
              {useLiveApi
                ? 'Live BDT ledger synced with MongoDB Atlas'
                : 'Offline-capable view backed by IndexedDB'}
            </p>
          </div>

          <WalletCoinHeader3D className="animate-float-3d -mr-1 h-[64px] w-[82px] shrink-0 min-[390px]:h-[72px] min-[390px]:w-[92px] sm:mr-0 sm:h-[88px] sm:w-[112px]" />
        </div>

        {/* 3D Clay Segmented Period Pill Bar — all 5 pills cleanly visible on 375px+ mobile */}
        <div
          role="tablist"
          aria-label="Period filter"
          className="clay-pill-bar flex w-full items-center justify-between gap-0.5 overflow-x-auto no-scrollbar rounded-full p-1 sm:gap-1 sm:p-1.5"
        >
          {PERIOD_OPTIONS.map((opt) => {
            const active = dashboardPeriod === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setDashboardPeriod(opt.value)}
                className={cn(
                  'min-h-[30px] flex-1 cursor-pointer whitespace-nowrap rounded-full px-1.5 py-1 text-[10.5px] font-semibold tracking-[-0.01em] transition-all duration-200 select-none active:scale-[0.97] min-[390px]:min-h-[32px] min-[390px]:px-2 min-[390px]:text-[11px] sm:min-h-[36px] sm:px-3.5 sm:text-xs',
                  active
                    ? 'clay-tab-active text-white'
                    : 'text-slate-600 hover:text-foreground dark:text-slate-300',
                )}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* 3D Bento KPI Stack (Exact Mobile Reference Hierarchy + Desktop Bento Grid) */}
      <section className="grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-12">
        {/* Total Balance 3D Emerald Hero Card */}
        <div className="clay-card-emerald relative overflow-hidden rounded-[24px] px-4 py-4 text-white min-[390px]:px-5 min-[390px]:py-4.5 sm:rounded-[26px] sm:p-6 lg:col-span-6 lg:row-span-2 lg:flex lg:flex-col lg:justify-center">
          {/* Top-right 3D translucent glass wallet icon — clear of the 3D wallet illustration */}
          <Link
            href="/wallets"
            aria-label="Manage wallets"
            className="clay-icon-glass absolute top-3.5 right-3.5 z-20 flex h-9 w-9 items-center justify-center rounded-[13px] text-white transition-transform duration-150 hover:scale-105 active:scale-95 sm:top-4 sm:right-4 sm:h-10 sm:w-10 sm:rounded-2xl"
          >
            <Wallet className="h-[17px] w-[17px] sm:h-[18px] sm:w-[18px]" />
          </Link>

          <div className="relative z-10 flex items-center justify-between gap-2">
            <div className="min-w-0 flex-1 pr-1">
              <p className="text-[13.5px] font-semibold tracking-tight text-white/92 sm:text-sm">
                Total Balance
              </p>
              <div
                className={cn(
                  'mt-1 font-bold leading-[1.08] tracking-[-0.025em] text-white tabular-nums break-words',
                  getHeroAmountClass(formattedBalance),
                )}
              >
                {formattedBalance}
              </div>
              <p className="mt-2 text-[11.5px] font-medium text-white/85 min-[390px]:text-xs sm:text-sm">
                Across {metrics.walletCount} active{' '}
                {metrics.walletCount === 1 ? 'wallet' : 'wallets'}
              </p>
            </div>

            <div className="pointer-events-none mr-7 -mb-2.5 flex shrink-0 items-end justify-end pt-2 min-[390px]:mr-8 sm:mr-10 sm:pt-4 lg:mr-6">
              <WalletCoinHero3D className="animate-float-3d h-[86px] w-[118px] min-[390px]:h-[96px] min-[390px]:w-[132px] sm:h-[122px] sm:w-[168px] lg:h-[138px] lg:w-[190px]" />
            </div>
          </div>
        </div>

        {/* Income & Expenses 2-Column 3D Clay Cards */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:col-span-6">
          {/* Income 3D Mint Clay Card */}
          <div className="clay-card-income relative rounded-[22px] px-3.5 py-3.5 min-[390px]:px-4 sm:rounded-[24px] sm:p-5">
            <div className="clay-icon-mint absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-[12px] text-[#09914C] min-[390px]:h-9 min-[390px]:w-9 min-[390px]:rounded-[13px] sm:top-4 sm:right-4 sm:h-10 sm:w-10 sm:rounded-2xl dark:text-emerald-300">
              <TrendingUp className="h-[17px] w-[17px] stroke-[2.5] sm:h-5 sm:w-5" />
            </div>
            <span className="block pr-9 text-[13.5px] font-bold tracking-tight text-foreground sm:pr-11 sm:text-sm">
              Income
            </span>
            <div
              className={cn(
                'mt-3 font-bold leading-tight tracking-[-0.02em] text-[#0DA356] tabular-nums break-words sm:mt-3.5 dark:text-emerald-400',
                getKpiAmountClass(formattedIncome),
              )}
            >
              {formattedIncome}
            </div>
            <p className="mt-1.5 text-[10.5px] font-medium text-muted-foreground min-[390px]:text-[11px] sm:text-xs">
              Total income {activePeriodMeta.phrase}
            </p>
          </div>

          {/* Expenses 3D Rose Clay Card */}
          <div className="clay-card-expense relative rounded-[22px] px-3.5 py-3.5 min-[390px]:px-4 sm:rounded-[24px] sm:p-5">
            <div className="clay-icon-rose absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-[12px] text-[#E6196A] min-[390px]:h-9 min-[390px]:w-9 min-[390px]:rounded-[13px] sm:top-4 sm:right-4 sm:h-10 sm:w-10 sm:rounded-2xl dark:text-rose-300">
              <ArrowDownRight className="h-[17px] w-[17px] stroke-[2.6] sm:h-5 sm:w-5" />
            </div>
            <span className="block pr-9 text-[13.5px] font-bold tracking-tight text-foreground sm:pr-11 sm:text-sm">
              Expenses
            </span>
            <div
              className={cn(
                'mt-3 font-bold leading-tight tracking-[-0.02em] text-[#E6196A] tabular-nums break-words sm:mt-3.5 dark:text-rose-400',
                getKpiAmountClass(formattedExpense),
              )}
            >
              {formattedExpense}
            </div>
            <p className="mt-1.5 text-[10.5px] font-medium text-muted-foreground min-[390px]:text-[11px] sm:text-xs">
              Total expense {activePeriodMeta.phrase}
            </p>
          </div>
        </div>

        {/* Net Savings Full-Width 3D Clay Card with Coins & Sprout */}
        <div className="clay-card flex items-center justify-between gap-3 rounded-[22px] px-4 py-3 min-[390px]:px-5 min-[390px]:py-3.5 sm:rounded-[24px] sm:px-6 sm:py-4.5 lg:col-span-6">
          <div className="min-w-0">
            <p className="text-[13.5px] font-bold tracking-tight text-foreground sm:text-sm">
              Net Savings
            </p>
            <div
              className={cn(
                'mt-0.5 text-[22px] font-bold leading-tight tracking-[-0.02em] tabular-nums break-words min-[390px]:text-[24px] sm:text-[28px]',
                metrics.netSavings < 0n ? 'text-[#E6196A] dark:text-rose-400' : 'text-foreground',
              )}
            >
              {formattedNetSavings}
            </div>
            <p className="mt-1 text-[11px] font-medium text-muted-foreground min-[390px]:text-xs sm:text-sm">
              Income minus expenses
            </p>
          </div>
          <CoinsSprout3D className="animate-float-3d h-[66px] w-[86px] shrink-0 min-[390px]:h-[72px] min-[390px]:w-[94px] sm:h-[82px] sm:w-[106px]" />
        </div>
      </section>

      {/* Cash Flow & Spending Breakdown 3D Charts */}
      <DashboardCharts
        cashFlowData={cashFlowData}
        categoryData={categoryData}
        period={dashboardPeriod}
        periodLabel={activePeriodMeta.label}
        incomeMinor={metrics.income}
        expenseMinor={metrics.expense}
      />

      {/* Wallet Overview */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <div>
            <CardTitle>Wallet Overview</CardTitle>
            <CardDescription>Active accounts & balances in BDT</CardDescription>
          </div>
          <Button variant="ghost" size="sm" asChild className="gap-1 rounded-xl">
            <Link href="/wallets">
              <span>Manage</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent>
          {activeWallets.length === 0 ? (
            <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-dashed border-border/80 bg-secondary/35 p-4 sm:flex-row sm:items-center">
              <p className="text-xs text-muted-foreground sm:text-sm">
                No active wallets yet. Create a Cash, Bank, or Mobile Banking wallet to start
                tracking balances.
              </p>
              <Button variant="outline" size="sm" asChild className="shrink-0 rounded-xl">
                <Link href="/wallets">Add Wallet</Link>
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {activeWallets.slice(0, 6).map((wallet) => (
                <Link
                  key={wallet.id}
                  href="/wallets"
                  className="flex items-center justify-between gap-3 rounded-2xl border border-border/70 bg-secondary/45 p-3 transition-all hover:bg-secondary/75 active:scale-[0.99]"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="clay-icon-mint flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#09914C] dark:text-emerald-300">
                      <Landmark className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{wallet.name}</p>
                      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
                        {wallet.type.replace('_', ' ')}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-sm font-bold tabular-nums">
                    {formatBdt(wallet.balanceMinor)}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recent Transactions + Budget Progress + Savings & Bills */}
      <section className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle>Recent Transactions</CardTitle>
              <CardDescription>Latest financial activity</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild className="gap-1 rounded-xl">
              <Link href="/transactions">
                <span>View all</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {recentItems.length === 0 ? (
              <p className="text-xs text-muted-foreground sm:text-sm">
                No transactions yet. Tap the green + button to add an entry.
              </p>
            ) : (
              <div className="space-y-2.5">
                {recentItems.slice(0, 5).map((tx) => (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-border/65 bg-secondary/30 p-2.5"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-2.5">
                      <div
                        className={cn(
                          'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
                          tx.type === TransactionType.INCOME
                            ? 'clay-icon-mint text-[#09914C] dark:text-emerald-300'
                            : tx.type === TransactionType.EXPENSE
                              ? 'clay-icon-rose text-[#E6196A] dark:text-rose-300'
                              : 'bg-secondary text-foreground',
                        )}
                      >
                        {tx.type === TransactionType.INCOME ? (
                          <ArrowDownLeft className="h-4 w-4" />
                        ) : tx.type === TransactionType.EXPENSE ? (
                          <ArrowUpRight className="h-4 w-4" />
                        ) : (
                          <ArrowLeftRight className="h-4 w-4" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">{tx.description}</p>
                        <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                          <span>{tx.transactionDate.slice(0, 10)}</span>
                          {'syncStatus' in tx && tx.syncStatus === 'PENDING' && (
                            <Badge variant="warning" className="px-1.5 py-0 text-[10px]">
                              Pending
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                    <span
                      className={cn(
                        'shrink-0 font-mono text-xs font-bold tabular-nums sm:text-sm',
                        tx.type === TransactionType.INCOME
                          ? 'text-[#0DA356] dark:text-emerald-400'
                          : tx.type === TransactionType.EXPENSE
                            ? 'text-[#E6196A] dark:text-rose-400'
                            : 'text-foreground',
                      )}
                    >
                      {tx.type === TransactionType.INCOME
                        ? '+'
                        : tx.type === TransactionType.EXPENSE
                          ? '-'
                          : ''}
                      {formatBdt(tx.amountMinor)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle>Budget Progress</CardTitle>
              <CardDescription>70% / 90% / 100% alert thresholds</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild className="gap-1 rounded-xl">
              <Link href="/budgets">
                <Target className="h-4 w-4" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {budgets.length === 0 ? (
              <div className="space-y-3">
                <p className="text-xs text-muted-foreground sm:text-sm">
                  {localBudgets.length > 0
                    ? `${localBudgets.length} cached budgets available.`
                    : 'No budgets configured yet.'}
                </p>
                <Button variant="outline" size="sm" asChild className="rounded-xl">
                  <Link href="/budgets">Configure budgets</Link>
                </Button>
              </div>
            ) : (
              <div className="space-y-3.5">
                {budgets.slice(0, 4).map((b) => (
                  <div key={b.id} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-semibold">{b.name}</span>
                      <span className="shrink-0 font-mono text-muted-foreground tabular-nums">
                        {formatBdt(b.spentMinor)} / {formatBdt(b.amountMinor)} ({b.usagePercent}%)
                      </span>
                    </div>
                    <Progress
                      value={b.usagePercent}
                      indicatorClassName={cn(
                        b.usagePercent >= 100
                          ? 'bg-rose-500'
                          : b.usagePercent >= 70
                            ? 'bg-amber-500'
                            : 'bg-emerald-500',
                      )}
                    />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <div>
                <CardTitle>Savings Overview</CardTitle>
                <CardDescription>Goal progress & targets</CardDescription>
              </div>
              <Button variant="ghost" size="sm" asChild className="gap-1 rounded-xl">
                <Link href="/savings">
                  <span>View</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent>
              {savingsGoals.length === 0 ? (
                <div className="space-y-3">
                  <p className="text-xs text-muted-foreground sm:text-sm">
                    No active savings goals yet.
                  </p>
                  <Button variant="outline" size="sm" asChild className="rounded-xl">
                    <Link href="/savings">Create goal</Link>
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {savingsGoals.slice(0, 3).map((goal) => {
                    const pct = Math.round(
                      calculatePercentageBasisPoints(
                        goal.currentAmountMinor,
                        goal.targetAmountMinor,
                      ) / 100,
                    );
                    return (
                      <div key={goal.id} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="truncate font-semibold">{goal.title}</span>
                          <span className="shrink-0 font-mono text-muted-foreground tabular-nums">
                            {pct}%
                          </span>
                        </div>
                        <Progress value={pct} />
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <div>
                <CardTitle>Upcoming Bills</CardTitle>
                <CardDescription>Scheduled obligations</CardDescription>
              </div>
              <CalendarClock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {upcomingBills.length === 0 ? (
                <div className="space-y-3">
                  <p className="text-xs text-muted-foreground sm:text-sm">
                    No upcoming bills scheduled.
                  </p>
                  <Button variant="outline" size="sm" asChild className="rounded-xl">
                    <Link href="/bills">Manage bills</Link>
                  </Button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {upcomingBills.slice(0, 3).map((bill) => (
                    <div key={bill.id} className="flex items-center justify-between gap-2 text-sm">
                      <span className="min-w-0 truncate font-medium">{bill.title}</span>
                      <span className="shrink-0 font-mono font-bold tabular-nums">
                        {formatBdt(bill.amountMinor)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  );
}
