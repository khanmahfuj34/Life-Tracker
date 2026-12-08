import {
  SyncEntityType,
  SyncOperationType,
  TransactionStatus,
  TransactionType,
  addMinor,
  assertPositiveMinor,
  subtractMinor,
} from '@/shared';
import { db, LifeTrackerDB, LocalTransaction, OutboxMutation } from './database';

function generateId(): string {
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  return `lt-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
}

export interface CreateOfflineTransactionInput {
  type: TransactionType;
  amountMinor: string;
  walletId?: string;
  fromWalletId?: string;
  toWalletId?: string;
  categoryId?: string;
  description: string;
  note?: string;
  transactionDate: string;
}

export async function enqueueMutation(
  mutation: {
    entityType: SyncEntityType;
    operation: SyncOperationType;
    entityId: string;
    expectedVersion?: number;
    payload: Record<string, unknown>;
    clientMutationId?: string;
  },
  database: LifeTrackerDB = db,
): Promise<OutboxMutation> {
  const now = new Date().toISOString();
  const entry: OutboxMutation = {
    clientMutationId: mutation.clientMutationId ?? generateId(),
    entityType: mutation.entityType,
    operation: mutation.operation,
    entityId: mutation.entityId,
    expectedVersion: mutation.expectedVersion,
    payload: mutation.payload,
    status: 'PENDING',
    retryCount: 0,
    createdAt: now,
    updatedAt: now,
  };

  await database.outbox.put(entry);
  return entry;
}

export async function getPendingMutations(database: LifeTrackerDB = db): Promise<OutboxMutation[]> {
  return database.outbox
    .where('status')
    .anyOf('PENDING', 'FAILED')
    .sortBy('createdAt');
}

/**
 * Records a transaction locally in IndexedDB, updates local wallet balance projections
 * atomically inside a Dexie transaction, and appends an idempotent mutation to the outbox.
 */
export async function createOfflineTransaction(
  input: CreateOfflineTransactionInput,
  database: LifeTrackerDB = db,
): Promise<{ transaction: LocalTransaction; mutation: OutboxMutation }> {
  const amount = assertPositiveMinor(input.amountMinor);
  const now = new Date().toISOString();
  const localId = generateId();
  const clientMutationId = generateId();

  const transaction: LocalTransaction = {
    id: localId,
    type: input.type,
    amountMinor: amount.toString(),
    currency: 'BDT',
    categoryId: input.categoryId,
    walletId: input.walletId,
    fromWalletId: input.fromWalletId,
    toWalletId: input.toWalletId,
    description: input.description.trim(),
    note: input.note?.trim(),
    transactionDate: input.transactionDate,
    status: TransactionStatus.POSTED,
    clientMutationId,
    syncStatus: 'PENDING',
    version: 1,
    createdAt: now,
    updatedAt: now,
  };

  const mutation: OutboxMutation = {
    clientMutationId,
    entityType: SyncEntityType.TRANSACTION,
    operation: SyncOperationType.CREATE,
    entityId: localId,
    payload: {
      type: input.type,
      amount: amount.toString(),
      walletId: input.walletId,
      fromWalletId: input.fromWalletId,
      toWalletId: input.toWalletId,
      categoryId: input.categoryId,
      description: transaction.description,
      note: transaction.note,
      transactionDate: input.transactionDate,
    },
    status: 'PENDING',
    retryCount: 0,
    createdAt: now,
    updatedAt: now,
  };

  await database.transaction('rw', [database.transactions, database.wallets, database.outbox], async () => {
    await database.transactions.put(transaction);
    await database.outbox.put(mutation);

    if (input.type === TransactionType.INCOME && input.walletId) {
      const wallet = await database.wallets.get(input.walletId);
      if (wallet) {
        await database.wallets.update(wallet.id, {
          balanceMinor: addMinor(wallet.balanceMinor, amount).toString(),
          updatedAt: now,
        });
      }
    } else if (input.type === TransactionType.EXPENSE && input.walletId) {
      const wallet = await database.wallets.get(input.walletId);
      if (wallet) {
        await database.wallets.update(wallet.id, {
          balanceMinor: subtractMinor(wallet.balanceMinor, amount).toString(),
          updatedAt: now,
        });
      }
    } else if (
      input.type === TransactionType.TRANSFER &&
      input.fromWalletId &&
      input.toWalletId
    ) {
      const [fromWallet, toWallet] = await Promise.all([
        database.wallets.get(input.fromWalletId),
        database.wallets.get(input.toWalletId),
      ]);

      if (fromWallet) {
        await database.wallets.update(fromWallet.id, {
          balanceMinor: subtractMinor(fromWallet.balanceMinor, amount).toString(),
          updatedAt: now,
        });
      }
      if (toWallet) {
        await database.wallets.update(toWallet.id, {
          balanceMinor: addMinor(toWallet.balanceMinor, amount).toString(),
          updatedAt: now,
        });
      }
    }
  });

  return { transaction, mutation };
}
