'use client';

import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarClock, CheckCircle2, Plus } from 'lucide-react';
import { BillFrequency, formatBdt, majorToMinor } from '@/shared';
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

export default function BillsPage() {
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const isOnline = useOfflineStore((s) => s.isOnline);
  const useLiveApi = Boolean(user && isOnline);

  const billsQuery = useQuery({
    queryKey: ['bills'],
    queryFn: () => financeService.listBills(),
    enabled: useLiveApi,
  });

  const walletsQuery = useQuery({
    queryKey: ['wallets'],
    queryFn: () => financeService.listWallets(false),
    enabled: useLiveApi,
  });

  const [open, setOpen] = React.useState(false);
  const [title, setTitle] = React.useState('');
  const [amount, setAmount] = React.useState('');
  const [frequency, setFrequency] = React.useState<BillFrequency>(BillFrequency.MONTHLY);
  const [dueDate, setDueDate] = React.useState(() => new Date().toISOString().slice(0, 10));
  const [error, setError] = React.useState<string | null>(null);

  const createMutation = useMutation({
    mutationFn: () =>
      financeService.createBill({
        title: title.trim(),
        amount: majorToMinor(amount).toString(),
        frequency,
        dueDate: new Date(`${dueDate}T00:00:00.000Z`).toISOString(),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['bills'] });
      setTitle('');
      setAmount('');
      setOpen(false);
    },
    onError: (err) => setError(err instanceof Error ? err.message : 'Unable to create bill'),
  });

  const payMutation = useMutation({
    mutationFn: ({ billId, walletId }: { billId: string; walletId: string }) =>
      financeService.payBill(billId, walletId),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['bills'] }),
        queryClient.invalidateQueries({ queryKey: ['wallets'] }),
        queryClient.invalidateQueries({ queryKey: ['transactions'] }),
      ]);
    },
  });

  const bills = billsQuery.data ?? [];
  const wallets = walletsQuery.data?.wallets ?? [];
  const nowIso = new Date().toISOString();
  const upcoming = bills.filter((b) => b.status === 'ACTIVE' && (b.nextDueDate ?? b.dueDate) >= nowIso);
  const overdue = bills.filter((b) => b.status === 'ACTIVE' && (b.nextDueDate ?? b.dueDate) < nowIso);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      if (!title.trim()) throw new Error('Title is required');
      if (majorToMinor(amount) <= 0n) throw new Error('Amount must be greater than zero');
      createMutation.mutate();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid input');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Bills & Subscriptions</h1>
          <p className="text-sm text-muted-foreground">
            Manage Once, Daily, Weekly, Monthly, and Yearly obligations with idempotent payment creation
          </p>
        </div>

        {useLiveApi && (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4" />
                Add Bill
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Schedule Bill</DialogTitle>
                <DialogDescription>
                  Marking a bill paid creates exactly one linked expense transaction.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                    {error}
                  </div>
                )}
                <div className="space-y-1.5">
                  <Label htmlFor="bill-title">Title</Label>
                  <Input
                    id="bill-title"
                    placeholder="DESCO Electricity / Internet"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="bill-amount">Amount (BDT ৳)</Label>
                    <Input
                      id="bill-amount"
                      inputMode="decimal"
                      placeholder="1500"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="bill-due">Due Date</Label>
                    <Input
                      id="bill-due"
                      type="date"
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>Recurrence</Label>
                  <Select value={frequency} onValueChange={(v) => setFrequency(v as BillFrequency)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.values(BillFrequency).map((f) => (
                        <SelectItem key={f} value={f}>
                          {f}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={createMutation.isPending}>
                    {createMutation.isPending ? 'Saving...' : 'Create Bill'}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <Tabs defaultValue="UPCOMING">
        <TabsList>
          <TabsTrigger value="UPCOMING">Upcoming ({upcoming.length})</TabsTrigger>
          <TabsTrigger value="OVERDUE">Overdue ({overdue.length})</TabsTrigger>
          <TabsTrigger value="ALL">All Bills ({bills.length})</TabsTrigger>
        </TabsList>

        {[
          { key: 'UPCOMING', items: upcoming, empty: 'No upcoming bills scheduled.' },
          { key: 'OVERDUE', items: overdue, empty: 'No overdue bills.' },
          { key: 'ALL', items: bills, empty: 'No bills configured yet.' },
        ].map((tab) => (
          <TabsContent key={tab.key} value={tab.key}>
            {tab.items.length === 0 ? (
              <Card>
                <CardContent className="flex items-center gap-2 p-6 text-sm text-muted-foreground">
                  <CalendarClock className="h-4 w-4" />
                  <span>{tab.empty}</span>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {tab.items.map((bill) => (
                  <Card key={bill.id}>
                    <CardHeader className="flex flex-row items-start justify-between pb-2">
                      <div>
                        <CardTitle className="text-base">{bill.title}</CardTitle>
                        <CardDescription>
                          {bill.frequency} • Due {(bill.nextDueDate ?? bill.dueDate).slice(0, 10)}
                        </CardDescription>
                      </div>
                      <Badge>{bill.status}</Badge>
                    </CardHeader>
                    <CardContent className="flex items-center justify-between">
                      <span className="font-mono text-lg font-bold tabular-nums">
                        {formatBdt(bill.amountMinor)}
                      </span>
                      {bill.status === 'ACTIVE' && wallets.length > 0 && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={payMutation.isPending}
                          onClick={() =>
                            payMutation.mutate({ billId: bill.id, walletId: wallets[0].id })
                          }
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          Mark Paid
                        </Button>
                      )}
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
