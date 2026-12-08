import Dexie, { type Table } from 'dexie';
import {
  BillFrequency,
  BillStatus,
  BudgetPeriod,
  CategoryType,
  SavingsGoalStatus,
  SyncEntityType,
  SyncOperationType,
  TransactionStatus,
  TransactionType,
  WalletType,
} from '@/shared';

export interface LocalTransaction {
  id: string;
  userId?: string;
  type: TransactionType;
  amountMinor: string;
  currency: 'BDT';
  categoryId?: string;
  walletId?: string;
  fromWalletId?: string;
  toWalletId?: string;
  description: string;
  note?: string;
  transactionDate: string;
  status: TransactionStatus;
  clientMutationId?: string;
  syncStatus: 'SYNCED' | 'PENDING' | 'CONFLICT';
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface LocalWallet {
  id: string;
  name: string;
  type: WalletType;
  currency: 'BDT';
  openingBalanceMinor: string;
  balanceMinor: string;
  color: string;
  icon: string;
  isArchived: boolean;
  version: number;
  updatedAt: string;
}

export interface LocalCategory {
  id: string;
  name: string;
  type: CategoryType;
  icon: string;
  color: string;
  isDefault: boolean;
  isActive: boolean;
}

export interface LocalBudget {
  id: string;
  name: string;
  categoryId?: string;
  amountMinor: string;
  period: BudgetPeriod;
  startDate: string;
  endDate: string;
  isActive: boolean;
  version: number;
}

export interface LocalSavingsGoal {
  id: string;
  title: string;
  targetAmountMinor: string;
  currentAmountMinor: string;
  targetDate?: string;
  status: SavingsGoalStatus;
  version: number;
}

export interface LocalBill {
  id: string;
  title: string;
  amountMinor: string;
  frequency: BillFrequency;
  dueDate: string;
  nextDueDate?: string;
  status: BillStatus;
  version: number;
}

export interface OutboxMutation {
  clientMutationId: string;
  entityType: SyncEntityType;
  operation: SyncOperationType;
  entityId: string;
  expectedVersion?: number;
  payload: Record<string, unknown>;
  status: 'PENDING' | 'FAILED' | 'CONFLICT' | 'SYNCED';
  retryCount: number;
  lastError?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SyncMetadataRecord {
  key: string;
  value: string;
  updatedAt: string;
}

export interface LocalSettingsRecord {
  key: string;
  value: string;
}

export class LifeTrackerDB extends Dexie {
  transactions!: Table<LocalTransaction, string>;
  wallets!: Table<LocalWallet, string>;
  categories!: Table<LocalCategory, string>;
  budgets!: Table<LocalBudget, string>;
  savings!: Table<LocalSavingsGoal, string>;
  bills!: Table<LocalBill, string>;
  outbox!: Table<OutboxMutation, string>;
  sync_metadata!: Table<SyncMetadataRecord, string>;
  settings!: Table<LocalSettingsRecord, string>;

  constructor(dbName = 'life_tracker_offline') {
    super(dbName);
    this.version(1).stores({
      transactions: 'id, transactionDate, type, walletId, syncStatus, clientMutationId',
      wallets: 'id, type, isArchived',
      categories: 'id, type, isActive',
      budgets: 'id, startDate, endDate, isActive',
      savings: 'id, status',
      bills: 'id, nextDueDate, status',
      outbox: 'clientMutationId, status, entityType, createdAt',
      sync_metadata: 'key',
      settings: 'key',
    });
  }
}

export const db = new LifeTrackerDB();

/**
 * Clears all user-specific offline caches and queued mutations on logout (PRD Section 7.5).
 */
export async function clearUserOfflineData(database: LifeTrackerDB = db): Promise<void> {
  await database.transaction(
    'rw',
    [
      database.transactions,
      database.wallets,
      database.categories,
      database.budgets,
      database.savings,
      database.bills,
      database.outbox,
      database.sync_metadata,
    ],
    async () => {
      await database.transactions.clear();
      await database.wallets.clear();
      await database.categories.clear();
      await database.budgets.clear();
      await database.savings.clear();
      await database.bills.clear();
      await database.outbox.clear();
      await database.sync_metadata.clear();
    },
  );
}
