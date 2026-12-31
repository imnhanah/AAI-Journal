import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';

const read = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
const css = readdirSync(new URL('.', import.meta.url)).filter((f) => f.endsWith('.css')).map((f) => [f, read(`./${f}`)]);
css.push(['TradingJournal.jsx', read('./TradingJournal.jsx')]);

test('no page-wide :has() check feeds a universal selector (it re-scanned the whole journal on every change)', () => {
  for (const [file, text] of css) assert.doesNotMatch(text, /:has\([^)]*\)\s+\*/, file);
});

test('finance transfers and editor task items use plain classes instead of :has()', () => {
  const journal = read('./TradingJournal.jsx');
  assert.doesNotMatch(journal, /tj-finance-movement:has\(/);
  assert.match(journal, /\.tj-finance-movement\.tj-finance-movement-transfer > i \{ background:/);
  assert.doesNotMatch(read('./richDocumentEditor.css'), /li:has\(>label>input/);
  assert.match(journal, /\.tj-root,\n\.tj-root \* \{\n\s*-ms-overflow-style: none !important;/);
});

test('the Analytics section tabs read positions at most once a frame', () => {
  assert.match(read('./DesktopPages.jsx'), /const onScroll = \(\) => \{ if \(!frame\) frame = requestAnimationFrame\(\(\) => \{ frame = 0; update\(\); \}\); \};/);
});
