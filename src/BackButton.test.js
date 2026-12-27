import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const button = readFileSync(new URL('./BackButton.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('./mobileBackButton.css', import.meta.url), 'utf8');
const journal = (readFileSync(new URL('./TradingJournal.jsx', import.meta.url), 'utf8')+'\n'+readFileSync(new URL('./DesktopPages.jsx', import.meta.url), 'utf8'));

test('the button matches Option C', () => {
  assert.match(button, /aria-label="Back"/);
  assert.match(button, /<ArrowLeft size=\{22\} strokeWidth=\{2\}/);
  assert.match(css, /width:42px;height:42px;min-width:42px;min-height:42px;aspect-ratio:1/);
  assert.match(css, /border-radius:50%;background:var\(--phone-surface\)/);
  assert.match(css, /\.tj-back:active \{transform:scale\(\.92\);\}/);
  assert.doesNotMatch(css, /\.tj-back:focus-visible \{outline:2px solid/); // no focus rings (2026-12-23)
});

test('it only renders on phones', () => {
  assert.match(button, /if \(!phone\) return null;/);
  assert.match(button, /window\.matchMedia\(MOBILE_MEDIA\)/);
  const start = css.indexOf('@media (max-width:767px)');
  assert.ok(start >= 0 && start < css.indexOf('.tj-back'));
});

test('a page can handle its own step first', () => {
  assert.match(button, /if \(await onBack\?\.\(\) === true\) return;\s*nav\.back\(\);/);
});

test('top-level pages never get it', () => {
  assert.match(journal, /\{!isTopLevelPage\(page\) && <BackButton\/>\}/);
});
