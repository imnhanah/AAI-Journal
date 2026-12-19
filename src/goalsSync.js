// Pure rules for syncing the Goals store with the user's cloud copy. No network or React in here.
import {STORE_VERSION, emptyStore} from './goalsModel.js';

export const metaKey = userId => `aaicorefx:goals:meta:${userId}`;
export const backupKey = userId => `aaicorefx:goals:backup:${userId}`;

export function normalizeStore(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.goals)) return emptyStore();
  return {
    version: STORE_VERSION,
    goals: raw.goals.filter(g => g && g.id && g.L),
    pillars: Array.isArray(raw.pillars) ? raw.pillars : [],
    plans: raw.plans && typeof raw.plans === 'object' ? raw.plans : {},
    // Hidden plan years ride along only when there are some, so older saves keep the same fingerprint.
    ...(Array.isArray(raw.hiddenYears) && raw.hiddenYears.length ? {hiddenYears: [...new Set(raw.hiddenYears.filter(Number.isInteger))].sort()} : {}),
  };
}
export const hasContent = s => !!s && (s.goals?.length > 0 || s.pillars?.length > 0 || Object.keys(s.plans || {}).length > 0);
export const fingerprint = s => JSON.stringify(normalizeStore(s));

export function readMeta(userId, storage = globalThis.localStorage) {
  try {
    const m = JSON.parse(storage?.getItem(metaKey(userId)) || 'null');
    if (!m || typeof m !== 'object') return null;
    return {revision: Number.isFinite(m.revision) ? m.revision : null, baseFp: typeof m.baseFp === 'string' ? m.baseFp : null, editedAt: Number(m.editedAt) || 0};
  } catch { return null; }
}
export function writeMeta(userId, meta, storage = globalThis.localStorage) {
  try { storage?.setItem(metaKey(userId), JSON.stringify(meta)); return true; } catch { return false; }
}
// Keep the copy that lost a conflict, newest first, so nothing is thrown away silently.
export function pushBackup(userId, store, storage = globalThis.localStorage, now = Date.now()) {
  try {
    const list = JSON.parse(storage?.getItem(backupKey(userId)) || '[]');
    const next = [{at: now, store}, ...(Array.isArray(list) ? list : [])].slice(0, 3);
    storage?.setItem(backupKey(userId), JSON.stringify(next));
    return true;
  } catch { return false; }
}

/**
 * Decide what to do once the cloud copy is known.
 *  local: the store on this device   meta: {revision, baseFp, editedAt} from the last sync (or null)
 *  cloud: {data, revision, updatedAt(ms)}, data is null when the cloud has nothing yet
 * Returns {action:'none'|'synced'|'adopt'|'push', store?, expected?, backup?}
 *  adopt  -> replace the local store with `store`
 *  push   -> upload the local store, expecting `expected` as the cloud revision (null = first upload)
 *  synced -> both sides already match
 */
export function reconcile({local, meta, cloud}) {
  if (!cloud || cloud.data == null) return hasContent(local) ? {action: 'push', expected: null} : {action: 'none'};
  const cloudStore = normalizeStore(cloud.data);
  const localFp = fingerprint(local), cloudFp = fingerprint(cloudStore);
  if (localFp === cloudFp) return {action: 'synced', revision: cloud.revision};
  const dirty = meta ? meta.baseFp !== localFp : hasContent(local);
  if (!dirty) return {action: 'adopt', store: cloudStore, revision: cloud.revision};
  if (meta && meta.revision === cloud.revision) return {action: 'push', expected: cloud.revision};
  // Both sides changed since they last agreed: the newer edit wins and the other copy is kept as a backup.
  const localAt = meta?.editedAt || 0, cloudAt = Number(cloud.updatedAt) || 0;
  if (localAt > cloudAt) return {action: 'push', expected: cloud.revision, backup: cloudStore};
  return {action: 'adopt', store: cloudStore, revision: cloud.revision, backup: local};
}

export const STATUS_TEXT = {
  synced: 'Synced to your account',
  readonly: 'Read-only · saved goals available',
  'backup-error': 'Sync stopped · could not preserve the other copy',
  saving: 'Saving…',
  offline: 'Offline · saved on this device',
  local: 'Saved on this device',
  paused: 'Cloud saving paused',
};
