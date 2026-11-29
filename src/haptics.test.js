import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = name => readFileSync(new URL(`./${name}`, import.meta.url), 'utf8');

function withWindow(win, run) {
  const had = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const nav = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'window', { value: win, configurable: true, writable: true });
  Object.defineProperty(globalThis, 'navigator', { value: win.navigator || {}, configurable: true, writable: true });
  return import('./haptics.js').then(run).finally(() => {
    if (had) Object.defineProperty(globalThis, 'window', had); else delete globalThis.window;
    if (nav) Object.defineProperty(globalThis, 'navigator', nav);
  });
}

const store = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k) }; };

test('uses the native Haptics plugin when the Android shell provides it', () => {
  const calls = [];
  const win = { localStorage: store(), matchMedia: () => ({ matches: false }), Capacitor: { Plugins: { Haptics: { impact: arg => calls.push(arg) } } }, navigator: {} };
  return withWindow(win, ({ tap }) => { assert.equal(tap('medium'), true); assert.deepEqual(calls, [{ style: 'MEDIUM' }]); });
});

test('does nothing on desktop, with reduced motion, or when the person turns it off', () => {
  const desktop = { localStorage: store(), matchMedia: () => ({ matches: false }), navigator: {} };
  const calls = [];
  const reduced = { localStorage: store(), matchMedia: q => ({ matches: /reduce/.test(q) }), Capacitor: { Plugins: { Haptics: { impact: a => calls.push(a) } } }, navigator: {} };
  const off = { localStorage: store(), matchMedia: () => ({ matches: false }), Capacitor: { Plugins: { Haptics: { impact: a => calls.push(a) } } }, navigator: {} };
  off.localStorage.setItem('tj-haptics-off', '1');
  return withWindow(desktop, ({ tap }) => assert.equal(tap(), false))
    .then(() => withWindow(reduced, ({ tap }) => assert.equal(tap(), false)))
    .then(() => withWindow(off, ({ tap }) => assert.equal(tap(), false)))
    .then(() => assert.equal(calls.length, 0));
});

test('falls back to browser vibration on touch phones only', () => {
  let buzzed = 0;
  const touch = { localStorage: store(), matchMedia: q => ({ matches: /coarse/.test(q) }), navigator: { vibrate: () => { buzzed += 1; return true; } } };
  return withWindow(touch, ({ tap }) => { assert.equal(tap('light'), true); assert.equal(buzzed, 1); });
});

test('one app-wide listener is installed at startup', () => {
  assert.match(source('main.jsx'), /installHaptics\(\);/);
  assert.match(source('haptics.js'), /pointerdown/);
});
