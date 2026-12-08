import { create } from 'zustand';

export type DashboardPeriod =
  | 'TODAY'
  | 'THIS_WEEK'
  | 'THIS_MONTH'
  | 'LAST_MONTH'
  | 'THIS_YEAR';

interface UiState {
  sidebarCollapsed: boolean;
  mobileMenuOpen: boolean;
  dashboardPeriod: DashboardPeriod;
  pendingNewTransaction: boolean;
  newTransactionRequestId: number;
  toggleSidebar: () => void;
  setMobileMenuOpen: (open: boolean) => void;
  setDashboardPeriod: (period: DashboardPeriod) => void;
  requestNewTransaction: () => void;
  consumeNewTransaction: () => void;
}

export const useUiStore = create<UiState>((set) => ({
  sidebarCollapsed: false,
  mobileMenuOpen: false,
  dashboardPeriod: 'THIS_MONTH',
  pendingNewTransaction: false,
  newTransactionRequestId: 0,
  toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
  setMobileMenuOpen: (mobileMenuOpen) => set({ mobileMenuOpen }),
  setDashboardPeriod: (dashboardPeriod) => set({ dashboardPeriod }),
  requestNewTransaction: () =>
    set((state) => ({
      pendingNewTransaction: true,
      newTransactionRequestId: state.newTransactionRequestId + 1,
    })),
  consumeNewTransaction: () => set({ pendingNewTransaction: false }),
}));
