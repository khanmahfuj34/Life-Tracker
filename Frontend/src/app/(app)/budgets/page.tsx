'use client';

import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BellRing, Plus, Target, Trash2 } from 'lucide-react';
import { BUDGET_ALERT_THRESHOLDS, BudgetPeriod, formatBdt, majorToMinor } from '@/shared';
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
import { Progress } from '@/components/ui/progress';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { financeService } from '@/services/finance.service';
import { useAuthStore } from '@/stores/auth.store';
import { useOfflineStore } from '@/stores/offline.store';

export default function BudgetsPage() {
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const isOnline = useOfflineStore((s) => s.isOnline);
  const useLiveApi = Boolean(user && isOnline);

  const budgetsQuery = useQuery({
    queryKey: ['budgets'],
    queryFn: () => financeService.listBudgets(),
    enabled: useLiveApi,
  });

  const [open, setOpen] = React.useState(false);
  const [name, setName] = React.useState('');
  const [amount, setAmount] = React.useState('');
  const [period, setPeriod] = React.useState<BudgetPeriod>(BudgetPeriod.MONTHLY);
  const [error, setError] = React.useState<string | null>(null);

  const createMutation = useMutation({
    mutationFn: () => {
      const now = new Date();
      const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
      const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0, 23, 59, 59));
      return financeService.createBudget({
        name: name.trim(),
        amount: majorToMinor(amount).toString(),
        period,
        startDate: start.toISOString(),
        endDate: end.toISOString(),
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['budgets'] });
      setName('');
      setAmount('');
      setOpen(false);
    },
    onError: (err) => setError(err instanceof Error ? err.message : 'Unable to create budget'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => financeService.deleteBudget(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['budgets'] });
    },
  });

  const budgets = budgetsQuery.data ?? [];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      if (!name.trim()) throw new Error('Budget name is required');
      if (majorToMinor(amount) <= 0n) throw new Error('Budget amount must be greater than zero');
      createMutation.mutate();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid input');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Budgets</h1>
          <p className="text-sm text-muted-foreground">
            Weekly, monthly, and custom spending caps calculated strictly from eligible expenses
          </p>
        </div>

        {useLiveApi && (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4" />
                Create Budget
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>New Expense Budget</DialogTitle>
                <DialogDescription>
                  Tracks eligible posted expenses and triggers alerts at 70%, 90%, and 100%.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                    {error}
                  </div>
                )}
                <div className="space-y-1.5">
                  <Label htmlFor="b-name">Budget Name</Label>
                  <Input
                    id="b-name"
                    placeholder="Monthly Overall Budget"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="b-amount">Limit (BDT ৳)</Label>
                    <Input
                      id="b-amount"
                      inputMode="decimal"
                      placeholder="15000"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Period</Label>
                    <Select value={period} onValueChange={(v) => setPeriod(v as BudgetPeriod)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={BudgetPeriod.WEEKLY}>Weekly</SelectItem>
                        <SelectItem value={BudgetPeriod.MONTHLY}>Monthly</SelectItem>
                        <SelectItem value={BudgetPeriod.CUSTOM}>Custom</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={createMutation.isPending}>
                    {createMutation.isPending ? 'Saving...' : 'Create Budget'}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Alert Threshold Policy</CardTitle>
            <CardDescription>Automated alert marks across active budgets</CardDescription>
          </div>
          <BellRing className="h-4 w-4 text-primary" />
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {BUDGET_ALERT_THRESHOLDS.map((threshold) => (
            <Badge
              key={threshold}
              variant={threshold >= 100 ? 'destructive' : threshold >= 90 ? 'warning' : 'default'}
            >
              {threshold}%{' '}
              {threshold === 70 ? 'Warning' : threshold === 90 ? 'Critical' : 'Exceeded'}
            </Badge>
          ))}
        </CardContent>
      </Card>

      {budgets.length === 0 ? (
        <Card>
          <CardContent className="flex items-center gap-2 p-6 text-sm text-muted-foreground">
            <Target className="h-4 w-4" />
            <span>
              No budgets created yet. Budget calculation automatically excludes wallet transfers and
              debt principal repayments.
            </span>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {budgets.map((budget) => (
            <Card key={budget.id}>
              <CardHeader className="flex flex-row items-start justify-between pb-2">
                <div>
                  <CardTitle className="text-base">{budget.name}</CardTitle>
                  <CardDescription>{budget.period}</CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Badge
                    variant={
                      budget.alertLevel === 'EXCEEDED'
                        ? 'destructive'
                        : budget.alertLevel === 'CRITICAL' || budget.alertLevel === 'WARNING'
                          ? 'warning'
                          : 'default'
                    }
                  >
                    {budget.usagePercent}% • {budget.alertLevel}
                  </Badge>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-destructive"
                    onClick={() => deleteMutation.mutate(budget.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <Progress value={budget.usagePercent} />
                <div className="flex justify-between text-xs text-muted-foreground tabular-nums">
                  <span>Spent: {formatBdt(budget.spentMinor)}</span>
                  <span>Limit: {formatBdt(budget.amountMinor)}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
