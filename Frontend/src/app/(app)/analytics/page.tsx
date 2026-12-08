'use client';

import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useLiveQuery } from 'dexie-react-hooks';
import { Download } from 'lucide-react';
import { TransactionStatus, TransactionType, addMinor, formatBdt } from '@/shared';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { db } from '@/offline/database';
import { financeService } from '@/services/finance.service';
import { useAuthStore } from '@/stores/auth.store';
import { useOfflineStore } from '@/stores/offline.store';

export default function AnalyticsPage() {
  const user = useAuthStore((s) => s.user);
  const isOnline = useOfflineStore((s) => s.isOnline);
  const useLiveApi = Boolean(user && isOnline);

  const localTransactions = useLiveQuery(() => db.transactions.toArray(), [], []);
  const liveOverviewQuery = useQuery({
    queryKey: ['reports-overview'],
    queryFn: () => financeService.getDashboardSummary('THIS_MONTH'),
    enabled: useLiveApi,
  });
  const liveTxQuery = useQuery({
    queryKey: ['transactions', 'export-source'],
    queryFn: () => financeService.listTransactions({ page: 1, limit: 100 }),
    enabled: useLiveApi,
  });

  const transactions =
    useLiveApi && liveTxQuery.data ? liveTxQuery.data.items : localTransactions;

  const summary = React.useMemo(() => {
    if (useLiveApi && liveOverviewQuery.data) {
      return {
        income: BigInt(liveOverviewQuery.data.incomeMinor),
        expense: BigInt(liveOverviewQuery.data.expenseMinor),
        count: transactions.length,
      };
    }

    let income = 0n;
    let expense = 0n;
    for (const tx of localTransactions) {
      if (tx.status !== TransactionStatus.POSTED) continue;
      if (tx.type === TransactionType.INCOME) income = addMinor(income, tx.amountMinor);
      if (tx.type === TransactionType.EXPENSE) expense = addMinor(expense, tx.amountMinor);
    }
    return { income, expense, count: localTransactions.length };
  }, [useLiveApi, liveOverviewQuery.data, transactions.length, localTransactions]);

  const handleExportCsv = () => {
    const header = 'id,type,amountMinor,currency,description,transactionDate,status\n';
    const rows = transactions
      .map(
        (tx) =>
          `"${tx.id}","${tx.type}","${tx.amountMinor}","${tx.currency}","${tx.description.replace(/"/g, '""')}","${tx.transactionDate}","${tx.status}"`,
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `life-tracker-transactions-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Reports & Analytics</h1>
          <p className="text-sm text-muted-foreground">
            Income, expense, category, wallet, and period comparison exports
          </p>
        </div>

        <Button variant="outline" onClick={handleExportCsv} disabled={transactions.length === 0}>
          <Download className="h-4 w-4" />
          Export CSV
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Posted Income</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
            {formatBdt(summary.income)}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Posted Expenses</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold text-rose-600 tabular-nums dark:text-rose-400">
            {formatBdt(summary.expense)}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Ledger Entries</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold tabular-nums">{summary.count}</CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Detailed Financial Reports</CardTitle>
          <CardDescription>
            Voided transactions and internal wallet transfers are automatically excluded from income
            and expense totals.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          {transactions.length === 0
            ? 'Record transactions to populate analytics and export CSV reports.'
            : `Ready to export ${transactions.length} transactions to CSV.`}
        </CardContent>
      </Card>
    </div>
  );
}
