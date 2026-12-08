'use client';

import * as React from 'react';
import { PieChart as PieChartIcon } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatBdt } from '@/shared';
import { Card, CardContent } from '@/components/ui/card';
import { CashFlowBar3DIcon } from '@/components/ui/illustrations-3d';
import type { DashboardPeriod } from '@/stores/ui.store';

export interface CashFlowPoint {
  label: string;
  income: number;
  expense: number;
}

export interface CategorySlice {
  name: string;
  value: number;
  color: string;
}

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function formatPointLabel(raw: string): string {
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw.trim());
  if (isoMatch) {
    const monthIndex = Number(isoMatch[2]) - 1;
    const day = Number(isoMatch[3]);
    if (monthIndex >= 0 && monthIndex < 12) {
      return `${MONTH_NAMES[monthIndex]} ${day}`;
    }
  }
  return raw;
}

function buildBaselinePoints(period: DashboardPeriod): CashFlowPoint[] {
  const now = new Date();
  if (period === 'TODAY') {
    return ['6 AM', '10 AM', '2 PM', '6 PM', '10 PM'].map((label) => ({
      label,
      income: 0,
      expense: 0,
    }));
  }
  if (period === 'THIS_WEEK') {
    return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((label) => ({
      label,
      income: 0,
      expense: 0,
    }));
  }
  if (period === 'THIS_YEAR') {
    return ['Jan', 'Mar', 'Jun', 'Sep', 'Dec'].map((label) => ({
      label,
      income: 0,
      expense: 0,
    }));
  }

  const refDate =
    period === 'LAST_MONTH'
      ? new Date(now.getFullYear(), now.getMonth() - 1, 1)
      : new Date(now.getFullYear(), now.getMonth(), 1);
  const monthName = MONTH_NAMES[refDate.getMonth()];
  return [1, 7, 14, 21, 28].map((day) => ({
    label: `${monthName} ${day}`,
    income: 0,
    expense: 0,
  }));
}

function formatYAxisTick(value: number): string {
  if (value === 0) return '0';
  if (value >= 1_000_000) {
    const m = value / 1_000_000;
    return `${Number.isInteger(m) ? m : m.toFixed(1)}M`;
  }
  if (value >= 1000) {
    const k = value / 1000;
    return `${Number.isInteger(k) && k >= 10 ? k : k.toFixed(1)}K`;
  }
  return String(Math.round(value));
}

export function DashboardCharts({
  cashFlowData,
  categoryData,
  period,
  periodLabel,
  incomeMinor,
  expenseMinor,
}: {
  cashFlowData: CashFlowPoint[];
  categoryData: CategorySlice[];
  period: DashboardPeriod;
  periodLabel: string;
  incomeMinor: bigint;
  expenseMinor: bigint;
}) {
  const uid = React.useId().replace(/:/g, '');

  const chartSeries = React.useMemo(() => {
    if (cashFlowData.length === 0) {
      return buildBaselinePoints(period);
    }
    return cashFlowData.map((pt) => ({
      ...pt,
      label: formatPointLabel(pt.label),
    }));
  }, [cashFlowData, period]);

  const maxDataValue = React.useMemo(() => {
    let peak = 0;
    for (const pt of chartSeries) {
      if (pt.income > peak) peak = pt.income;
      if (pt.expense > peak) peak = pt.expense;
    }
    return peak;
  }, [chartSeries]);

  const isZeroSeries = maxDataValue === 0;
  const showDots = chartSeries.length <= 14;

  return (
    <div className="grid gap-4 lg:grid-cols-7">
      {/* Cash Flow 3D Card */}
      <Card className="rounded-[24px] sm:rounded-[26px] lg:col-span-4">
        <div className="flex items-center gap-3 px-4 pt-3.5 pb-1.5 sm:px-5 sm:pt-5 sm:pb-2">
          <div className="clay-icon-mint flex h-9 w-9 shrink-0 items-center justify-center rounded-[13px] sm:h-10 sm:w-10 sm:rounded-2xl">
            <CashFlowBar3DIcon className="h-[18px] w-[18px] sm:h-5 sm:w-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-[15.5px] font-bold tracking-tight text-foreground sm:text-[16px]">
              Cash Flow
            </h3>
            <p className="truncate text-[11.5px] text-muted-foreground sm:text-xs">
              Income vs. Expenses ({periodLabel})
            </p>
          </div>
        </div>

        <CardContent className="px-3 pt-1 pb-4 sm:px-5 sm:pb-5">
          <div className="h-44 w-full sm:h-56">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <AreaChart data={chartSeries} margin={{ top: 14, right: 14, left: -12, bottom: 2 }}>
                <defs>
                  <linearGradient id={`${uid}-income-fill`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10A358" stopOpacity={0.28} />
                    <stop offset="100%" stopColor="#10A358" stopOpacity={0.01} />
                  </linearGradient>
                  <linearGradient id={`${uid}-expense-fill`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#EC1D74" stopOpacity={0.22} />
                    <stop offset="100%" stopColor="#EC1D74" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="4 4"
                  stroke="var(--border)"
                  strokeOpacity={0.9}
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                  tickLine={false}
                  axisLine={false}
                  dy={6}
                  interval="preserveStartEnd"
                />
                <YAxis
                  width={44}
                  domain={isZeroSeries ? [0, 1000] : [0, 'auto']}
                  ticks={isZeroSeries ? [0, 250, 500, 750, 1000] : undefined}
                  tickFormatter={formatYAxisTick}
                  tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  formatter={(value: number | string) => {
                    const num = typeof value === 'number' ? value : Number(value);
                    const safe = Number.isFinite(num) ? num : 0;
                    return `৳${safe.toLocaleString('en-US', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}`;
                  }}
                  contentStyle={{
                    backgroundColor: 'var(--card)',
                    borderColor: 'var(--border)',
                    borderRadius: '1rem',
                    fontSize: '12px',
                    boxShadow: '0 10px 24px -6px rgba(15, 28, 30, 0.16)',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="income"
                  name="Income"
                  stroke="#10A358"
                  strokeWidth={2.4}
                  fill={`url(#${uid}-income-fill)`}
                  dot={
                    showDots
                      ? { r: 3.5, fill: '#10A358', stroke: 'var(--card)', strokeWidth: 1.4 }
                      : false
                  }
                  activeDot={{ r: 5, fill: '#10A358', stroke: 'var(--card)', strokeWidth: 2 }}
                />
                <Area
                  type="monotone"
                  dataKey="expense"
                  name="Expenses"
                  stroke="#EC1D74"
                  strokeWidth={2.4}
                  fill={`url(#${uid}-expense-fill)`}
                  dot={
                    showDots
                      ? { r: 3.5, fill: '#EC1D74', stroke: 'var(--card)', strokeWidth: 1.4 }
                      : false
                  }
                  activeDot={{ r: 5, fill: '#EC1D74', stroke: 'var(--card)', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Inline 3D Legend matching reference */}
          <div className="mt-2.5 flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-xs font-medium text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#10A358] shadow-[0_0_8px_rgba(16,163,88,0.55)]" />
              <span className="tabular-nums">Income ({formatBdt(incomeMinor)})</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#EC1D74] shadow-[0_0_8px_rgba(236,29,116,0.5)]" />
              <span className="tabular-nums">Expenses ({formatBdt(expenseMinor)})</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Spending Breakdown 3D Card */}
      <Card className="rounded-[26px] lg:col-span-3">
        <div className="flex items-center gap-3 px-4 pt-4 pb-2 sm:px-5 sm:pt-5">
          <div className="clay-icon-rose flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-[#E6196A] dark:text-rose-300">
            <PieChartIcon className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-[16px] font-bold tracking-tight text-foreground">
              Spending Breakdown
            </h3>
            <p className="truncate text-xs text-muted-foreground">
              Category-wise expense allocation
            </p>
          </div>
        </div>

        <CardContent className="px-4 pt-2 pb-4 sm:px-5 sm:pb-5">
          {categoryData.length === 0 ? (
            <div className="flex h-48 items-center justify-center rounded-2xl border border-dashed border-border/80 bg-secondary/35 px-4 text-center text-xs text-muted-foreground sm:h-56 sm:text-sm">
              No categorized expenses recorded for this period yet.
            </div>
          ) : (
            <div className="space-y-3">
              <div className="h-44 w-full sm:h-52">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <PieChart>
                    <Pie
                      data={categoryData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={48}
                      outerRadius={76}
                      paddingAngle={3}
                    >
                      {categoryData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value: number | string) => {
                        const num = typeof value === 'number' ? value : Number(value);
                        const safe = Number.isFinite(num) ? num : 0;
                        return `৳${safe.toLocaleString('en-US', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}`;
                      }}
                      contentStyle={{
                        backgroundColor: 'var(--card)',
                        borderColor: 'var(--border)',
                        borderRadius: '1rem',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap gap-2">
                {categoryData.slice(0, 6).map((slice) => (
                  <div
                    key={slice.name}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-secondary/50 px-2.5 py-1 text-[11px]"
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: slice.color }}
                    />
                    <span className="max-w-[110px] truncate font-medium">{slice.name}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
