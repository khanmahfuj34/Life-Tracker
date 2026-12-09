import { create } from 'zustand';
import { UserProfile } from '@/shared';

const REFRESH_TOKEN_STORAGE_KEY = 'lt_refresh_token';
const USER_PROFILE_STORAGE_KEY = 'lt_user_profile';

export function getStoredRefreshToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function getStoredUserProfile(): UserProfile | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(USER_PROFILE_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as UserProfile) : null;
  } catch {
    return null;
  }
}

function persistSession(user: UserProfile, refreshToken?: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(USER_PROFILE_STORAGE_KEY, JSON.stringify(user));
    if (refreshToken) {
      window.localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, refreshToken);
    }
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

function clearPersistedSession(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY);
    window.localStorage.removeItem(USER_PROFILE_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

interface AuthState {
  accessToken: string | null;
  user: UserProfile | null;
  isHydrated: boolean;
  setSession: (accessToken: string, user: UserProfile, refreshToken?: string) => void;
  setUser: (user: UserProfile | null) => void;
  clearSession: () => void;
  setHydrated: (hydrated: boolean) => void;
}

/**
 * Keeps access token strictly in memory while persisting the rotating refresh token
 * and user profile so users stay signed in across reloads/offline restarts until explicit logout.
 */
export const useAuthStore = create<AuthState>((set) => ({
  accessToken: null,
  user: null,
  isHydrated: false,
  setSession: (accessToken, user, refreshToken) => {
    persistSession(user, refreshToken);
    set({ accessToken, user, isHydrated: true });
  },
  setUser: (user) => {
    if (user) {
      persistSession(user);
    }
    set({ user });
  },
  clearSession: () => {
    clearPersistedSession();
    set({ accessToken: null, user: null, isHydrated: true });
  },
  setHydrated: (isHydrated) => set({ isHydrated }),
}));
