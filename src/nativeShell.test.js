import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { handleBack, isNativeApp } from './nativeShell.js';

const root = name => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');

test('hardware back follows the app stack and only exits from the Dashboard', () => {
  const calls = [];
  const make = (depth, path) => ({ nav: { canGoBack: () => depth > 0, back: () => calls.push('back') }, path, exit: () => calls.push('exit') });
  assert.equal(handleBack(make(2, '/dashboard')), 'back');
  assert.equal(handleBack(make(0, '/analytics')), 'back');
  assert.equal(handleBack(make(0, '/dashboard')), 'exit');
  assert.deepEqual(calls, ['back', 'back', 'exit']);
});

test('the website is never treated as the native app', () => {
  assert.equal(isNativeApp(), false);
});

test('the app shell loads the live site and has an offline fallback', () => {
  const config = root('capacitor.config.ts');
  assert.match(config, /AAI_APP_URL/);
  assert.match(config, /errorPath: 'offline\.html'/);
  assert.match(config, /allowMixedContent: false/);
  const offline = root('public/offline.html');
  assert.match(offline, /You're offline/);
  assert.match(offline, /id="retry"/);
  assert.match(root('src/main.jsx'), /startNativeShell\(\)/);
});

test('taps do not flash the Android blue highlight', () => {
  assert.match(root('index.html'), /-webkit-tap-highlight-color: transparent/);
  assert.match(root('public/offline.html'), /-webkit-tap-highlight-color:transparent/);
});
