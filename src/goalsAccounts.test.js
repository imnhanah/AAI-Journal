import test from 'node:test';
import assert from 'node:assert/strict';
import {collectTradingAccounts, accountLabel} from './goalsAccounts.js';
import {goalAuto, accountGoals} from './goalsModel.js';

const std = {id: 'w1', name: 'TEST', balance: 250, baseCurrency: 'USD', trades: [{date: '2026-03-02', pnl: 10}], yearlyGoalPct: 10};
const multi = {
  id: 'w2', name: 'FS', workspaceType: 'multi_balance', baseCurrency: 'USD',
  balances: [
    {id: 'b1', name: 'FS Main', startingBalance: 1000, isActive: true, goals: {yearlyGoalPct: 10}},
    {id: 'b2', name: 'FS Swing', startingBalance: 500, isActive: true, goals: {}},
  ],
  trades: [
    {date: '2026-03-02', closeDate: '2026-03-02', pnl: 30, balanceResults: [{balanceId: 'b1', netPnl: 20}, {balanceId: 'b2', netPnl: 10}]},
    {date: '2026-03-05', closeDate: '2026-03-05', pnl: 5, balanceResults: [{balanceId: 'b2', netPnl: 5}]},
  ],
};
test('standard workspace stays one account with its own id', () => {
  const out = collectTradingAccounts([std]);
  assert.equal(out.length, 1); assert.equal(out[0].id, 'w1'); assert.equal(out[0].solo, true); assert.equal(accountLabel(out[0]), 'TEST');
});
test('multi balance workspace splits into trading accounts with their own trades and goals', () => {
  const out = collectTradingAccounts([multi]);
  assert.deepEqual(out.map(a => a.id), ['w2::b1', 'w2::b2']);
  assert.equal(accountLabel(out[0]), 'FS › FS Main');
  assert.equal(out[0].trades.reduce((s, t) => s + t.pnl, 0), 20);
  assert.equal(out[1].trades.reduce((s, t) => s + t.pnl, 0), 15);
  assert.ok(accountGoals(out[0], 2026).yearly);
  assert.equal(accountGoals(out[1], 2026).yearly, null);
});
test('a goal linked to one trading account counts only that account', () => {
  const accs = collectTradingAccounts([multi]);
  assert.equal(goalAuto({type: 'Number', tg: 'Amount', tgv: '100', accs: ['w2::b1'], y: 2026, L: 'Y', p: 0}, accs).actual, 20);
});
test('an older goal linked to the whole workspace still counts every account', () => {
  const accs = collectTradingAccounts([multi]);
  assert.equal(goalAuto({type: 'Number', tg: 'Amount', tgv: '100', accs: ['w2'], y: 2026, L: 'Y', p: 0}, accs).actual, 35);
});

import {goalsPatch} from './goalsAccounts.js';
import {planTargets, defaultAccountPlan, monthKey} from './goalsModel.js';
test('goalsPatch gives Settings percent of the live balance, plus amount for standard workspaces', () => {
  const [one] = collectTradingAccounts([std]);
  const p = goalsPatch(one, {yearly: 100, monthly: 25});
  assert.equal(p.yearlyGoalAmount, 100); assert.equal(p.yearlyGoalSource, 'amount');
  assert.equal(p.monthlyGoalPct, +(25 / 260 * 100).toFixed(4));
  const [m1] = collectTradingAccounts([multi]);
  const q = goalsPatch(m1, {monthly: 50});
  assert.deepEqual(Object.keys(q), ['monthlyGoalPct']);
});
test('a month target set in Goals overrides the yearly share for that month only', () => {
  const [a] = collectTradingAccounts([std]);
  const plan = {...defaultAccountPlan(a, 2026), mode: 'Amount', target: 1200, mp: 8, mt: {[monthKey(2026, 11)]: 300}};
  const t = planTargets(plan, a, 2026);
  assert.equal(t.month(11), 300); assert.equal(t.month(10), 96);
});
test('defaultAccountPlan starts on the Account Settings amount', () => {
  const a = {...collectTradingAccounts([{...std, yearlyGoalPct: 40, trades: []}])[0]};
  const p = defaultAccountPlan(a, 2026);
  assert.equal(p.mode, 'Amount'); assert.equal(p.target, 100);
});
