import 'fake-indexeddb/auto';
import { TransactionType, WalletType } from '@/shared';
import { clearUserOfflineData, LifeTrackerDB } from '../database';
import { createOfflineTransaction, getPendingMutations } from '../outbox';

describe('Offline outbox and IndexedDB projection', () => {
  let testDb: LifeTrackerDB;

  beforeEach(async () => {
    testDb = new LifeTrackerDB(`life_tracker_test_${Date.now()}_${Math.random()}`);
    await testDb.wallets.put({
      id: 'wallet-cash',
      name: 'Cash',
      type: WalletType.CASH,
      currency: 'BDT',
      openingBalanceMinor: '100000',
      balanceMinor: '100000',
      color: '#059669',
      icon: 'banknote',
      isArchived: false,
      version: 1,
      updatedAt: new Date().toISOString(),
    });
  });

  afterEach(async () => {
    await testDb.delete();
  });

  it('stores offline expense, projects wallet balance, and enqueues unique clientMutationId', async () => {
    const { transaction, mutation } = await createOfflineTransaction(
      {
        type: TransactionType.EXPENSE,
        amountMinor: '25050',
        walletId: 'wallet-cash',
        description: 'Grocery purchase offline',
        transactionDate: '2026-12-08T10:00:00.000Z',
      },
      testDb,
    );

    expect(transaction.syncStatus).toBe('PENDING');
    expect(transaction.amountMinor).toBe('25050');
    expect(mutation.clientMutationId).toBeTruthy();

    const updatedWallet = await testDb.wallets.get('wallet-cash');
    expect(updatedWallet?.balanceMinor).toBe('74950');

    const pending = await getPendingMutations(testDb);
    expect(pending).toHaveLength(1);
    expect(pending[0].clientMutationId).toBe(mutation.clientMutationId);
  });

  it('clears all user-specific offline caches on logout', async () => {
    await createOfflineTransaction(
      {
        type: TransactionType.INCOME,
        amountMinor: '50000',
        walletId: 'wallet-cash',
        description: 'Freelance payout',
        transactionDate: '2026-12-08T10:00:00.000Z',
      },
      testDb,
    );

    await clearUserOfflineData(testDb);

    expect(await testDb.transactions.count()).toBe(0);
    expect(await testDb.wallets.count()).toBe(0);
    expect(await testDb.outbox.count()).toBe(0);
  });
});
