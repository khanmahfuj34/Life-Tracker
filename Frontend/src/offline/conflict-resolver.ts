import { ConflictResolutionStrategy, SyncConflict, SyncEntityType } from '@/shared';
import { db, LifeTrackerDB } from './database';

/**
 * Resolves a version conflict explicitly chosen by the user (PRD Section 7.4).
 * Financial mutations never silently use last-write-wins.
 */
export async function resolveSyncConflict(
  conflict: SyncConflict,
  strategy: ConflictResolutionStrategy,
  database: LifeTrackerDB = db,
): Promise<void> {
  const now = new Date().toISOString();

  if (strategy === ConflictResolutionStrategy.KEEP_SERVER) {
    await database.transaction('rw', [database.outbox, database.transactions], async () => {
      await database.outbox.delete(conflict.clientMutationId);

      if (conflict.entityType === SyncEntityType.TRANSACTION) {
        await database.transactions.update(conflict.entityId, {
          syncStatus: 'SYNCED',
          version: conflict.serverVersion,
          updatedAt: now,
        });
      }
    });
    return;
  }

  // RETRY_WITH_CLIENT: rebase expectedVersion onto latest serverVersion and re-queue
  await database.outbox.update(conflict.clientMutationId, {
    expectedVersion: conflict.serverVersion,
    status: 'PENDING',
    lastError: undefined,
    updatedAt: now,
  });
}
