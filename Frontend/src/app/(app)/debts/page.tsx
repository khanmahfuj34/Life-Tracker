'use client';

import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { HandCoins, Plus } from 'lucide-react';
import { DebtType, formatBdt, majorToMinor } from '@/shared';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { financeService } from '@/services/finance.service';
import { useAuthStore } from '@/stores/auth.store';
import { useOfflineStore } from '@/stores/offline.store';

export default function DebtsPage() {
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const isOnline = useOfflineStore((s) => s.isOnline);
  const useLiveApi = Boolean(user && isOnline);

  const debtsQuery = useQuery({
    queryKey: ['debts'],
    queryFn: () => financeService.listDebts(),
    enabled: useLiveApi,
  });

  const [open, setOpen] = React.useState(false);
  const [type, setType] = React.useState<DebtType>(DebtType.BORROWED);
  const [personName, setPersonName] = React.useState('');
  const [principalAmount, setPrincipalAmount] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);

  const createMutation = useMutation({
    mutationFn: () =>
      financeService.createDebt({
        type,
        personName: personName.trim(),
        principalAmount: majorToMinor(principalAmount).toString(),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['debts'] });
      setPersonName('');
      setPrincipalAmount('');
      setOpen(false);
    },
    onError: (err) => setError(err instanceof Error ? err.message : 'Unable to create debt record'),
  });

  const debts = debtsQuery.data ?? [];
  const borrowed = debts.filter((d) => d.type === DebtType.BORROWED);
  const lent = debts.filter((d) => d.type === DebtType.LENT);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      if (!personName.trim()) throw new Error('Person name is required');
      if (majorToMinor(principalAmount) <= 0n) throw new Error('Amount must be greater than zero');
      createMutation.mutate();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid input');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Debts & Lending</h1>
          <p className="text-sm text-muted-foreground">
            Separate borrowed/lent principal from interest and fees with partial or full repayments
          </p>
        </div>

        {useLiveApi && (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4" />
                Add Debt Record
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Record Borrowed / Lent Money</DialogTitle>
                <DialogDescription>
                  Debt principal is excluded from ordinary income and expense totals.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                    {error}
                  </div>
                )}
                <div className="space-y-1.5">
                  <Label>Type</Label>
                  <Select value={type} onValueChange={(v) => setType(v as DebtType)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={DebtType.BORROWED}>Borrowed (I owe)</SelectItem>
                      <SelectItem value={DebtType.LENT}>Lent (Owed to me)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="debt-person">Person Name</Label>
                  <Input
                    id="debt-person"
                    placeholder="Rafiq Hasan"
                    value={personName}
                    onChange={(e) => setPersonName(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="debt-amount">Principal Amount (BDT ৳)</Label>
                  <Input
                    id="debt-amount"
                    inputMode="decimal"
                    placeholder="5000"
                    value={principalAmount}
                    onChange={(e) => setPrincipalAmount(e.target.value)}
                    required
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={createMutation.isPending}>
                    {createMutation.isPending ? 'Saving...' : 'Save Record'}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <Tabs defaultValue="BORROWED">
        <TabsList>
          <TabsTrigger value="BORROWED">Borrowed ({borrowed.length})</TabsTrigger>
          <TabsTrigger value="LENT">Lent ({lent.length})</TabsTrigger>
        </TabsList>
        {[
          { key: 'BORROWED', items: borrowed, desc: 'Principal is excluded from ordinary income' },
          { key: 'LENT', items: lent, desc: 'Principal is excluded from ordinary expenses' },
        ].map((tab) => (
          <TabsContent key={tab.key} value={tab.key}>
            {tab.items.length === 0 ? (
              <Card>
                <CardHeader>
                  <CardTitle>{tab.key === 'BORROWED' ? 'Money Borrowed' : 'Money Lent'}</CardTitle>
                  <CardDescription>{tab.desc}</CardDescription>
                </CardHeader>
                <CardContent className="flex items-center gap-2 text-sm text-muted-foreground">
                  <HandCoins className="h-4 w-4" />
                  <span>No {tab.key.toLowerCase()} records yet.</span>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {tab.items.map((debt) => (
                  <Card key={debt.id}>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                      <CardTitle className="text-base">{debt.personName}</CardTitle>
                      <Badge>{debt.status}</Badge>
                    </CardHeader>
                    <CardContent className="space-y-1 text-sm tabular-nums">
                      <p>Outstanding: {formatBdt(debt.outstandingAmountMinor)}</p>
                      <p className="text-xs text-muted-foreground">
                        Principal: {formatBdt(debt.principalAmountMinor)}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
