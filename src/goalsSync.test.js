import test from 'node:test';
import assert from 'node:assert/strict';
import {reconcile, fingerprint, hasContent, normalizeStore, pushBackup, readMeta, writeMeta} from './goalsSync.js';

const store = (...ids) => ({version: 1, goals: ids.map(id => ({id, L: 'Y', y: 2026})), pillars: [], plans: {}});
const empty = store();
const mem = () => { const m = new Map(); return {getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v))}; };

test('empty cloud + local goals: first upload expecting no revision', () => {
  assert.deepEqual(reconcile({local: store('a'), meta: null, cloud: {data: null}}), {action: 'push', expected: null});
});
test('empty cloud + empty local: nothing to do', () => {
  assert.equal(reconcile({local: empty, meta: null, cloud: {data: null}}).action, 'none');
});
test('new device (empty local, no meta) adopts the cloud copy', () => {
  const r = reconcile({local: empty, meta: null, cloud: {data: store('a'), revision: 3, updatedAt: 5}});
  assert.equal(r.action, 'adopt'); assert.equal(r.store.goals.length, 1); assert.equal(r.backup, undefined);
});
test('identical copies are just marked synced', () => {
  assert.equal(reconcile({local: store('a'), meta: null, cloud: {data: store('a'), revision: 2}}).action, 'synced');
});
test('untouched local adopts a newer cloud copy', () => {
  const meta = {revision: 1, baseFp: fingerprint(store('a')), editedAt: 1};
  const r = reconcile({local: store('a'), meta, cloud: {data: store('a', 'b'), revision: 2, updatedAt: 9}});
  assert.equal(r.action, 'adopt'); assert.equal(r.store.goals.length, 2);
});
test('local edit on top of the same revision pushes', () => {
  const meta = {revision: 2, baseFp: fingerprint(store('a')), editedAt: 1};
  assert.deepEqual(reconcile({local: store('a', 'c'), meta, cloud: {data: store('a'), revision: 2, updatedAt: 1}}), {action: 'push', expected: 2});
});
test('both changed: newer local edit wins and the cloud copy is backed up', () => {
  const meta = {revision: 1, baseFp: fingerprint(store('a')), editedAt: 100};
  const r = reconcile({local: store('a', 'l'), meta, cloud: {data: store('a', 'c'), revision: 2, updatedAt: 50}});
  assert.equal(r.action, 'push'); assert.equal(r.expected, 2); assert.equal(r.backup.goals[1].id, 'c');
});
test('both changed: newer cloud edit wins and the local copy is backed up', () => {
  const meta = {revision: 1, baseFp: fingerprint(store('a')), editedAt: 10};
  const r = reconcile({local: store('a', 'l'), meta, cloud: {data: store('a', 'c'), revision: 2, updatedAt: 50}});
  assert.equal(r.action, 'adopt'); assert.equal(r.store.goals[1].id, 'c'); assert.equal(r.backup.goals[1].id, 'l');
});
test('never-synced local goals vs a different cloud copy: cloud is newer, local is kept as backup', () => {
  const r = reconcile({local: store('l'), meta: null, cloud: {data: store('c'), revision: 4, updatedAt: 50}});
  assert.equal(r.action, 'adopt'); assert.equal(r.backup.goals[0].id, 'l');
});
test('normalizeStore drops bad goals and tolerates junk', () => {
  assert.equal(normalizeStore({goals: [{id: 1, L: 'Y'}, null, {id: 2}]}).goals.length, 1);
  assert.equal(hasContent(normalizeStore('nope')), false);
});
test('meta and backups round-trip, keeping three backups', () => {
  const st = mem();
  writeMeta('u', {revision: 3, baseFp: 'x', editedAt: 7}, st);
  assert.deepEqual(readMeta('u', st), {revision: 3, baseFp: 'x', editedAt: 7});
  for (let i = 0; i < 5; i++) pushBackup('u', store('a'), st, i);
  assert.equal(JSON.parse(st.getItem('aaicorefx:goals:backup:u')).length, 3);
});

test('hidden plan years are kept, cleaned and left out when there are none', () => {
  const base = store('a');
  assert.equal(fingerprint({...base, hiddenYears: []}), fingerprint(base));
  assert.equal('hiddenYears' in normalizeStore(base), false);
  assert.deepEqual(normalizeStore({...base, hiddenYears: [2026, 2025, 2026, 'x']}).hiddenYears, [2025, 2026]);
});
