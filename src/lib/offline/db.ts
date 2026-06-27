import Dexie, { type EntityTable } from 'dexie';

export interface SyncJob {
  id?: number;
  action: string;
  payload: any;
  status: 'pending' | 'processing' | 'failed';
  error?: string;
  timestamp: string;
  retryCount: number;
}

const db = new Dexie('HealthyFamilyOfflineDB') as Dexie & {
  sync_queue: EntityTable<SyncJob, 'id'>;
};

db.version(1).stores({
  sync_queue: '++id, action, status, timestamp'
});

export { db };
