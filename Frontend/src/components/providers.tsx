'use client';

import * as React from 'react';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { ThemeProvider } from 'next-themes';
import { refreshPendingCount, syncNow } from '@/offline/sync-engine';
import { authService } from '@/services/auth.service';
import { getStoredUserProfile, useAuthStore } from '@/stores/auth.store';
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

    // Restore cached user immediately for instant UX / offline resilience
    const cachedUser = getStoredUserProfile();
    if (cachedUser && !useAuthStore.getState().user) {
      useAuthStore.getState().setUser(cachedUser);
    }

    // Restore session silently via HttpOnly refresh cookie or stored rotating refresh token
    if (onlineNow) {
      void authService
        .refresh()
        .catch(() => null)
        .finally(() => {
          setHydrated(true);
        });
    } else {
      setHydrated(true);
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
