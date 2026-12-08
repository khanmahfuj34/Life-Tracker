'use client';

import Link from 'next/link';
import { CloudOff, RefreshCw, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useOfflineStore } from '@/stores/offline.store';

export default function OfflinePage() {
  const { pendingCount, isOnline } = useOfflineStore();

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md border-border">
        <CardHeader className="text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400">
            <CloudOff className="h-6 w-6" />
          </div>
          <CardTitle className="text-xl">
            {isOnline ? 'Connection Restored' : 'You are currently offline'}
          </CardTitle>
          <CardDescription>
            Cached financial views and offline transaction entry remain available via IndexedDB.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-lg bg-secondary p-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Queued offline mutations</span>
              <span className="font-mono font-semibold tabular-nums">{pendingCount}</span>
            </div>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button asChild className="flex-1">
              <Link href="/transactions">
                <ArrowLeft className="h-4 w-4" />
                Go to Transactions
              </Link>
            </Button>
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => window.location.reload()}
            >
              <RefreshCw className="h-4 w-4" />
              Retry Connection
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
