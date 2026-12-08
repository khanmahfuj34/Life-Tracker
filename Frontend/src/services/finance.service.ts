import {
  ApiSuccessResponse,
  BillFrequency,
  BillStatus,
  BudgetPeriod,
  CategoryType,
  DebtStatus,
  DebtType,
  PaginationMeta,
  SavingsGoalStatus,
  TransactionStatus,
  TransactionType,
  WalletType,
} from '@/shared';
import { apiClient } from '@/lib/api-client';
import { DashboardPeriod } from '@/stores/ui.store';

export interface WalletDto {
  id: string;
  userId: string;
  name: string;
  type: WalletType;
  currency: 'BDT';
  openingBalanceMinor: string;
  balanceMinor: string;
  color: string;
  icon: string;
  isArchived: boolean;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryDto {
  id: string;
  userId: string | null;
  name: string;
  type: CategoryType;
  parentId: string | null;
  icon: string;
  color: string;
  isDefault: boolean;
  isActive: boolean;
}

export interface TransactionDto {
  id: string;
  userId: string;
  type: TransactionType;
  amountMinor: string;
  currency: 'BDT';
  categoryId: string | null;
  walletId: string | null;
  transfer: { fromWalletId: string; toWalletId: string } | null;
  description: string;
  note: string | null;
  transactionDate: string;
  tags: string[];
  status: TransactionStatus;
  clientMutationId: string | null;
  version: number;
}

export interface BudgetDto {
  id: string;
  name: string;
  categoryId: string | null;
  amountMinor: string;
  spentMinor: string;
  remainingMinor: string;
  usagePercent: number;
  alertLevel: 'OK' | 'WARNING' | 'CRITICAL' | 'EXCEEDED';
  period: BudgetPeriod;
  startDate: string;
  endDate: string;
  isActive: boolean;
}

export interface SavingsGoalDto {
  id: string;
  title: string;
  description: string | null;
  targetAmountMinor: string;
  currentAmountMinor: string;
  targetDate: string | null;
  status: SavingsGoalStatus;
}

export interface DebtDto {
  id: string;
  type: DebtType;
  personName: string;
  contact: string | null;
  principalAmountMinor: string;
  outstandingAmountMinor: string;
  interestAmountMinor: string;
  dueDate: string | null;
  status: DebtStatus;
  description: string | null;
}

export interface DebtSummaryDto {
  totalBorrowedOutstandingMinor: string;
  totalLentOutstandingMinor: string;
  openBorrowedCount: number;
  openLentCount: number;
}

export interface BillDto {
  id: string;
  title: string;
  amountMinor: string;
  categoryId: string | null;
  walletId: string | null;
  frequency: BillFrequency;
  dueDate: string;
  nextDueDate: string | null;
  status: BillStatus;
}

export interface DashboardSummaryDto {
  totalBalanceMinor: string;
  activeWalletCount: number;
  incomeMinor: string;
  expenseMinor: string;
  netSavingsMinor: string;
}

export interface CashFlowPointDto {
  label: string;
  incomeMinor: string;
  expenseMinor: string;
}

export interface CategoryBreakdownDto {
  categoryId: string | null;
  name: string;
  color: string;
  amountMinor: string;
}

export const financeService = {
  // Dashboard
  async getDashboardSummary(period: DashboardPeriod): Promise<DashboardSummaryDto> {
    const { data } = await apiClient.get<ApiSuccessResponse<DashboardSummaryDto>>(
      '/dashboard/summary',
      { params: { period } },
    );
    return data.data;
  },
  async getDashboardCashFlow(period: DashboardPeriod): Promise<CashFlowPointDto[]> {
    const { data } = await apiClient.get<ApiSuccessResponse<CashFlowPointDto[]>>(
      '/dashboard/cash-flow',
      { params: { period } },
    );
    return data.data;
  },
  async getDashboardCategories(period: DashboardPeriod): Promise<CategoryBreakdownDto[]> {
    const { data } = await apiClient.get<ApiSuccessResponse<CategoryBreakdownDto[]>>(
      '/dashboard/category-breakdown',
      { params: { period } },
    );
    return data.data;
  },

  // Wallets
  async listWallets(includeArchived = false) {
    const { data } = await apiClient.get<
      ApiSuccessResponse<{ wallets: WalletDto[]; totalActiveBalanceMinor: string }>
    >('/wallets', { params: { includeArchived } });
    return data.data;
  },
  async createWallet(input: { name: string; type: WalletType; openingBalance: string }) {
    const { data } = await apiClient.post<ApiSuccessResponse<WalletDto>>('/wallets', input);
    return data.data;
  },
  async archiveWallet(id: string, isArchived: boolean) {
    const { data } = await apiClient.patch<ApiSuccessResponse<WalletDto>>(`/wallets/${id}/archive`, {
      isArchived,
    });
    return data.data;
  },

  // Categories
  async listCategories(type?: CategoryType) {
    const { data } = await apiClient.get<ApiSuccessResponse<CategoryDto[]>>('/categories', {
      params: type ? { type } : undefined,
    });
    return data.data;
  },
  async createCategory(input: { name: string; type: CategoryType; color?: string }) {
    const { data } = await apiClient.post<ApiSuccessResponse<CategoryDto>>('/categories', input);
    return data.data;
  },
  async deactivateCategory(id: string) {
    const { data } = await apiClient.delete<ApiSuccessResponse<CategoryDto>>(`/categories/${id}`);
    return data.data;
  },

  // Transactions
  async listTransactions(params?: {
    page?: number;
    limit?: number;
    type?: TransactionType;
    search?: string;
  }) {
    const { data } = await apiClient.get<ApiSuccessResponse<TransactionDto[], PaginationMeta>>(
      '/transactions',
      { params },
    );
    return { items: data.data, meta: data.meta };
  },
  async createTransaction(input: {
    type: TransactionType.INCOME | TransactionType.EXPENSE;
    amount: string;
    walletId?: string;
    categoryId?: string;
    description: string;
    transactionDate: string;
    clientMutationId?: string;
  }) {
    const { data } = await apiClient.post<ApiSuccessResponse<TransactionDto>>(
      '/transactions',
      input,
    );
    return data.data;
  },
  async createTransfer(input: {
    fromWalletId: string;
    toWalletId: string;
    amount: string;
    description: string;
    transactionDate: string;
    clientMutationId?: string;
  }) {
    const { data } = await apiClient.post<ApiSuccessResponse<TransactionDto>>(
      '/transactions/transfer',
      input,
    );
    return data.data;
  },
  async voidTransaction(id: string) {
    const { data } = await apiClient.delete<ApiSuccessResponse<TransactionDto>>(
      `/transactions/${id}`,
    );
    return data.data;
  },

  // Budgets
  async listBudgets() {
    const { data } = await apiClient.get<ApiSuccessResponse<BudgetDto[]>>('/budgets');
    return data.data;
  },
  async createBudget(input: {
    name: string;
    categoryId?: string;
    amount: string;
    period: BudgetPeriod;
    startDate: string;
    endDate: string;
  }) {
    const { data } = await apiClient.post<ApiSuccessResponse<BudgetDto>>('/budgets', input);
    return data.data;
  },
  async deleteBudget(id: string) {
    await apiClient.delete(`/budgets/${id}`);
  },

  // Savings
  async listSavingsGoals() {
    const { data } = await apiClient.get<ApiSuccessResponse<SavingsGoalDto[]>>('/savings/goals');
    return data.data;
  },
  async createSavingsGoal(input: { title: string; targetAmount: string; targetDate?: string }) {
    const { data } = await apiClient.post<ApiSuccessResponse<SavingsGoalDto>>(
      '/savings/goals',
      input,
    );
    return data.data;
  },
  async contributeToGoal(
    goalId: string,
    input: { amount: string; sourceWalletId: string; destinationWalletId: string },
  ) {
    const { data } = await apiClient.post(`/savings/goals/${goalId}/contributions`, input);
    return data.data;
  },

  // Debts
  async listDebts(type?: DebtType) {
    const { data } = await apiClient.get<ApiSuccessResponse<DebtDto[]>>('/debts', {
      params: type ? { type } : undefined,
    });
    return data.data;
  },
  async getDebtSummary() {
    const { data } = await apiClient.get<ApiSuccessResponse<DebtSummaryDto>>('/debts/summary');
    return data.data;
  },
  async createDebt(input: {
    type: DebtType;
    personName: string;
    principalAmount: string;
    walletId?: string;
    dueDate?: string;
    description?: string;
  }) {
    const { data } = await apiClient.post<ApiSuccessResponse<DebtDto>>('/debts', input);
    return data.data;
  },
  async recordRepayment(
    debtId: string,
    input: { principalPaid: string; interestPaid?: string; walletId: string },
  ) {
    const { data } = await apiClient.post(`/debts/${debtId}/repayments`, input);
    return data.data;
  },

  // Bills
  async listBills() {
    const { data } = await apiClient.get<ApiSuccessResponse<BillDto[]>>('/bills');
    return data.data;
  },
  async listUpcomingBills() {
    const { data } = await apiClient.get<ApiSuccessResponse<BillDto[]>>('/bills/upcoming');
    return data.data;
  },
  async listOverdueBills() {
    const { data } = await apiClient.get<ApiSuccessResponse<BillDto[]>>('/bills/overdue');
    return data.data;
  },
  async createBill(input: {
    title: string;
    amount: string;
    frequency: BillFrequency;
    dueDate: string;
    categoryId?: string;
  }) {
    const { data } = await apiClient.post<ApiSuccessResponse<BillDto>>('/bills', input);
    return data.data;
  },
  async payBill(billId: string, walletId: string) {
    const { data } = await apiClient.post(`/bills/${billId}/payments`, { walletId });
    return data.data;
  },
};
