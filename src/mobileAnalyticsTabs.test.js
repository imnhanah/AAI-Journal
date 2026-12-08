import test from 'node:test';
import assert from 'node:assert/strict';
import {currentRun, entryHours, executionScore, weekdayEdge, weeklyPnl} from './mobileAnalyticsTabs.js';

const trades = [
  {date:'2026-11-23', time:'09:10', pnl:10, premarketMarkupId:'a', ruleEvaluations:[{checked:true},{checked:false}]},
  {date:'2026-11-24', time:'10:30', pnl:-4},
  {date:'2026-11-25', time:'10:45', pnl:6, premarketMarkupId:'b'},
  {date:'2026-11-26', time:'14:00', pnl:3},
];

test('weekday edge groups P&L by weekday and hides empty weekends', () => {
  const rows = weekdayEdge(trades);
  assert.deepEqual(rows.map(row => row.label), ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
  assert.equal(rows[0].pnl, 10); assert.equal(rows[1].pnl, -4); assert.equal(rows[4].count, 0);
});

test('entry hours span first to last logged hour', () => {
  const rows = entryHours(trades);
  assert.equal(rows[0].hour, 9); assert.equal(rows.at(-1).hour, 14);
  assert.equal(rows.find(row => row.hour === 10).count, 2);
  assert.deepEqual(entryHours([]), []);
});

test('current run counts the latest streak', () => {
  assert.deepEqual(currentRun(trades), {kind:'win', count:2});
  assert.deepEqual(currentRun([]), {kind:null, count:0});
});

test('weekly P&L keeps the newest weeks', () => {
  const rows = weeklyPnl(trades, 4);
  assert.equal(rows.length, 1); assert.equal(rows[0].pnl, 15); assert.equal(rows[0].count, 4);
});

test('execution score blends linked plans and rules like the desktop', () => {
  const {score, factors} = executionScore(trades, {recovery:60, consistency:40});
  assert.equal(score, Math.round(50 * .45 + 50 * .55));
  assert.equal(factors.length, 4);
});
