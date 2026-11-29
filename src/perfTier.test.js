import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pickTier, applyPerfTier, setPerfMode, readPerfMode } from './perfTier.js';

const read = name => readFileSync(new URL(`./${name}`, import.meta.url), 'utf8');
const fakeWindow = ({ memory, cores, saveData, coarse = true, stored } = {}) => {
  const store = new Map(stored ? [['tj-perf', stored]] : []);
  const attrs = {};
  return {
    document: { documentElement: { setAttribute: (k, v) => { attrs[k] = v; } } },
    navigator: { deviceMemory: memory, hardwareConcurrency: cores, connection: { saveData } },
    matchMedia: () => ({ matches: coarse }),
    localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: k => store.delete(k) },
    attrs,
  };
};

test('desktop and non-touch screens always get the full look', () => {
  assert.equal(pickTier({ memory: 1, cores: 2, coarse: false }), 'high');
});

test('phones are sorted by memory, cores and data saver', () => {
  assert.equal(pickTier({ memory: 8, cores: 8, coarse: true }), 'high');
  assert.equal(pickTier({ memory: 4, cores: 8, coarse: true }), 'mid');
  assert.equal(pickTier({ cores: 6, coarse: true }), 'mid');
  assert.equal(pickTier({ memory: 2, cores: 8, coarse: true }), 'low');
  assert.equal(pickTier({ cores: 4, coarse: true }), 'low');
  assert.equal(pickTier({ memory: 8, cores: 8, saveData: true, coarse: true }), 'low');
  assert.equal(pickTier({ coarse: true }), 'high');
});

test('a saved choice overrides detection', () => {
  assert.equal(pickTier({ memory: 2, cores: 2, coarse: true, override: 'full' }), 'high');
  assert.equal(pickTier({ memory: 8, cores: 8, coarse: true, override: 'lite' }), 'low');
});

test('the tier is written to the page and the choice can be saved and cleared', () => {
  const win = fakeWindow({ memory: 2, cores: 4 });
  assert.equal(applyPerfTier(win), 'low');
  assert.equal(win.attrs['data-perf'], 'low');
  assert.equal(setPerfMode('full', win), 'high');
  assert.equal(readPerfMode(win), 'full');
  assert.equal(setPerfMode('auto', win), 'low');
  assert.equal(readPerfMode(win), 'auto');
});

test('tier styles use theme tokens only and the app loads them last', () => {
  const css = read('perfTiers.css');
  assert.doesNotMatch(css, /#[0-9a-fA-F]{3,8}\b|rgba?\(/);
  assert.match(css, /data-perf="low"/);
  const main = read('main.jsx');
  assert.match(main, /applyPerfTier\(\);/);
  assert.ok(main.indexOf("./perfTiers.css") > main.indexOf("./mobileApp.css"));
});
