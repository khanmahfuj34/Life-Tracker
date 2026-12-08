'use client';

import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTheme } from 'next-themes';
import { useForm } from 'react-hook-form';
import { RefreshCw, Shield, Trash2 } from 'lucide-react';
import { ChangePasswordInput, changePasswordSchema } from '@/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { clearUserOfflineData } from '@/offline/database';
import { refreshPendingCount, syncNow } from '@/offline/sync-engine';
import { authService } from '@/services/auth.service';
import { useAuthStore } from '@/stores/auth.store';
import { useOfflineStore } from '@/stores/offline.store';

export default function SettingsPage() {
  const user = useAuthStore((s) => s.user);
  const { isOnline, pendingCount, isSyncing, lastSyncedAt, syncError } = useOfflineStore();
  const { theme, setTheme } = useTheme();
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
  });

  const onChangePassword = async (values: ChangePasswordInput) => {
    setStatusMessage(null);
    try {
      await authService.changePassword(values);
      reset();
      setStatusMessage('Password updated and other refresh sessions revoked.');
    } catch {
      setStatusMessage('Unable to update password. Ensure you are signed in and online.');
    }
  };

  const handleClearCache = async () => {
    await clearUserOfflineData();
    await refreshPendingCount();
    setStatusMessage('Local IndexedDB cache cleared.');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Account preferences, session security, and offline synchronization controls
        </p>
      </div>

      {statusMessage && (
        <div className="rounded-lg border border-primary/30 bg-primary/10 px-4 py-2.5 text-sm text-foreground">
          {statusMessage}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Profile & Preferences</CardTitle>
            <CardDescription>Default currency is fixed to BDT (৳) in Asia/Dhaka</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1 text-sm">
              <p className="text-muted-foreground">Account</p>
              <p className="font-medium">{user ? `${user.name} (${user.email})` : 'Not signed in'}</p>
            </div>
            <div className="space-y-2">
              <Label>Appearance Theme</Label>
              <div className="flex gap-2">
                {(['light', 'dark', 'system'] as const).map((mode) => (
                  <Button
                    key={mode}
                    type="button"
                    variant={theme === mode ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setTheme(mode)}
                    className="capitalize"
                  >
                    {mode}
                  </Button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Offline Storage & Sync</CardTitle>
            <CardDescription>IndexedDB outbox queue and manual sync trigger</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Connectivity</span>
              <Badge variant={isOnline ? 'default' : 'warning'}>
                {isOnline ? 'Online' : 'Offline'}
              </Badge>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Pending outbox items</span>
              <span className="font-mono font-semibold tabular-nums">{pendingCount}</span>
            </div>
            {lastSyncedAt && (
              <p className="text-xs text-muted-foreground">Last synced: {lastSyncedAt}</p>
            )}
            {syncError && <p className="text-xs text-destructive">{syncError}</p>}

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                onClick={() => void syncNow()}
                disabled={!isOnline || isSyncing}
              >
                <RefreshCw className="h-4 w-4" />
                Sync Now
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={() => void handleClearCache()}>
                <Trash2 className="h-4 w-4" />
                Clear Local Cache
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-primary" />
              Security & Sessions
            </CardTitle>
            <CardDescription>
              Update your password or revoke all active refresh-token sessions
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <form onSubmit={handleSubmit(onChangePassword)} className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="currentPassword">Current Password</Label>
                <Input id="currentPassword" type="password" {...register('currentPassword')} />
                {errors.currentPassword && (
                  <p className="text-xs text-destructive">{errors.currentPassword.message}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="newPassword">New Password</Label>
                <Input id="newPassword" type="password" {...register('newPassword')} />
                {errors.newPassword && (
                  <p className="text-xs text-destructive">{errors.newPassword.message}</p>
                )}
              </div>
              <div className="flex flex-wrap gap-2 sm:col-span-2">
                <Button type="submit" disabled={isSubmitting || !user}>
                  {isSubmitting ? 'Updating...' : 'Change Password'}
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  disabled={!user}
                  onClick={() => void authService.logoutAll()}
                >
                  Log out of all devices
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
