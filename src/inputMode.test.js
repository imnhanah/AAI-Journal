import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installInputMode } from './inputMode.js';

const read = name => readFileSync(new URL(name, import.meta.url), 'utf8');

function fakeDocument() {
  const handlers = {};
  return {
    documentElement: { dataset: {} },
    addEventListener: (type, fn) => { handlers[type] = fn; },
    removeEventListener: type => { delete handlers[type]; },
    fire: (type, event = {}) => handlers[type]?.(event),
    handlers,
  };
}

test('the page starts in pointer mode and shows rings only after Tab or an arrow key', () => {
  const doc = fakeDocument();
  installInputMode(doc);
  assert.equal(doc.documentElement.dataset.tjInput, 'pointer');
  doc.fire('keydown', { key: 'a' });
  assert.equal(doc.documentElement.dataset.tjInput, 'pointer');
  doc.fire('keydown', { key: 'Tab' });
  assert.equal(doc.documentElement.dataset.tjInput, 'keyboard');
  doc.fire('pointerdown');
  assert.equal(doc.documentElement.dataset.tjInput, 'pointer');
  doc.fire('keydown', { key: 'ArrowDown' });
  assert.equal(doc.documentElement.dataset.tjInput, 'keyboard');
});

test('cleanup removes the listeners', () => {
  const doc = fakeDocument();
  installInputMode(doc)();
  assert.deepEqual(Object.keys(doc.handlers), []);
});

test('pointer mode hides the focus box, and the app installs it', () => {
  assert.match(read('./borderlessInterface.css'), /html\[data-tj-input="pointer"\] \.tj-root\.tj-root :is\([^)]*\):focus-visible \{\s*outline: 0 !important;/);
  assert.match(read('./main.jsx'), /installInputMode\(\);/);
});
