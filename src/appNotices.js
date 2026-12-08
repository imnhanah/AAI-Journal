// One inbox for the whole app. Any part of the app calls postNotice(); the bell listens, keeps a short record,
// shows a 6 second toast (banner on phones) and lets the member read, act on, clear and undo.
// Admin messages come from the server and are merged in by the bell; they ignore the member's switch.

export const NOTICE_EVENT = 'aai:notice';
export const NOTICE_TOAST_MS = 6000;
export const NOTICE_UNDO_MS = 6000;
export const NOTICE_LIMIT = 40;
export const NOTICE_KINDS = ['guard', 'claim', 'fail', 'savings', 'missed', 'goal', 'news', 'week', 'inc', 'rev', 'over'];
export const NOTICE_IMPACTS = ['high', 'medium', 'low'];

const storeKey = userId => `aai-notices:v1:${userId}`;
const switchKey = userId => `aai-notices-on:v1:${userId}`;

const clean = value => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, 220);

// postNotice({ key, kind, title, text, urgent, to, label, impact, replace, count })
//   key     one stable string per event, so the same event never lands twice
//   urgent  shows under "Needs you now" until it is read
//   to      where the action goes: 'finance' | 'challenge' | 'analytics' | 'news' | 'review' | 'trade:<id>' | 'review:<id>'
//   impact  news and missed news only: 'high' | 'medium' | 'low', which picks the colour
//   replace one row per key that carries a count: a higher count turns it unread again, a lower one updates it quietly
export function postNotice(notice) {
  if (typeof window === 'undefined' || !notice?.key) return;
  window.dispatchEvent(new CustomEvent(NOTICE_EVENT, { detail: notice }));
}

export function normalizeNotice(raw, now = Date.now()) {
  if (!raw || !raw.key || !NOTICE_KINDS.includes(raw.kind)) return null;
  const title = clean(raw.title);
  if (!title) return null;
  const notice = { id: `app:${clean(raw.key)}`, source: 'app', kind: raw.kind, title, text: clean(raw.text), urgent: !!raw.urgent, to: raw.to || '', label: clean(raw.label), quiet: !!raw.quiet, at: Number.isFinite(raw.at) ? raw.at : now, read: false };
  if (NOTICE_IMPACTS.includes(raw.impact)) notice.impact = raw.impact;
  if (raw.replace) { notice.replace = true; notice.count = Number.isFinite(raw.count) ? Math.max(0, Math.floor(raw.count)) : 0; }
  return notice;
}

export function readNotices(userId, storage = globalThis.localStorage) {
  if (!userId) return [];
  try {
    const saved = JSON.parse(storage?.getItem(storeKey(userId)) || '[]');
    return Array.isArray(saved) ? saved.filter(item => item && item.id && item.title && item.source === 'app').slice(0, NOTICE_LIMIT) : [];
  } catch { return []; }
}

export function writeNotices(userId, items, storage = globalThis.localStorage) {
  if (!userId) return;
  try { storage?.setItem(storeKey(userId), JSON.stringify(items.slice(0, NOTICE_LIMIT))); } catch { /* A blocked device keeps the in-session list. */ }
}

export function noticesSwitchedOn(userId, storage = globalThis.localStorage) {
  try { return storage?.getItem(switchKey(userId)) !== 'off'; } catch { return true; }
}

export function saveNoticesSwitch(userId, on, storage = globalThis.localStorage, at = Date.now()) {
  try { storage?.setItem(switchKey(userId), on ? 'on' : 'off'); storage?.setItem(switchAtKey(userId), String(at)); } catch { /* Keep the in-session choice. */ }
}

const seenKey = userId => `aai-notices-seen:v1:${userId}`;
const clearedKey = userId => `aai-notices-cleared:v1:${userId}`;
const switchAtKey = userId => `aai-notices-on-at:v1:${userId}`;
export const SEEN_LIMIT = 400;
export const CLEARED_LIMIT = 200;
const readJson = (storage, key, fallback) => { try { const v = JSON.parse(storage?.getItem(key) || 'null'); return v ?? fallback; } catch { return fallback; } };

export function readSeen(userId, storage = globalThis.localStorage) { const v = readJson(storage, seenKey(userId), []); return Array.isArray(v) ? v.filter(x => typeof x === 'string') : []; }
export function writeSeen(userId, list, storage = globalThis.localStorage) { try { storage?.setItem(seenKey(userId), JSON.stringify(list.slice(-SEEN_LIMIT))); } catch { /* in-session only */ } }

// Each event is announced once per member, even after it was cleared. Returns true the first time a key is seen.
export function claimNoticeKey(userId, id, storage = globalThis.localStorage) {
  const seen = readSeen(userId, storage);
  if (seen.includes(id)) return false;
  writeSeen(userId, [...seen, id], storage);
  return true;
}

// Cleared app notices: id -> when it was cleared. Kept so another device never brings a cleared alert back.
export function readCleared(userId, storage = globalThis.localStorage) {
  const v = readJson(storage, clearedKey(userId), {});
  return v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).filter(([, t]) => Number.isFinite(t))) : {};
}
export function writeCleared(userId, map, storage = globalThis.localStorage) {
  const kept = Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, CLEARED_LIMIT);
  try { storage?.setItem(clearedKey(userId), JSON.stringify(Object.fromEntries(kept))); } catch { /* in-session only */ }
}
export function markCleared(userId, ids, at = Date.now(), storage = globalThis.localStorage) { const map = readCleared(userId, storage); ids.forEach(id => { map[id] = at; }); writeCleared(userId, map, storage); }
export function unmarkCleared(userId, ids, storage = globalThis.localStorage) { const map = readCleared(userId, storage); ids.forEach(id => { delete map[id]; }); writeCleared(userId, map, storage); }

// The whole app-notice memory of one device, in the shape that is saved to the cloud for the login.
export function localNoticeState(userId, items, storage = globalThis.localStorage) {
  const at = Number(storage?.getItem?.(switchAtKey(userId))) || 0;
  return { version: 1, items: items.filter(item => item.source === 'app').slice(0, NOTICE_LIMIT), seen: readSeen(userId, storage), cleared: readCleared(userId, storage), on: noticesSwitchedOn(userId, storage), onAt: at };
}

// Two devices' memories combine, never overwrite: seen and cleared add up, the newest switch choice wins,
// an alert stays read once read anywhere (unless a higher count raised it again), and a cleared alert is gone everywhere.
export function mergeNoticeState(a, b) {
  const A = a || {}, B = b || {};
  const seen = [...new Set([...(Array.isArray(A.seen) ? A.seen : []), ...(Array.isArray(B.seen) ? B.seen : [])])].slice(-SEEN_LIMIT);
  const cleared = {};
  [A.cleared, B.cleared].forEach(map => { if (map && typeof map === 'object') Object.entries(map).forEach(([id, t]) => { if (Number.isFinite(t) && !(cleared[id] >= t)) cleared[id] = t; }); });
  const byId = new Map();
  [...(Array.isArray(A.items) ? A.items : []), ...(Array.isArray(B.items) ? B.items : [])].forEach(item => {
    if (!item || !item.id || !item.title || item.source !== 'app') return;
    const prev = byId.get(item.id);
    if (!prev) { byId.set(item.id, item); return; }
    const pc = prev.count || 0, ic = item.count || 0;
    if (ic !== pc) { byId.set(item.id, ic > pc ? item : prev); return; }
    const newer = (item.at || 0) >= (prev.at || 0) ? item : prev;
    byId.set(item.id, { ...newer, read: !!(prev.read || item.read) });
  });
  const items = [...byId.values()].filter(item => !(cleared[item.id] >= (item.at || 0))).sort((x, y) => y.at - x.at).slice(0, NOTICE_LIMIT);
  const keptCleared = Object.fromEntries(Object.entries(cleared).sort((x, y) => y[1] - x[1]).slice(0, CLEARED_LIMIT));
  const aAt = Number(A.onAt) || 0, bAt = Number(B.onAt) || 0;
  const on = bAt > aAt ? B.on !== false : A.on !== false;
  return { version: 1, items, seen, cleared: keptCleared, on, onAt: Math.max(aAt, bAt) };
}

// Writes a merged memory back to this device.
export function applyNoticeState(userId, state, storage = globalThis.localStorage) {
  writeSeen(userId, state.seen || [], storage);
  writeCleared(userId, state.cleared || {}, storage);
  writeNotices(userId, state.items || [], storage);
  try { storage?.setItem(switchKey(userId), state.on === false ? 'off' : 'on'); storage?.setItem(switchAtKey(userId), String(state.onAt || 0)); } catch { /* in-session only */ }
}

// Same content, ignoring order: used to skip saves that would change nothing.
export const noticeStateSig = state => JSON.stringify([
  (state.items || []).map(i => [i.id, i.count || 0, !!i.read, i.at]).sort(),
  [...(state.seen || [])].sort(), Object.entries(state.cleared || {}).sort(), state.on !== false, state.onAt || 0,
]);

// Adds a notice unless that event is already in the list. Newest first, capped.
export function addNotice(items, notice) {
  if (!notice || items.some(item => item.id === notice.id)) return { items, added: false };
  return { items: [notice, ...items].sort((a, b) => b.at - a.at).slice(0, NOTICE_LIMIT), added: true };
}

// A counted notice (replace) keeps one row. Returns null when it is not in the list yet.
// A higher count refreshes the row, turns it unread and moves it to the top; a lower count only updates the numbers.
export function mergeCountNotice(items, notice) {
  const current = items.find(item => item.id === notice.id);
  if (!current) return null;
  const count = notice.count || 0;
  if (count > (current.count || 0)) return { items: [{ ...current, title: notice.title, text: notice.text, count, at: notice.at, read: false }, ...items.filter(item => item !== current)].sort((a, b) => b.at - a.at), raised: true };
  if (count !== (current.count || 0) || notice.title !== current.title) return { items: items.map(item => item === current ? { ...item, title: notice.title, text: notice.text, count } : item), raised: false };
  return { items, raised: false };
}

export const markRead = (items, id) => items.map(item => item.id === id && !item.read ? { ...item, read: true } : item);
export const markAllRead = items => items.map(item => item.read ? item : { ...item, read: true });
export const removeIds = (items, ids) => items.filter(item => !ids.includes(item.id));
export const restoreItems = (items, back) => back.reduce((list, item) => list.some(entry => entry.id === item.id) ? list : [...list, item], items).sort((a, b) => b.at - a.at).slice(0, NOTICE_LIMIT);

// "Needs you now" = urgent and still unread. Everything else is "Earlier". Admin messages are never urgent.
export function groupNotices(items) {
  const sorted = [...items].sort((a, b) => b.at - a.at);
  const now = sorted.filter(item => item.urgent && !item.read);
  return { now, earlier: sorted.filter(item => !now.includes(item)) };
}

export function noticeTime(at, now = Date.now()) {
  const ms = now - at;
  if (!Number.isFinite(ms) || ms < 60000) return 'Just now';
  if (ms < 3600000) return `${Math.floor(ms / 60000)} min`;
  if (ms < 86400000) return `${Math.floor(ms / 3600000)} h`;
  if (ms < 172800000) return 'Yesterday';
  return `${Math.floor(ms / 86400000)} d`;
}

export const adminToNotice = note => ({ id: `admin:${note.id}`, source: 'admin', adminId: note.id, kind: 'admin', title: note.title, text: note.body, urgent: false, to: '', label: '', at: Date.parse(note.createdAt) || 0, read: !!note.read });
