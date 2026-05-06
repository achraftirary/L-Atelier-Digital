import { DBSchema, IDBPDatabase, openDB } from 'idb';
import { ProductionStatus } from '../types';

export type PendingActionType = 'CREATE_UNIT_OBSERVATION' | 'UPDATE_PRODUCTION_ITEM';

export interface PendingCreateUnitObservationPayload {
  unitId: string;
  data: {
    content: string;
    isInternal?: boolean;
    imageUrls: string[];
    type?: 'AFTER_WORK' | 'GENERAL';
  };
}

export interface PendingUpdateProductionItemPayload {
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
}

export interface PendingActionRecord {
  id?: number;
  type: PendingActionType;
  payload: PendingCreateUnitObservationPayload | PendingUpdateProductionItemPayload;
  createdAt: string;
  retries: number;
  lastError?: string;
}

interface OfflineQueueDb extends DBSchema {
  pendingActions: {
    key: number;
    value: PendingActionRecord;
    indexes: {
      'by-created-at': string;
    };
  };
}

const DB_NAME = 'atelier-digital-offline';
const DB_VERSION = 1;
const STORE_NAME = 'pendingActions';

let dbPromise: Promise<IDBPDatabase<OfflineQueueDb>> | null = null;

const getDb = () => {
  if (!dbPromise) {
    dbPromise = openDB<OfflineQueueDb>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'id', autoIncrement: true });
          store.createIndex('by-created-at', 'createdAt');
        }
      },
    });
  }
  return dbPromise;
};

const notifyQueueChange = async () => {
  if (typeof window === 'undefined') return;
  const count = await countPendingActions();
  window.dispatchEvent(new CustomEvent('offline-queue-changed', { detail: { count } }));
};

export const addPendingAction = async (
  type: PendingActionType,
  payload: PendingCreateUnitObservationPayload | PendingUpdateProductionItemPayload
) => {
  const db = await getDb();
  await db.add(STORE_NAME, {
    type,
    payload,
    createdAt: new Date().toISOString(),
    retries: 0,
  });
  await notifyQueueChange();
};

export const getPendingActions = async (): Promise<PendingActionRecord[]> => {
  const db = await getDb();
  const actions = await db.getAllFromIndex(STORE_NAME, 'by-created-at');
  return actions.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
};

export const updatePendingAction = async (id: number, patch: Partial<PendingActionRecord>) => {
  const db = await getDb();
  const current = await db.get(STORE_NAME, id);
  if (!current) return;
  await db.put(STORE_NAME, { ...current, ...patch });
  await notifyQueueChange();
};

export const deletePendingAction = async (id: number) => {
  const db = await getDb();
  await db.delete(STORE_NAME, id);
  await notifyQueueChange();
};

export const countPendingActions = async () => {
  const db = await getDb();
  return db.count(STORE_NAME);
};
