import { observationService, productionItemService } from './api.service';
import { ProductionStatus } from '../types';
import {
  PendingActionRecord,
  countPendingActions,
  deletePendingAction,
  getPendingActions,
  updatePendingAction,
} from './offlineQueue.service';

let isSyncing = false;

const processAction = async (action: PendingActionRecord) => {
  if (!action.id) return;

  if (action.type === 'CREATE_UNIT_OBSERVATION') {
    const payload = action.payload as {
      unitId: string;
      data: {
        content: string;
        isInternal?: boolean;
        imageUrls: string[];
        type?: 'AFTER_WORK' | 'GENERAL';
      };
    };
    await observationService.createForUnit(payload.unitId, payload.data);
    await deletePendingAction(action.id);
    return;
  }

  if (action.type === 'UPDATE_PRODUCTION_ITEM') {
    const payload = action.payload as {
      itemId: string;
      data: {
        designation?: string;
        dimensions?: string;
        quantity?: number;
        finishing?: string;
        status?: ProductionStatus;
        progressPercentage?: number;
        clientObservation?: string;
        internalObservation?: string;
        reliquat?: number;
        unitId?: string;
      };
    };
    await productionItemService.update(payload.itemId, payload.data);
    await deletePendingAction(action.id);
  }
};

export const syncPendingActions = async () => {
  if (isSyncing || typeof navigator !== 'undefined' && !navigator.onLine) {
    return { synced: 0, failed: 0, pending: await countPendingActions() };
  }

  isSyncing = true;
  let synced = 0;
  let failed = 0;

  try {
    const pendingActions = await getPendingActions();

    for (const action of pendingActions) {
      if (!action.id) continue;
      try {
        await processAction(action);
        synced += 1;
      } catch (error) {
        failed += 1;
        const message = error instanceof Error ? error.message : 'Sync failed';
        await updatePendingAction(action.id, {
          retries: (action.retries ?? 0) + 1,
          lastError: message,
        });
      }
    }
  } finally {
    isSyncing = false;
  }

  return { synced, failed, pending: await countPendingActions() };
};

export const initOfflineSync = (onSyncComplete?: (payload: { synced: number; failed: number; pending: number }) => void) => {
  const runSync = async () => {
    const result = await syncPendingActions();
    onSyncComplete?.(result);
  };

  const onlineHandler = () => {
    void runSync();
  };

  window.addEventListener('online', onlineHandler);

  if (navigator.onLine) {
    void runSync();
  }

  return () => {
    window.removeEventListener('online', onlineHandler);
  };
};
