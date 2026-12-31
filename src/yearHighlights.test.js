import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {yearHighlights, formatHighlightDate} from './yearHighlights.js';

const t = (date, pnl, asset = 'EURUSD', session = 'NYC AM', time = '10:00') => ({date, time, pnl, asset, entrySession: session});

test('no closed trades gives no highlights', () => {
  assert.equal(yearHighlights([]), null);
  assert.equal(yearHighlights([{date: '2026-01-02', pnl: ''}]), null);
});

test('moments: best and toughest day, best run, first trade and days traded', () => {
  const h = yearHighlights([t('2026-03-02', 50), t('2026-03-02', 25), t('2026-03-03', -40), t('2026-03-04', 10), t('2026-03-05', 10), t('2026-03-06', 10)]);
  assert.deepEqual(h.bestDay, {date: '2026-03-02', pnl: 75});
  assert.deepEqual(h.worstDay, {date: '2026-03-03', pnl: -40});
  assert.equal(h.bestRun, 3);
  assert.equal(h.firstDate, '2026-03-02');
  assert.equal(h.daysTraded, 5);
});

test('a year with no losing day has no toughest day', () => {
  const h = yearHighlights([t('2026-03-02', 5), t('2026-03-03', 8)]);
  assert.equal(h.worstDay, null);
});

test('groups are each trader\'s own names, ranked by result, at most three', () => {
  const trades = [t('2026-01-05', 100, 'EURUSD'), t('2026-01-06', -10, 'XAUUSD'), t('2026-01-07', 5, 'GBPUSD'), t('2026-01-08', -2, 'USDJPY')];
  const h = yearHighlights(trades);
  assert.deepEqual(h.pairs.map((p) => p.name), ['EURUSD', 'GBPUSD', 'USDJPY']);
  assert.equal(h.sessions.length, 1);
});

test('trades without a session are left out of sessions', () => {
  const h = yearHighlights([{date: '2026-02-02', pnl: 10, asset: 'EURUSD'}]);
  assert.deepEqual(h.sessions, []);
  assert.equal(h.pairs[0].name, 'EURUSD');
});

test('insights describe the trader\'s own numbers and need enough trades', () => {
  const trades = [
    ...Array.from({length: 6}, (_, i) => t(`2026-04-0${i + 1}`, 100, 'EURUSD', 'NYC AM')),
    ...Array.from({length: 5}, (_, i) => t(`2026-05-1${i}`, i === 0 ? 20 : -10, 'GBPJPY', 'London')),
  ];
  const h = yearHighlights(trades, {money: (v) => `${v < 0 ? '−' : '+'}$${Math.abs(v)}`});
  const text = h.insights.map((line) => line.text);
  assert.ok(text.some((line) => line.startsWith('NYC AM was your strongest session: 6 of 6 won')));
  assert.ok(text.some((line) => line === 'London won 1 of 5. Worth a closer look in your reflection.'));
  assert.ok(h.insights.length <= 4);
  assert.equal(yearHighlights([t('2026-04-01', 10)]).insights.length, 0);
});

test('dates read like "Wed 18 Nov"', () => {
  assert.equal(formatHighlightDate('2026-11-18'), 'Wed 18 Nov');
});

test('the annual review shows Highlights on desktop and phone, and the next-year focus line', () => {
  const page = readFileSync(new URL('./ReviewPage.jsx', import.meta.url), 'utf8');
  const phone = readFileSync(new URL('./MobilePeriodReviews.jsx', import.meta.url), 'utf8');
  const css = readFileSync(new URL('./yearHighlights.css', import.meta.url), 'utf8');
  assert.match(page, /\["a4", "Highlights"\]/);
  assert.match(page, /<YearHighlights highlights=\{m\.highlights\}/);
  assert.match(page, /editorialLong\("nextYearFocus", "My focus for next year"/);
  assert.match(phone, /\['Highlights', <YearHighlightsPhone/);
  assert.match(phone, /\['nextYearFocus', 'My focus for next year'\]/);
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b|rgba?\(/i);
  assert.doesNotMatch(css, /font-size:\s*(?:[0-9]|1[01])(?:\.\d+)?px/);
});
