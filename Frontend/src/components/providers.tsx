'use client';

import * as React from 'react';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { ThemeProvider } from 'next-themes';
import { refreshPendingCount, syncNow } from '@/offline/sync-engine';
import { authService } from '@/services/auth.service';
import {
  getStoredRefreshToken,
  getStoredUserProfile,
  useAuthStore,
} from '@/stores/auth.store';
import { useOfflineStore } from '@/stores/offline.store';

function OfflineBootstrap() {
  const queryClient = useQueryClient();
  const setOnline = useOfflineStore((s) => s.setOnline);
  const setHydrated = useAuthStore((s) => s.setHydrated);
  const userId = useAuthStore((s) => s.user?.id ?? null);
  const prevUserIdRef = React.useRef<string | null>(null);

  React.useEffect(() => {
    if (prevUserIdRef.current !== userId) {
      queryClient.clear();
      prevUserIdRef.current = userId;
    }
  }, [queryClient, userId]);

  React.useEffect(() => {
    const onlineNow = typeof navigator !== 'undefined' ? navigator.onLine : true;
    setOnline(onlineNow);
    void refreshPendingCount();

    // Instant 0ms hydration from persisted session (never block UI on cold-start network refresh)
    const cachedUser = getStoredUserProfile();
    const storedRefreshToken = getStoredRefreshToken();
    if (cachedUser && !useAuthStore.getState().user) {
      useAuthStore.getState().setUser(cachedUser);
    }
    setHydrated(true);

    // Refresh access token silently in the background only if a persisted session exists
    if (onlineNow && (storedRefreshToken || cachedUser)) {
      void authService.refresh().catch(() => null);
    }

    const handleOnline = () => {
      setOnline(true);
      if (!useAuthStore.getState().accessToken) {
        void authService.refresh().then(() => syncNow());
      } else {
        void syncNow();
      }
    };
    const handleOffline = () => {
      setOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [setOnline, setHydrated]);

  return null;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = React.useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <QueryClientProvider client={queryClient}>
        <OfflineBootstrap />
        {children}
      </QueryClientProvider>
    </ThemeProvider>
  );
}
