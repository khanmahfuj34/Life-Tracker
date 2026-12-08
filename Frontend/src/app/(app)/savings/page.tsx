'use client';

import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRightLeft, PiggyBank, Plus } from 'lucide-react';
import { calculatePercentageBasisPoints, formatBdt, majorToMinor } from '@/shared';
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
import { financeService } from '@/services/finance.service';
import { useAuthStore } from '@/stores/auth.store';
import { useOfflineStore } from '@/stores/offline.store';

export default function SavingsPage() {
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const isOnline = useOfflineStore((s) => s.isOnline);
  const useLiveApi = Boolean(user && isOnline);

  const goalsQuery = useQuery({
    queryKey: ['savings-goals'],
    queryFn: () => financeService.listSavingsGoals(),
    enabled: useLiveApi,
  });

  const [open, setOpen] = React.useState(false);
  const [title, setTitle] = React.useState('');
  const [targetAmount, setTargetAmount] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);

  const createMutation = useMutation({
    mutationFn: () =>
      financeService.createSavingsGoal({
        title: title.trim(),
        targetAmount: majorToMinor(targetAmount).toString(),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['savings-goals'] });
      setTitle('');
      setTargetAmount('');
      setOpen(false);
    },
    onError: (err) => setError(err instanceof Error ? err.message : 'Unable to create goal'),
  });

  const goals = goalsQuery.data ?? [];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      if (!title.trim()) throw new Error('Goal title is required');
      if (majorToMinor(targetAmount) <= 0n) throw new Error('Target must be greater than zero');
      createMutation.mutate();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid input');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Savings Goals</h1>
          <p className="text-sm text-muted-foreground">
            Track target funds (emergency, laptop, travel) with linked internal wallet transfers
          </p>
        </div>

        {useLiveApi && (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4" />
                New Savings Goal
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create Savings Goal</DialogTitle>
                <DialogDescription>
                  Contributions transfer funds to a savings wallet without inflating expenses.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                    {error}
                  </div>
                )}
                <div className="space-y-1.5">
                  <Label htmlFor="goal-title">Goal Title</Label>
                  <Input
                    id="goal-title"
                    placeholder="Emergency Fund / Laptop Fund"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="goal-target">Target Amount (BDT ৳)</Label>
                  <Input
                    id="goal-target"
                    inputMode="decimal"
                    placeholder="100000"
                    value={targetAmount}
                    onChange={(e) => setTargetAmount(e.target.value)}
                    required
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={createMutation.isPending}>
                    {createMutation.isPending ? 'Creating...' : 'Create Goal'}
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
            <CardTitle>Accounting Integrity Rule</CardTitle>
            <CardDescription>
              Contributions move money into a savings wallet without inflating expenses
            </CardDescription>
          </div>
          <ArrowRightLeft className="h-4 w-4 text-primary" />
        </CardHeader>
      </Card>

      {goals.length === 0 ? (
        <Card>
          <CardContent className="flex items-center gap-2 p-6 text-sm text-muted-foreground">
            <PiggyBank className="h-4 w-4" />
            <span>No active savings goals yet.</span>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {goals.map((goal) => {
            const pct = Math.round(
              calculatePercentageBasisPoints(goal.currentAmountMinor, goal.targetAmountMinor) / 100,
            );
            return (
              <Card key={goal.id}>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-base">{goal.title}</CardTitle>
                  <Badge>{goal.status}</Badge>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Progress value={pct} />
                  <div className="flex justify-between text-xs text-muted-foreground tabular-nums">
                    <span>Saved: {formatBdt(goal.currentAmountMinor)}</span>
                    <span>
                      Target: {formatBdt(goal.targetAmountMinor)} ({pct}%)
                    </span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
