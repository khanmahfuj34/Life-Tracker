'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { useAuthStore } from '@/stores/auth.store';

interface AuthGuardProps {
  mode: 'protected' | 'guest';
  children: React.ReactNode;
}

export function AuthGuard({ mode, children }: AuthGuardProps) {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const isHydrated = useAuthStore((s) => s.isHydrated);

  React.useEffect(() => {
    if (!isHydrated) return;

    if (mode === 'protected' && !user) {
      router.replace('/login');
    } else if (mode === 'guest' && user) {
      router.replace('/dashboard');
    }
  }, [isHydrated, mode, router, user]);

  if (!isHydrated) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <Loader2 className="h-7 w-7 animate-spin text-primary" />
          <p className="text-sm font-medium">Loading your session...</p>
        </div>
      </div>
    );
  }

  if (mode === 'protected' && !user) {
    return null;
  }

  if (mode === 'guest' && user) {
    return null;
  }

  return <>{children}</>;
}
