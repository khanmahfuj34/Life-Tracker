'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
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
    return null;
  }

  if (mode === 'protected' && !user) {
    return null;
  }

  if (mode === 'guest' && user) {
    return null;
  }

  return <>{children}</>;
}
