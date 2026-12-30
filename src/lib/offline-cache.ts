import AsyncStorage from '@react-native-async-storage/async-storage';

const K = {
  list: (col: string, scope: string) => `gg:list:${col}:${scope}`,
  one:  (col: string, id: string)  => `gg:one:${col}:${id}`,
  queue: 'gg:sync_queue',
};

// ── List cache ────────────────────────────────────────────────────────────

export async function cacheList(col: string, scope: string, data: any[]) {
  await AsyncStorage.setItem(K.list(col, scope), JSON.stringify(data));
}

export async function getCachedList(col: string, scope: string): Promise<any[]> {
  const raw = await AsyncStorage.getItem(K.list(col, scope));
  return raw ? JSON.parse(raw) : [];
}

async function listKeysForCollection(col: string): Promise<string[]> {
  try {
    const all = await AsyncStorage.getAllKeys();
    const prefix = `gg:list:${col}:`;
    return all.filter(k => k.startsWith(prefix));
  } catch {
    return [];
  }
}

export async function patchCachedListItem(col: string, _scope: string, id: string, data: any) {
  const keys = await listKeysForCollection(col);
  await Promise.all(keys.map(async (key) => {
    try {
      const raw = await AsyncStorage.getItem(key);
      if (!raw) return;
      const list = JSON.parse(raw);
      const i = list.findIndex((r: any) => r.id === id);
      if (i >= 0) {
        list[i] = { ...list[i], ...data };
        await AsyncStorage.setItem(key, JSON.stringify(list));
      }
    } catch {}
  }));
}

export async function addToCachedList(col: string, scope: string, record: any) {
  const list = await getCachedList(col, scope);
  if (!list.find((r: any) => r.id === record.id)) {
    await cacheList(col, scope, [record, ...list]);
  }
}

export async function removeFromCachedList(col: string, _scope: string, id: string) {
  const keys = await listKeysForCollection(col);
  await Promise.all(keys.map(async (key) => {
    try {
      const raw = await AsyncStorage.getItem(key);
      if (!raw) return;
      const list = JSON.parse(raw);
      const filtered = list.filter((r: any) => r.id !== id);
      if (filtered.length !== list.length) {
        await AsyncStorage.setItem(key, JSON.stringify(filtered));
      }
    } catch {}
  }));
}

export async function clearAllOfflineCaches() {
  try {
    const all = await AsyncStorage.getAllKeys();
    const toRemove = all.filter(k => k.startsWith('gg:'));
    if (toRemove.length) await AsyncStorage.multiRemove(toRemove);
  } catch {}
}

// ── Single-record cache ───────────────────────────────────────────────────

export async function cacheOne(col: string, id: string, data: any) {
  await AsyncStorage.setItem(K.one(col, id), JSON.stringify(data));
}

export async function getCachedOne(col: string, id: string): Promise<any | null> {
  const raw = await AsyncStorage.getItem(K.one(col, id));
  return raw ? JSON.parse(raw) : null;
}

// ── Sync queue ────────────────────────────────────────────────────────────

export interface SyncOp {
  id: string;
  collection: string;
  action: 'create' | 'update' | 'delete';
  recordId: string;
  data?: any;
  userId: string;
  queuedAt: string;
}

export async function enqueueOp(op: Omit<SyncOp, 'id' | 'queuedAt'>): Promise<SyncOp> {
  const queue = await getQueue();
  const full: SyncOp = {
    ...op,
    id: `op_${Date.now()}_${Math.random().toString(36).slice(2)}`,
    queuedAt: new Date().toISOString(),
  };
  // Collapse duplicate update ops for the same record
  if (op.action === 'update') {
    const existing = queue.findIndex(q => q.action === 'update' && q.recordId === op.recordId && q.collection === op.collection);
    if (existing >= 0) {
      queue[existing].data = { ...queue[existing].data, ...op.data };
      await AsyncStorage.setItem(K.queue, JSON.stringify(queue));
      return queue[existing];
    }
  }
  await AsyncStorage.setItem(K.queue, JSON.stringify([...queue, full]));
  return full;
}

export async function getQueue(): Promise<SyncOp[]> {
  const raw = await AsyncStorage.getItem(K.queue);
  return raw ? JSON.parse(raw) : [];
}

export async function dequeueOp(opId: string) {
  const queue = await getQueue();
  await AsyncStorage.setItem(K.queue, JSON.stringify(queue.filter(op => op.id !== opId)));
}

export async function clearQueue() {
  await AsyncStorage.removeItem(K.queue);
}
