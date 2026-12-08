'use client';

import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLiveQuery } from 'dexie-react-hooks';
import { Archive, Plus, Wallet as WalletIcon } from 'lucide-react';
import { WalletType, formatBdt, majorToMinor } from '@/shared';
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
import { financeService } from '@/services/finance.service';
import { useAuthStore } from '@/stores/auth.store';
import { useOfflineStore } from '@/stores/offline.store';

const WALLET_TYPE_LABELS: Record<WalletType, string> = {
  [WalletType.CASH]: 'Cash',
  [WalletType.BANK]: 'Bank Account',
  [WalletType.MOBILE_BANKING]: 'Mobile Banking (bKash / Nagad / Rocket)',
  [WalletType.CREDIT_CARD]: 'Credit Card',
  [WalletType.SAVINGS]: 'Savings Account',
  [WalletType.OTHER]: 'Other',
};

export default function WalletsPage() {
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const isOnline = useOfflineStore((s) => s.isOnline);
  const useLiveApi = Boolean(user && isOnline);

  const localWallets = useLiveQuery(() => db.wallets.toArray(), [], []);
  const walletsQuery = useQuery({
    queryKey: ['wallets'],
    queryFn: async () => {
      const res = await financeService.listWallets(true);
      await db.wallets.bulkPut(
        res.wallets.map((w) => ({
          id: w.id,
          name: w.name,
          type: w.type,
          currency: w.currency,
          openingBalanceMinor: w.openingBalanceMinor,
          balanceMinor: w.balanceMinor,
          color: w.color,
          icon: w.icon,
          isArchived: w.isArchived,
          version: w.version,
          updatedAt: w.updatedAt,
        })),
      );
      return res;
    },
    enabled: useLiveApi,
  });

  const wallets = useLiveApi && walletsQuery.data ? walletsQuery.data.wallets : localWallets;

  const [open, setOpen] = React.useState(false);
  const [name, setName] = React.useState('');
  const [type, setType] = React.useState<WalletType>(WalletType.CASH);
  const [openingBalance, setOpeningBalance] = React.useState('0');
  const [error, setError] = React.useState<string | null>(null);

  const createMutation = useMutation({
    mutationFn: (input: { name: string; type: WalletType; openingBalance: string }) =>
      financeService.createWallet(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['wallets'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      setName('');
      setOpeningBalance('0');
      setOpen(false);
    },
    onError: (err) => {
      setError(err instanceof Error ? err.message : 'Unable to create wallet');
    },
  });

  const archiveMutation = useMutation({
    mutationFn: ({ id, isArchived }: { id: string; isArchived: boolean }) =>
      financeService.archiveWallet(id, isArchived),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['wallets'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
    },
  });

  const handleCreateWallet = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    try {
      if (!name.trim()) {
        setError('Wallet name is required.');
        return;
      }
      const minor = majorToMinor(openingBalance || '0');

      if (useLiveApi) {
        createMutation.mutate({
          name: name.trim(),
          type,
          openingBalance: minor.toString(),
        });
        return;
      }

      const id =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `w-${Date.now()}`;
      await db.wallets.put({
        id,
        name: name.trim(),
        type,
        currency: 'BDT',
        openingBalanceMinor: minor.toString(),
        balanceMinor: minor.toString(),
        color: '#059669',
        icon: 'wallet',
        isArchived: false,
        version: 1,
        updatedAt: new Date().toISOString(),
      });
      setName('');
      setOpeningBalance('0');
      setOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid balance amount');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Wallets & Accounts</h1>
          <p className="text-sm text-muted-foreground">
            Manage Cash, Bank, bKash, Nagad, Rocket, Credit Card, and Savings wallets in BDT
          </p>
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4" />
              Add Wallet
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Wallet</DialogTitle>
              <DialogDescription>
                {useLiveApi
                  ? 'Persisted to MongoDB Atlas and cached in IndexedDB for offline access.'
                  : 'Stored locally in IndexedDB.'}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreateWallet} className="space-y-4">
              {error && (
                <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                  {error}
                </div>
              )}
              <div className="space-y-1.5">
                <Label htmlFor="wallet-name">Wallet Name</Label>
                <Input
                  id="wallet-name"
                  placeholder="bKash Personal / Dutch-Bangla Bank"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Account Type</Label>
                <Select value={type} onValueChange={(v) => setType(v as WalletType)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.values(WalletType).map((wt) => (
                      <SelectItem key={wt} value={wt}>
                        {WALLET_TYPE_LABELS[wt]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="wallet-opening">Opening Balance (BDT ৳)</Label>
                <Input
                  id="wallet-opening"
                  inputMode="decimal"
                  value={openingBalance}
                  onChange={(e) => setOpeningBalance(e.target.value)}
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={createMutation.isPending}>
                  {createMutation.isPending ? 'Creating...' : 'Create Wallet'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {wallets.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-sm text-muted-foreground">
            No wallets added yet. Click &ldquo;Add Wallet&rdquo; to create your Cash, Bank, or
            Mobile Banking wallet.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {wallets.map((wallet) => (
            <Card key={wallet.id}>
              <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
                <div>
                  <CardTitle className="text-base">{wallet.name}</CardTitle>
                  <CardDescription>{WALLET_TYPE_LABELS[wallet.type]}</CardDescription>
                </div>
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/15 text-primary">
                  <WalletIcon className="h-4 w-4" />
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="text-2xl font-bold tabular-nums">
                  {formatBdt(wallet.balanceMinor)}
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Opening: {formatBdt(wallet.openingBalanceMinor)}</span>
                  <div className="flex items-center gap-2">
                    <Badge variant={wallet.isArchived ? 'secondary' : 'default'}>
                      {wallet.isArchived ? 'Archived' : 'Active'}
                    </Badge>
                    {useLiveApi && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        title={wallet.isArchived ? 'Unarchive wallet' : 'Archive wallet'}
                        onClick={() =>
                          archiveMutation.mutate({
                            id: wallet.id,
                            isArchived: !wallet.isArchived,
                          })
                        }
                      >
                        <Archive className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
