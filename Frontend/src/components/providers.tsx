'use client';

import * as React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from 'next-themes';
import { refreshPendingCount, syncNow } from '@/offline/sync-engine';
import { authService } from '@/services/auth.service';
import { useAuthStore } from '@/stores/auth.store';
import { useOfflineStore } from '@/stores/offline.store';

function OfflineBootstrap() {
  const setOnline = useOfflineStore((s) => s.setOnline);
  const setHydrated = useAuthStore((s) => s.setHydrated);

  React.useEffect(() => {
    setOnline(typeof navigator !== 'undefined' ? navigator.onLine : true);
    void refreshPendingCount();

    // Restore session silently via HttpOnly refresh cookie if present
    void authService
      .refresh()
      .catch(() => null)
      .finally(() => {
        setHydrated(true);
      });

    const handleOnline = () => {
      setOnline(true);
      void syncNow();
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
