import {
  ApiSuccessResponse,
  SyncOperationStatus,
  SyncPushRequest,
  SyncPushResponse,
} from '@/shared';
import { apiClient } from '@/lib/api-client';
import { useAuthStore } from '@/stores/auth.store';
import { useOfflineStore } from '@/stores/offline.store';
import { db } from './database';
import { getPendingMutations } from './outbox';

async function getOrCreateDeviceId(): Promise<string> {
  const existing = await db.settings.get('deviceId');
  if (existing) {
    return existing.value;
  }
  const generated =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `device-${Date.now()}`;
  await db.settings.put({ key: 'deviceId', value: generated });
  return generated;
}

export async function refreshPendingCount(): Promise<number> {
  const pending = await getPendingMutations();
  useOfflineStore.getState().setPendingCount(pending.length);
  return pending.length;
}

export async function syncNow(): Promise<void> {
  const store = useOfflineStore.getState();
  const accessToken = useAuthStore.getState().accessToken;

  if (!store.isOnline || !accessToken || store.isSyncing) {
    return;
  }

  const pending = await getPendingMutations();
  if (pending.length === 0) {
    store.setPendingCount(0);
    return;
  }

  store.setSyncing(true);
  store.setSyncError(null);

  try {
    const deviceId = await getOrCreateDeviceId();
    const requestBody: SyncPushRequest = {
      deviceId,
      operations: pending.map((item) => ({
        clientMutationId: item.clientMutationId,
        entityType: item.entityType,
        operation: item.operation,
        entityId: item.entityId,
        expectedVersion: item.expectedVersion,
        payload: item.payload,
        createdAt: item.createdAt,
      })),
    };

    const { data } = await apiClient.post<ApiSuccessResponse<SyncPushResponse>>(
      '/sync/push',
      requestBody,
    );

    const now = new Date().toISOString();
    const conflictIds = new Set(data.data.conflicts.map((c) => c.clientMutationId));

    await db.transaction('rw', [db.outbox, db.transactions, db.sync_metadata], async () => {
      for (const result of data.data.results) {
        if (result.status === SyncOperationStatus.PROCESSED) {
          await db.outbox.update(result.clientMutationId, {
            status: 'SYNCED',
            updatedAt: now,
          });
          await db.transactions
            .where('clientMutationId')
            .equals(result.clientMutationId)
            .modify({
              syncStatus: 'SYNCED',
              version: result.serverVersion ?? 1,
              updatedAt: now,
            });
        } else if (conflictIds.has(result.clientMutationId)) {
          await db.outbox.update(result.clientMutationId, {
            status: 'CONFLICT',
            lastError: result.reason ?? 'Version conflict detected',
            updatedAt: now,
          });
        } else {
          const existing = await db.outbox.get(result.clientMutationId);
          await db.outbox.update(result.clientMutationId, {
            status: 'FAILED',
            retryCount: (existing?.retryCount ?? 0) + 1,
            lastError: result.reason ?? 'Rejected by server',
            updatedAt: now,
          });
        }
      }

      if (data.data.serverCursor) {
        await db.sync_metadata.put({
          key: 'lastCursor',
          value: data.data.serverCursor,
          updatedAt: now,
        });
      }
    });

    if (data.data.conflicts.length > 0) {
      store.setConflicts(data.data.conflicts);
    }
    store.setSyncSuccess(now);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Synchronization failed';
    store.setSyncError(message);
  } finally {
    await refreshPendingCount();
    store.setSyncing(false);
  }
}
