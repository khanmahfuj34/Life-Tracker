import { create } from 'zustand';
import { SyncConflict } from '@/shared';

interface OfflineState {
  isOnline: boolean;
  pendingCount: number;
  isSyncing: boolean;
  lastSyncedAt: string | null;
  syncError: string | null;
  conflicts: SyncConflict[];
  setOnline: (isOnline: boolean) => void;
  setPendingCount: (count: number) => void;
  setSyncing: (isSyncing: boolean) => void;
  setSyncSuccess: (timestamp: string) => void;
  setSyncError: (error: string | null) => void;
  setConflicts: (conflicts: SyncConflict[]) => void;
}

export const useOfflineStore = create<OfflineState>((set) => ({
  isOnline: true,
  pendingCount: 0,
  isSyncing: false,
  lastSyncedAt: null,
  syncError: null,
  conflicts: [],
  setOnline: (isOnline) => set({ isOnline }),
  setPendingCount: (pendingCount) => set({ pendingCount }),
  setSyncing: (isSyncing) => set({ isSyncing }),
  setSyncSuccess: (lastSyncedAt) => set({ lastSyncedAt, syncError: null }),
  setSyncError: (syncError) => set({ syncError }),
  setConflicts: (conflicts) => set({ conflicts }),
}));
