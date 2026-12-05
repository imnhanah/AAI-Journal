import {useEffect, useRef, useState} from 'react';
import {fingerprint, normalizeStore, pushBackup, readMeta, reconcile, writeMeta} from './goalsSync.js';
import {loadUserGoals, saveUserGoals} from './goalsCloud.js';

const SAVE_DELAY = 1500, RETRY_DELAY = 20000;

// Keeps the Goals store in step with the user's cloud copy. Local storage stays the first, instant copy.
export function useGoalsCloud({userId, store, setStore, readOnly = false}) {
  const [status, setStatus] = useState('local');
  const r = useRef({meta: null, loaded: false, unavailable: false, busy: false, again: false, timer: null, retry: null, seenFp: null, userId: null, epoch: 0});
  const storeRef = useRef(store); storeRef.current = store;
  const readOnlyRef = useRef(readOnly); readOnlyRef.current = readOnly;
  const live = useRef(true);
  useEffect(() => { live.current = true; return () => { live.current = false; r.current.epoch++; clearTimeout(r.current.timer); clearTimeout(r.current.retry); }; }, []);

  const setMeta = (patch) => { const next = {revision: null, baseFp: null, editedAt: 0, ...(r.current.meta || {}), ...patch}; r.current.meta = next; writeMeta(userId, next); };
  const say = s => { if (live.current) setStatus(readOnlyRef.current && s !== 'backup-error' ? 'readonly' : s); };

  const apply = (res, depth = 0) => {
    if (res.backup && !pushBackup(userId, res.backup)) { say('backup-error'); return; }
    if (res.action === 'adopt') {
      const s = normalizeStore(res.store);
      r.current.seenFp = fingerprint(s);
      setMeta({revision: res.revision ?? null, baseFp: r.current.seenFp});
      setStore(s); say('synced');
    } else if (res.action === 'synced') {
      setMeta({revision: res.revision ?? null, baseFp: fingerprint(storeRef.current)}); say('synced');
    } else if (res.action === 'push') {
      push(res.expected, depth);
    } else say('synced');
  };

  const push = async (expected, depth = 0) => {
    if (readOnlyRef.current || r.current.unavailable) { if (readOnlyRef.current) say('readonly'); return; }
    if (r.current.busy) { r.current.again = true; return; }
    r.current.busy = true; say('saving');
    const epoch = r.current.epoch;
    const sent = storeRef.current, sentFp = fingerprint(sent);
    const res = await saveUserGoals(userId, sent, expected === undefined ? (r.current.meta?.revision ?? null) : expected);
    if (!live.current || r.current.epoch !== epoch) return;
    r.current.busy = false;
    if (readOnlyRef.current) { say('readonly'); return; }
    if (res.paused) { say('paused'); return; }
    if (res.unavailable) { r.current.unavailable = true; say('local'); return; }
    if (res.error) { say('offline'); clearTimeout(r.current.retry); r.current.retry = setTimeout(() => push(), RETRY_DELAY); return; }
    if (res.conflict && depth < 2) {
      apply(reconcile({local: storeRef.current, meta: {...(r.current.meta || {}), revision: null}, cloud: {data: res.data, revision: res.revision, updatedAt: res.updatedAt}}), depth + 1);
      return;
    }
    if (!res.saved) { say('offline'); return; }
    setMeta({revision: res.revision, baseFp: sentFp});
    if (r.current.again || fingerprint(storeRef.current) !== sentFp) { r.current.again = false; schedule(); } else say('synced');
  };

  const schedule = () => { clearTimeout(r.current.timer); say('saving'); r.current.timer = setTimeout(() => push(), SAVE_DELAY); };

  // First read: compare the cloud copy with this device
  const load = async () => {
    if (!userId) return;
    const epoch = r.current.epoch;
    const res = await loadUserGoals(userId);
    if (!live.current || r.current.epoch !== epoch) return;
    if (res.unavailable) { r.current.unavailable = true; say('local'); return; }
    if (res.error) { say('offline'); clearTimeout(r.current.retry); r.current.retry = setTimeout(load, RETRY_DELAY); return; }
    r.current.loaded = true;
    apply(reconcile({local: storeRef.current, meta: r.current.meta, cloud: res}));
  };
  useEffect(() => {
    r.current.epoch++; r.current.busy = false; r.current.again = false;
    r.current.meta = readMeta(userId); r.current.loaded = false; r.current.unavailable = false; r.current.seenFp = fingerprint(storeRef.current);
    load();
    const online = () => { if (!r.current.loaded) load(); else push(); };
    window.addEventListener('online', online);
    return () => { r.current.epoch++; window.removeEventListener('online', online); clearTimeout(r.current.timer); clearTimeout(r.current.retry); };
  }, [userId]);

  useEffect(() => {
    if (readOnly) { clearTimeout(r.current.timer); clearTimeout(r.current.retry); say('readonly'); }
    else if (r.current.loaded && !r.current.unavailable && fingerprint(storeRef.current) !== r.current.meta?.baseFp) schedule();
  }, [readOnly]);

  // Any edit on this device is stamped and queued for the cloud
  useEffect(() => {
    const fp = fingerprint(store);
    if (fp === r.current.seenFp) return;
    r.current.seenFp = fp;
    if (fp === r.current.meta?.baseFp) return;
    setMeta({editedAt: Date.now()});
    if (r.current.loaded && !readOnly && !r.current.unavailable) schedule();
  }, [store]);

  return status;
}
