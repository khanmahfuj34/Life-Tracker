'use client';

import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Ban, Plus, Search } from 'lucide-react';
import {
  DEFAULT_EXPENSE_CATEGORIES,
  DEFAULT_INCOME_CATEGORIES,
  TransactionType,
  formatBdt,
  majorToMinor,
} from '@/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { db } from '@/offline/database';
import { createOfflineTransaction } from '@/offline/outbox';
import { refreshPendingCount } from '@/offline/sync-engine';
import { financeService } from '@/services/finance.service';
import { useAuthStore } from '@/stores/auth.store';
import { useOfflineStore } from '@/stores/offline.store';
import { useUiStore } from '@/stores/ui.store';

export default function TransactionsPage() {
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const isOnline = useOfflineStore((s) => s.isOnline);
  const useLiveApi = Boolean(user && isOnline);

  const [search, setSearch] = React.useState('');
  const [typeFilter, setTypeFilter] = React.useState<'ALL' | TransactionType>('ALL');
  const [dialogOpen, setDialogOpen] = React.useState(
    () => useUiStore.getState().pendingNewTransaction,
  );
  const pendingNewTransaction = useUiStore((s) => s.pendingNewTransaction);
  const newTransactionRequestId = useUiStore((s) => s.newTransactionRequestId);
  const consumeNewTransaction = useUiStore((s) => s.consumeNewTransaction);

  const [handledRequestId, setHandledRequestId] = React.useState(newTransactionRequestId);
  if (newTransactionRequestId !== handledRequestId) {
    setHandledRequestId(newTransactionRequestId);
    if (pendingNewTransaction) {
      setDialogOpen(true);
    }
  }

  React.useEffect(() => {
    if (pendingNewTransaction) {
      consumeNewTransaction();
    }
  }, [pendingNewTransaction, consumeNewTransaction]);

  const handleDialogOpenChange = React.useCallback(
    (open: boolean) => {
      setDialogOpen(open);
      if (useUiStore.getState().pendingNewTransaction) {
        consumeNewTransaction();
      }
    },
    [consumeNewTransaction],
  );

  const [txType, setTxType] = React.useState<TransactionType>(TransactionType.EXPENSE);
  const [amountInput, setAmountInput] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [walletId, setWalletId] = React.useState<string>('');
  const [toWalletId, setToWalletId] = React.useState<string>('');
  const [categoryId, setCategoryId] = React.useState<string>('');
  const [txDate, setTxDate] = React.useState(() => new Date().toISOString().slice(0, 10));
  const [formError, setFormError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const localWallets = useLiveQuery(() => db.wallets.toArray(), [], []);
  const localTransactions = useLiveQuery(
    () => db.transactions.orderBy('transactionDate').reverse().toArray(),
    [],
    [],
  );

  const walletsQuery = useQuery({
    queryKey: ['wallets'],
    queryFn: () => financeService.listWallets(false),
    enabled: useLiveApi,
  });

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: () => financeService.listCategories(),
    enabled: useLiveApi,
  });

  const txQuery = useQuery({
    queryKey: ['transactions', typeFilter, search],
    queryFn: () =>
      financeService.listTransactions({
        page: 1,
        limit: 50,
        type: typeFilter === 'ALL' ? undefined : typeFilter,
        search: search.trim() || undefined,
      }),
    enabled: useLiveApi,
  });

  const voidMutation = useMutation({
    mutationFn: (id: string) => financeService.voidTransaction(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['transactions'] });
      await queryClient.invalidateQueries({ queryKey: ['wallets'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
    },
  });

  const activeWallets = React.useMemo(() => {
    if (useLiveApi && walletsQuery.data) {
      return walletsQuery.data.wallets.filter((w) => !w.isArchived);
    }
    return localWallets.filter((w) => !w.isArchived);
  }, [useLiveApi, walletsQuery.data, localWallets]);

  const effectiveWalletId = walletId || activeWallets[0]?.id || '';
  const effectiveToWalletId = toWalletId || activeWallets[1]?.id || '';

  const categoryOptions = React.useMemo(() => {
    if (useLiveApi && categoriesQuery.data) {
      return categoriesQuery.data.filter((c) => c.type === (txType as string));
    }
    const defaults =
      txType === TransactionType.INCOME ? DEFAULT_INCOME_CATEGORIES : DEFAULT_EXPENSE_CATEGORIES;
    return defaults.map((c) => ({ id: c.name, name: c.name }));
  }, [useLiveApi, categoriesQuery.data, txType]);

  const filteredTransactions = React.useMemo(() => {
    if (useLiveApi && txQuery.data) {
      return txQuery.data.items;
    }
    return localTransactions.filter((tx) => {
      if (typeFilter !== 'ALL' && tx.type !== typeFilter) return false;
      if (search.trim()) {
        const needle = search.trim().toLowerCase();
        return (
          tx.description.toLowerCase().includes(needle) ||
          (tx.note?.toLowerCase().includes(needle) ?? false)
        );
      }
      return true;
    });
  }, [useLiveApi, txQuery.data, localTransactions, typeFilter, search]);

  const handleCreateTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    try {
      const amountMinor = majorToMinor(amountInput);
      if (amountMinor <= 0n) {
        setFormError('Amount must be greater than zero.');
        return;
      }
      if (!description.trim()) {
        setFormError('Please enter a description.');
        return;
      }
      if (
        txType === TransactionType.TRANSFER &&
        (!effectiveWalletId || !effectiveToWalletId || effectiveWalletId === effectiveToWalletId)
      ) {
        setFormError('Please select two distinct wallets for a transfer.');
        return;
      }

      setSubmitting(true);
      const isoDate = new Date(`${txDate}T12:00:00.000Z`).toISOString();

      if (useLiveApi) {
        if (txType === TransactionType.TRANSFER) {
          if (!effectiveWalletId || !effectiveToWalletId) {
            setFormError('Transfers require at least two wallets.');
            return;
          }
          await financeService.createTransfer({
            fromWalletId: effectiveWalletId,
            toWalletId: effectiveToWalletId,
            amount: amountMinor.toString(),
            description: description.trim(),
            transactionDate: isoDate,
          });
        } else {
          await financeService.createTransaction({
            type: txType,
            amount: amountMinor.toString(),
            walletId: effectiveWalletId || undefined,
            categoryId: categoryId || undefined,
            description: description.trim(),
            transactionDate: isoDate,
          });
        }
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ['transactions'] }),
          queryClient.invalidateQueries({ queryKey: ['wallets'] }),
          queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] }),
          queryClient.invalidateQueries({ queryKey: ['dashboard-cash-flow'] }),
          queryClient.invalidateQueries({ queryKey: ['dashboard-categories'] }),
        ]);
      } else {
        await createOfflineTransaction({
          type: txType,
          amountMinor: amountMinor.toString(),
          walletId: txType === TransactionType.TRANSFER ? undefined : effectiveWalletId || undefined,
          fromWalletId: txType === TransactionType.TRANSFER ? effectiveWalletId : undefined,
          toWalletId: txType === TransactionType.TRANSFER ? effectiveToWalletId : undefined,
          categoryId: txType === TransactionType.TRANSFER ? undefined : categoryId || undefined,
          description: description.trim(),
          transactionDate: isoDate,
        });
        await refreshPendingCount();
      }

      setAmountInput('');
      setDescription('');
      handleDialogOpenChange(false);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Unable to save transaction');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Transactions</h1>
          <p className="text-sm text-muted-foreground">
            Create income, expenses, and transfers online or offline with idempotent outbox sync
          </p>
        </div>

        <Dialog open={dialogOpen} onOpenChange={handleDialogOpenChange}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4" />
              New Transaction
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Record Transaction</DialogTitle>
              <DialogDescription>
                {useLiveApi
                  ? 'Committed atomically in MongoDB Atlas.'
                  : 'Saved immediately to IndexedDB and queued for server synchronization.'}
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleCreateTransaction} className="space-y-4">
              {formError && (
                <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-3 gap-2">
                {([TransactionType.EXPENSE, TransactionType.INCOME, TransactionType.TRANSFER] as const).map(
                  (t) => (
                    <Button
                      key={t}
                      type="button"
                      variant={txType === t ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => {
                        setTxType(t);
                        setCategoryId('');
                      }}
                    >
                      {t}
                    </Button>
                  ),
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="tx-amount">Amount (BDT ৳)</Label>
                  <Input
                    id="tx-amount"
                    inputMode="decimal"
                    placeholder="150.50"
                    value={amountInput}
                    onChange={(e) => setAmountInput(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="tx-date">Date</Label>
                  <Input
                    id="tx-date"
                    type="date"
                    value={txDate}
                    onChange={(e) => setTxDate(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="tx-desc">Description</Label>
                <Input
                  id="tx-desc"
                  placeholder="Grocery shopping"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                />
              </div>

              {txType === TransactionType.TRANSFER ? (
                activeWallets.length < 2 ? (
                  <p className="rounded-xl border border-border bg-secondary/50 px-3 py-2 text-xs text-muted-foreground">
                    Transfers require at least two active wallets. Create wallets under Wallets
                    first.
                  </p>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label>From Wallet</Label>
                      <Select value={effectiveWalletId} onValueChange={setWalletId}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select wallet" />
                        </SelectTrigger>
                        <SelectContent>
                          {activeWallets.map((w) => (
                            <SelectItem key={w.id} value={w.id}>
                              {w.name} ({formatBdt(w.balanceMinor)})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label>To Wallet</Label>
                      <Select value={effectiveToWalletId} onValueChange={setToWalletId}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select destination" />
                        </SelectTrigger>
                        <SelectContent>
                          {activeWallets.map((w) => (
                            <SelectItem key={w.id} value={w.id}>
                              {w.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                )
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {activeWallets.length > 0 ? (
                    <div className="space-y-1.5">
                      <Label>Wallet</Label>
                      <Select value={effectiveWalletId} onValueChange={setWalletId}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select wallet" />
                        </SelectTrigger>
                        <SelectContent>
                          {activeWallets.map((w) => (
                            <SelectItem key={w.id} value={w.id}>
                              {w.name} ({formatBdt(w.balanceMinor)})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  ) : (
                    <div className="flex items-center rounded-xl border border-border/70 bg-secondary/40 px-3 py-2 text-xs text-muted-foreground">
                      Default Cash wallet will be created automatically.
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <Label>Category</Label>
                    <Select value={categoryId} onValueChange={setCategoryId}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        {categoryOptions.map((c) => (
                          <SelectItem key={c.id} value={c.id}>
                            {c.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={submitting}>
                  {submitting ? 'Saving...' : 'Save Transaction'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              className="pl-9"
              placeholder="Search description or notes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(['ALL', TransactionType.INCOME, TransactionType.EXPENSE, TransactionType.TRANSFER] as const).map(
              (type) => (
                <Button
                  key={type}
                  variant={typeFilter === type ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setTypeFilter(type)}
                >
                  {type}
                </Button>
              ),
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Transaction Ledger</CardTitle>
          <CardDescription>{filteredTransactions.length} matching records</CardDescription>
        </CardHeader>
        <CardContent>
          {filteredTransactions.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              No transactions found. Create a wallet under Wallets or click &ldquo;New Transaction&rdquo;
              to record an entry.
            </div>
          ) : (
            <div className="divide-y divide-border">
              {filteredTransactions.map((tx) => (
                <div
                  key={tx.id}
                  className="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-secondary">
                      {tx.type === TransactionType.INCOME ? (
                        <ArrowDownLeft className="h-4 w-4 text-emerald-500" />
                      ) : tx.type === TransactionType.EXPENSE ? (
                        <ArrowUpRight className="h-4 w-4 text-rose-500" />
                      ) : (
                        <ArrowLeftRight className="h-4 w-4 text-blue-500" />
                      )}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-medium">{tx.description}</p>
                        <Badge variant="outline" className="text-[10px]">
                          {tx.type}
                        </Badge>
                        {'syncStatus' in tx && tx.syncStatus === 'PENDING' && (
                          <Badge variant="warning" className="text-[10px]">
                            Pending sync
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {tx.transactionDate.slice(0, 10)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={
                        tx.type === TransactionType.INCOME
                          ? 'font-mono text-sm font-semibold text-emerald-600 tabular-nums dark:text-emerald-400'
                          : tx.type === TransactionType.EXPENSE
                            ? 'font-mono text-sm font-semibold text-rose-600 tabular-nums dark:text-rose-400'
                            : 'font-mono text-sm font-semibold text-foreground tabular-nums'
                      }
                    >
                      {tx.type === TransactionType.INCOME
                        ? '+'
                        : tx.type === TransactionType.EXPENSE
                          ? '-'
                          : ''}
                      {formatBdt(tx.amountMinor)}
                    </span>
                    {useLiveApi && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-muted-foreground hover:text-destructive"
                        title="Void transaction"
                        onClick={() => voidMutation.mutate(tx.id)}
                      >
                        <Ban className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
