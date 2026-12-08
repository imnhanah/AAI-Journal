import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mergeNoticeState, localNoticeState, applyNoticeState, claimNoticeKey, markCleared, unmarkCleared, readCleared, saveNoticesSwitch, noticesSwitchedOn, noticeStateSig} from './appNotices.js';

const mem = () => { const m = new Map(); return {getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k)}; };
const note = (id, extra = {}) => ({id: `app:${id}`, source: 'app', kind: 'news', title: `Alert ${id}`, text: '', at: 1000, read: false, ...extra});

test('a notice cleared on one device is gone on the other', () => {
  const phone = {items: [note('a')], seen: ['app:a'], cleared: {}, on: true, onAt: 0};
  const laptop = {items: [], seen: ['app:a'], cleared: {'app:a': 2000}, on: true, onAt: 0};
  assert.deepEqual(mergeNoticeState(phone, laptop).items, []);
  assert.deepEqual(mergeNoticeState(laptop, phone).items, []);
});

test('read anywhere stays read, and both devices keep what the other has seen', () => {
  const a = {items: [note('a', {read: true})], seen: ['app:a'], cleared: {}};
  const b = {items: [note('a'), note('b', {at: 1500})], seen: ['app:a', 'app:b'], cleared: {}};
  const m = mergeNoticeState(a, b);
  assert.equal(m.items.find(i => i.id === 'app:a').read, true);
  assert.equal(m.items.length, 2);
  assert.deepEqual([...m.seen].sort(), ['app:a', 'app:b']);
});

test('a higher count raises a counted alert again even if the other device read the old one', () => {
  const a = {items: [note('over', {count: 3, read: true, replace: true})], seen: [], cleared: {}};
  const b = {items: [note('over', {count: 4, read: false, replace: true, at: 3000})], seen: [], cleared: {}};
  const m = mergeNoticeState(a, b);
  assert.equal(m.items[0].count, 4);
  assert.equal(m.items[0].read, false);
});

test('a counted alert raised after it was cleared comes back', () => {
  const a = {items: [note('over', {count: 5, at: 5000, replace: true})], seen: [], cleared: {}};
  const b = {items: [], seen: [], cleared: {'app:over': 4000}};
  assert.equal(mergeNoticeState(a, b).items.length, 1);
});

test('the newest on/off choice wins across devices', () => {
  assert.equal(mergeNoticeState({on: true, onAt: 10}, {on: false, onAt: 20}).on, false);
  assert.equal(mergeNoticeState({on: true, onAt: 30}, {on: false, onAt: 20}).on, true);
  assert.equal(mergeNoticeState({on: true, onAt: 0}, null).on, true);
});

test('local memory round-trips: seen, cleared, undo and switch', () => {
  const s = mem();
  assert.equal(claimNoticeKey('u', 'app:x', s), true);
  assert.equal(claimNoticeKey('u', 'app:x', s), false);
  markCleared('u', ['app:x'], 50, s);
  assert.deepEqual(readCleared('u', s), {'app:x': 50});
  unmarkCleared('u', ['app:x'], s);
  assert.deepEqual(readCleared('u', s), {});
  saveNoticesSwitch('u', false, s, 77);
  const state = localNoticeState('u', [note('x')], s);
  assert.equal(state.on, false); assert.equal(state.onAt, 77);
  const other = mem();
  applyNoticeState('u', state, other);
  assert.equal(noticesSwitchedOn('u', other), false);
  assert.equal(claimNoticeKey('u', 'app:x', other), false);
  assert.equal(noticeStateSig(localNoticeState('u', [note('x')], other)), noticeStateSig(state));
});

test('the bell syncs through the login record and waits for it before announcing', () => {
  const bell = readFileSync(new URL('./MemberBell.jsx', import.meta.url), 'utf8');
  const cloud = readFileSync(new URL('./noticesCloud.js', import.meta.url), 'utf8');
  assert.match(bell, /loadUserNotices/);
  assert.match(bell, /waiting\.current\.push/);
  assert.match(bell, /NOTICE_UNDO_MS \+ 1000/);
  assert.match(cloud, /tj_save_user_notices/);
  assert.match(cloud, /from\('user_notices'\)/);
});
