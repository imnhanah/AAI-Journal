import test from 'node:test';
import assert from 'node:assert/strict';
import {planAdherence} from './planAdherence.js';

const rule = (checked, name = 'Rule A') => ({ruleId: name, name, checked});
const trade = (pnl, rules) => ({pnl, ruleEvaluations: rules});

test('splits trades by whether every rule was ticked and ignores unchecked trades', () => {
  const result = planAdherence([
    trade(10, [rule(true), rule(true)]),
    trade(-4, [rule(true), rule(false, 'Rule B')]),
    trade(6, []),
    {pnl: 3},
  ]);
  assert.equal(result.total, 4);
  assert.equal(result.checked, 2);
  assert.equal(result.unchecked, 2);
  assert.deepEqual([result.followed.n, result.followed.pnl, result.followed.winRate], [1, 10, 100]);
  assert.deepEqual([result.missed.n, result.missed.pnl, result.missed.winRate], [1, -4, 0]);
  assert.deepEqual(result.topMissed, {name: 'Rule B', count: 1});
  assert.equal(result.title, 'Too early to compare');
});

test('only compares once both sides have five trades', () => {
  const trades = [
    ...Array.from({length: 5}, () => trade(10, [rule(true)])),
    ...Array.from({length: 5}, () => trade(-5, [rule(false)])),
  ];
  const result = planAdherence(trades);
  assert.equal(result.enough, true);
  assert.equal(result.title, 'Following your rules pays');
  assert.equal(planAdherence([trade(1, [rule(true)])]).enough, false);
});

test('handles no trades and no checklists', () => {
  assert.equal(planAdherence([]).title, 'No rule checks yet');
  assert.equal(planAdherence(undefined).checked, 0);
  assert.equal(planAdherence([{pnl: 4}]).title, 'No rule checks yet');
});
