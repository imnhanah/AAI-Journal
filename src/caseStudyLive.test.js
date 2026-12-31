import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { normaliseBacktest } from './caseStudyBacktest.js';
import { columnValues, guessTag, liveBacktestTrades, liveGroups, liveVerdict, LIVE_TARGET } from './caseStudyLive.js';
import { backtestStats } from './caseStudyBacktest.js';

const bt = normaliseBacktest({
  columns: [{ id: 'phase', label: 'Phase', group: true }, { id: 'trend', label: 'Trend', group: true }, { id: 'note', label: 'Note', group: false }],
  trades: [
    { id: 'b1', r: 3.1, fields: { phase: 'A', trend: 'Pro' } },
    { id: 'b2', r: -1, fields: { phase: 'A', trend: 'Counter' } },
    { id: 'b3', r: 3.1, fields: { phase: 'B', trend: 'Pro' } },
  ],
  liveTags: { t1: { phase: 'B', note: 'x', missing: 'y' }, t9: {} },
});

test('live tags survive normalising and keep only the backtest\'s own columns', () => {
  assert.deepEqual(bt.liveTags, { t1: { phase: 'B', note: 'x' } });
  assert.equal(normaliseBacktest({ trades: [] }).liveTags, undefined);
});

test('column values come from the backtest, most used first', () => {
  assert.deepEqual(columnValues(bt, 'phase'), ['A', 'B']);
});

test('a tag is guessed only from a clear whole-word match, never a single letter', () => {
  assert.equal(guessTag({ entryType: 'Pro Trend' }, ['Pro', 'Counter']), 'Pro');
  assert.equal(guessTag({ entryType: 'Pro Trend' }, ['A', 'B']), '');
  assert.equal(guessTag({ entryType: 'Prolonged' }, ['Pro']), '');
});

test('linked trades become live trades in R, with saved tags first and running trades kept but not counted', () => {
  const trades = [
    { id: 't1', date: '2026-12-02', time: '14:30', asset: 'EUR/USD', direction: 'SELL', rr: 3.31, entryType: 'Pro Trend' },
    { id: 't2', date: '2026-12-15', time: '17:09', asset: 'EUR/USD', direction: 'SELL', rr: -1, entryType: 'Counter Trend' },
    { id: 't3', date: '2026-12-17', time: '13:40', asset: 'EUR/USD', direction: 'BUY', rr: 0, context: '[aaicorefx-running-trade]' },
  ];
  const live = liveBacktestTrades(trades, bt);
  assert.deepEqual(live.map((trade) => trade.id), ['t1', 't2', 't3']);
  assert.equal(live[0].fields.phase, 'B');
  assert.equal(live[0].fields.trend, 'Pro');
  assert.equal(live[0].guessed.trend, true);
  assert.equal(live[1].fields.trend, 'Counter');
  assert.equal(live[2].r, undefined);
  const groups = liveGroups(bt, live, 'phase');
  assert.deepEqual(groups.rows.map((row) => [row.value, row.live.count]), [['A', 0], ['B', 1]]);
  assert.equal(groups.unset, 1);
});

test('the verdict describes the numbers and says when it is too early', () => {
  const btStats = backtestStats(bt.trades);
  const liveStats = backtestStats([{ r: 3.31 }, { r: -1 }, { r: -1 }]);
  const text = liveVerdict(btStats, liveStats);
  assert.match(text, /^Live is positive \(\+0\.44R a trade\) and wins less often than the backtest \(33% vs 67%\)\./);
  assert.match(text, new RegExp(`around ${LIVE_TARGET}`));
  assert.match(liveVerdict(btStats, backtestStats([])), /No closed live trades yet/);
});

test('the study passes its linked trades to the backtest on desktop and phone', () => {
  const library = readFileSync(new URL('./CaseStudyLibrary.jsx', import.meta.url), 'utf8');
  const phone = readFileSync(new URL('./MobileCaseStudies.jsx', import.meta.url), 'utf8');
  const report = readFileSync(new URL('./CaseStudyBacktest.jsx', import.meta.url), 'utf8');
  const css = readFileSync(new URL('./caseStudyLive.css', import.meta.url), 'utf8');
  assert.match(library, /liveTrades=\{linkedTrades\} onLinkTrades=\{\(\) => setTab\('links'\)\}/);
  assert.match(phone, /<CaseStudyBacktest value=\{study\.backtest\} readOnly liveTrades=/);
  assert.match(report, /<CaseStudyLive bt=\{bt\} trades=\{liveTrades\}/);
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b|rgba?\(/i);
  assert.doesNotMatch(css, /font-size:\s*(?:[0-9]|1[01])(?:\.\d+)?px/);
});
