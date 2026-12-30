import AsyncStorage from '@react-native-async-storage/async-storage';
import { pb } from './pb';
import * as cache from './offline-cache';
import { emit } from './events';

// PocketBase ClientResponseError has status=0 when the fetch itself failed.
// Cloudflare gateway/tunnel errors come back as 5xx with non-JSON bodies —
// treat those as network errors too so they queue offline instead of failing.
export function isNetworkError(e: any): boolean {
  const status = e?.status ?? e?.response?.status;
  if (status === 0 || (status === undefined && e?.name !== 'ClientResponseError')) return true;
  if (typeof status === 'number' && status >= 500) return true;
  return false;
}

// Local-only IDs so we can detect unsynced records throughout the app
export function tempId(): string {
  return `tmp_${Date.now()}_${Math.random().toString(36).slice(2)}`;
}
export function isTempId(id: string): boolean {
  return id.startsWith('tmp_');
}

// Deterministic cache scope so distinct queries (e.g. all plants vs single-garden
// plants vs filtered schedule plants) never clobber each other in AsyncStorage.
function listScope(uid: string, filter: string): string {
  return `${uid}::${filter}`;
}

// ── Reads ─────────────────────────────────────────────────────────────────

export async function offlineList(col: string, uid: string, filter: string): Promise<any[]> {
  const scope = listScope(uid, filter);
  try {
    const data = await pb.collection(col).getFullList({ filter });
    await cache.cacheList(col, scope, data);
    emit('sync:online');
    return data;
  } catch (e) {
    if (isNetworkError(e)) emit('sync:offline');
    return cache.getCachedList(col, scope);
  }
}

export async function offlineOne(col: string, id: string): Promise<any | null> {
  try {
    const data = await pb.collection(col).getOne(id);
    await cache.cacheOne(col, id, data);
    emit('sync:online');
    return data;
  } catch (e) {
    if (isNetworkError(e)) emit('sync:offline');
    return cache.getCachedOne(col, id);
  }
}

// ── Writes ────────────────────────────────────────────────────────────────

export async function offlineCreate(
  col: string,
  uid: string,
  data: any,
): Promise<{ record: any; queued: boolean }> {
  try {
    const record = await pb.collection(col).create(data);
    await cache.addToCachedList(col, listScope(uid, `user_id = "${uid}"`), record);
    emit('sync:online');
    return { record, queued: false };
  } catch (e) {
    if (isNetworkError(e)) {
      emit('sync:offline');
      const localId = tempId();
      const local = {
        ...data,
        id: localId,
        user_id: uid,
        created: new Date().toISOString(),
        updated: new Date().toISOString(),
        _offline: true,
      };
      await cache.addToCachedList(col, listScope(uid, `user_id = "${uid}"`), local);
      await cache.enqueueOp({ collection: col, action: 'create', recordId: localId, data, userId: uid });
      emit('sync:queued');
      return { record: local, queued: true };
    }
    throw e;
  }
}

export async function offlineUpdate(
  col: string,
  uid: string,
  id: string,
  data: any,
): Promise<{ record: any; queued: boolean }> {
  // Optimistically update all matching cached lists first so UI responds instantly
  await cache.patchCachedListItem(col, uid, id, data);
  await cache.cacheOne(col, id, { ...(await cache.getCachedOne(col, id) ?? {}), ...data });

  if (isTempId(id)) {
    // Still offline-only — merge into existing create op
    const queue = await cache.getQueue();
    const createOp = queue.find(op => op.action === 'create' && op.recordId === id);
    if (createOp) {
      createOp.data = { ...createOp.data, ...data };
      await AsyncStorage.setItem('gg:sync_queue', JSON.stringify(queue));
    }
    return { record: { id, ...data, _offline: true }, queued: true };
  }

  try {
    const record = await pb.collection(col).update(id, data);
    await cache.patchCachedListItem(col, uid, id, record);
    await cache.cacheOne(col, id, record);
    emit('sync:online');
    return { record, queued: false };
  } catch (e) {
    if (isNetworkError(e)) {
      emit('sync:offline');
      await cache.enqueueOp({ collection: col, action: 'update', recordId: id, data, userId: uid });
      emit('sync:queued');
      return { record: { id, ...data, _offline: true }, queued: true };
    }
    throw e;
  }
}

export async function offlineDelete(
  col: string,
  uid: string,
  id: string,
): Promise<{ queued: boolean }> {
  await cache.removeFromCachedList(col, uid, id);

  if (isTempId(id)) {
    // Never reached the server — just remove from queue too
    const queue = await cache.getQueue();
    const createOp = queue.find(op => op.action === 'create' && op.recordId === id);
    if (createOp) await cache.dequeueOp(createOp.id);
    emit('sync:queued');
    return { queued: false };
  }

  try {
    await pb.collection(col).delete(id);
    emit('sync:online');
    return { queued: false };
  } catch (e) {
    if (isNetworkError(e)) {
      emit('sync:offline');
      await cache.enqueueOp({ collection: col, action: 'delete', recordId: id, userId: uid });
      emit('sync:queued');
      return { queued: true };
    }
    throw e;
  }
}

