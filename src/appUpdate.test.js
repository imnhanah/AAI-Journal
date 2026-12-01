import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRelease, updateAvailable, bannerVisible, megabytes, LATER_FOR_MS } from './appUpdate.js';
import { createUpdateStore } from './appUpdateStore.js';

const SHA = 'a'.repeat(64);
const raw = { versionCode: 2, versionName: '1.1', apkUrl: 'https://example.com/app.apk', sha256: SHA.toUpperCase(), notes: 'Fixes', sizeBytes: 18000000 };
const memory = () => { const map = new Map(); return { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, v) }; };
const host = (over = {}) => ({
  native: () => true, supported: () => true, installed: async () => ({ name: '1.0', build: 1 }),
  fetchLatest: async () => raw, download: async (_r, progress) => progress({ received: 5, total: 10 }),
  install: async () => {}, openInstallSettings: async () => {}, ...over,
});

test('release file: only a complete https release with a checksum counts', () => {
  const release = parseRelease(raw);
  assert.equal(release.versionCode, 2);
  assert.equal(release.sha256, SHA);
  assert.equal(parseRelease({ ...raw, apkUrl: 'http://example.com/app.apk' }), null);
  assert.equal(parseRelease({ ...raw, sha256: 'abc' }), null);
  assert.equal(parseRelease({ versionCode: 1, apkUrl: '', sha256: '' }), null);
  assert.equal(parseRelease(null), null);
});

test('an update is offered only when the release build is newer', () => {
  const release = parseRelease(raw);
  assert.equal(updateAvailable(1, release), true);
  assert.equal(updateAvailable(2, release), false);
  assert.equal(updateAvailable(3, release), false);
  assert.equal(updateAvailable(1, null), false);
});

test('Later hides the banner for a day, but downloads always show', () => {
  const release = parseRelease(raw);
  const now = 1_000_000;
  assert.equal(bannerVisible({ phase: 'available', release }, {}, now), true);
  assert.equal(bannerVisible({ phase: 'available', release }, { 2: now - 1000 }, now), false);
  assert.equal(bannerVisible({ phase: 'available', release }, { 2: now - LATER_FOR_MS - 1 }, now), true);
  assert.equal(bannerVisible({ phase: 'downloading', release }, { 2: now }, now), true);
  assert.equal(bannerVisible({ phase: 'uptodate', release: null }, {}, now), false);
});

test('store: check, download, install flow', async () => {
  const store = createUpdateStore({ host: host(), storage: memory() });
  await store.check();
  assert.equal(store.getState().phase, 'available');
  await store.download();
  assert.equal(store.getState().phase, 'ready');
  await store.install();
  assert.equal(store.getState().error, '');
});

test('store: up to date, errors and old builds', async () => {
  const same = createUpdateStore({ host: host({ installed: async () => ({ name: '1.1', build: 2 }) }), storage: memory() });
  await same.check();
  assert.equal(same.getState().phase, 'uptodate');
  const offline = createUpdateStore({ host: host({ fetchLatest: async () => { throw new Error('offline'); } }), storage: memory() });
  await offline.check();
  assert.equal(offline.getState().phase, 'error');
  const quiet = createUpdateStore({ host: host({ fetchLatest: async () => { throw new Error('offline'); } }), storage: memory() });
  await quiet.check({ silent: true });
  assert.notEqual(quiet.getState().phase, 'error');
  const old = createUpdateStore({ host: host({ supported: () => false }), storage: memory() });
  await old.check();
  assert.equal(old.getState().phase, 'unsupported');
  const web = createUpdateStore({ host: host({ native: () => false }), storage: memory() });
  await web.check();
  assert.equal(web.getState().phase, 'idle');
});

test('store: a failed download keeps the update available; install asks for permission', async () => {
  const failing = createUpdateStore({ host: host({ download: async () => { throw new Error('checksum'); } }), storage: memory() });
  await failing.check(); await failing.download();
  assert.equal(failing.getState().phase, 'available');
  assert.match(failing.getState().error, /checksum/);
  let opened = 0;
  const needs = createUpdateStore({ host: host({ install: async () => { const e = new Error('x'); e.code = 'NEEDS_PERMISSION'; throw e; }, openInstallSettings: async () => { opened += 1; } }), storage: memory() });
  await needs.check(); await needs.download(); await needs.install();
  assert.equal(opened, 1);
  assert.match(needs.getState().error, /Allow installs/);
  assert.equal(megabytes(18000000), '17 MB');
});

test('dismissing remembers the version', async () => {
  const storage = memory();
  const store = createUpdateStore({ host: host(), storage, now: () => 5000 });
  await store.check();
  assert.equal(store.visible(), true);
  store.dismiss();
  assert.equal(store.visible(), false);
});
