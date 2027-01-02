import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dataYears, stepYear } from './latestYear.js';
const read = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');

test('the year switch stops on years that have data and on the current year, never past it', () => {
  const years = dataYears([{ date: '2023-05-01' }, { date: '2026-02-10' }, { date: '2026-11-03' }, { date: '2028-01-01' }], 2027);
  assert.deepEqual(years, [2023, 2026, 2027]);
  assert.equal(stepYear(years, 2026, -1), 2023, 'skips the empty 2024 and 2025');
  assert.equal(stepYear(years, 2026, 1), 2027, 'the current year is always reachable, even when empty');
  assert.equal(stepYear(years, 2027, 1), null, 'nothing past the current year');
  assert.equal(stepYear(years, 2023, -1), null);
  assert.equal(stepYear(years, 'All', -1), 2027, 'from all years, back goes to the current year');
  assert.equal(stepYear(years, null, 1), null);
  assert.equal(stepYear(years, 2025, 1), 2026, 'a saved empty year still steps to its neighbours');
  assert.equal(stepYear(years, 2025, -1), 2023);
  assert.deepEqual(dataYears([], 2027), [2027], 'no data yet: just the current year');
});

test('Review, Trade Logs, Analytics and Markups use the same year switch', () => {
  const pages = read('./DesktopPages.jsx');
  assert.match(pages, /<YearSwitch className="tj-review-year-switch" years=\{reviewYears\} value=\{reviewYear\}/);
  assert.match(pages, /<YearSwitch asString years=\{tradeLogYears\} value=\{yearFilter\}/);
  assert.match(pages, /<YearSwitch years=\{analyticsDataYears\} value=\{analyticsYear\} allLabel="All time"/);
  assert.doesNotMatch(pages, /setReviewYear\(\(year\) => year [-+] 1\)/);
  assert.match(read('./MarkupsRedesign.jsx'), /<YearSwitch asString years=\{markupYears\} value=\{yearFilter\}/);
  const css = read('./yearSwitch.css');
  assert.match(css, /border-radius:50%/);
  assert.doesNotMatch(css, /outline:\s*[1-9]|border:1px/);
});
