import { create } from 'zustand';
import { UserProfile } from '@/shared';

interface AuthState {
  accessToken: string | null;
  user: UserProfile | null;
  isHydrated: boolean;
  setSession: (accessToken: string, user: UserProfile) => void;
  setUser: (user: UserProfile | null) => void;
  clearSession: () => void;
  setHydrated: (hydrated: boolean) => void;
}

/**
 * Keeps access token strictly in memory (never localStorage or IndexedDB) per PRD Section 7.5 & 9.1.
 */
export const useAuthStore = create<AuthState>((set) => ({
  accessToken: null,
  user: null,
  isHydrated: false,
  setSession: (accessToken, user) => set({ accessToken, user, isHydrated: true }),
  setUser: (user) => set({ user }),
  clearSession: () => set({ accessToken: null, user: null, isHydrated: true }),
  setHydrated: (isHydrated) => set({ isHydrated }),
}));
