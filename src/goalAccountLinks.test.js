import test from 'node:test';
import assert from 'node:assert/strict';
import {planTargets, accountLinks, accountPeriodTarget, accountStats, goalAuto} from './goalsModel.js';

// 3R: $3,000 a year, plan split 25% a quarter. No trades.
const acc = {id: 'ws::3r', name: '3R', workspaceId: 'ws', balanceId: '3r', solo: false, baseCurrency: 'USD', balance: 1000, trades: []};
const acc2 = {id: 'ws::2r', name: '2R', workspaceId: 'ws', balanceId: '2r', solo: false, baseCurrency: 'USD', balance: 1000, trades: []};
const plan = {mode: 'Amount', target: 3000, qp: 25, mp: 8, wp: 2};
const goal = (id, L, p, tgv, accs = [acc.id], extra = {}) => ({id, y: 2027, L, p, type: 'Number', pillar: 'trading', tg: 'Amount', tgv: String(tgv), accs, ...extra});

test('without linked goals the plan is unchanged', () => {
  const t = planTargets(plan, acc, 2027, accountLinks([], acc, 2027));
  assert.equal(t.yearly, 3000);
  assert.equal(t.quarterOf(1), 750);
  assert.equal(t.src, null);
});

test('a goal linked to one account sets its period; the other quarters share what is left', () => {
  const links = accountLinks([goal('q1', 'Q', 0, 1500)], acc, 2027);
  const t = planTargets(plan, acc, 2027, links);
  assert.equal(t.quarterOf(0), 1500);
  assert.equal(t.quarterOf(1), 500);
  assert.equal(t.quarterOf(0) + t.quarterOf(1) + t.quarterOf(2) + t.quarterOf(3), 3000);
  assert.deepEqual(t.src.Q, ['goal', 'share', 'share', 'share']);
});

test('months follow their own goal and share what the quarter has left', () => {
  const t = planTargets(plan, acc, 2027, accountLinks([goal('q1', 'Q', 0, 1500), goal('jan', 'M', 0, 700)], acc, 2027));
  assert.equal(t.month(0), 700);
  assert.equal(t.month(1), 400);
  assert.equal(t.month(2), 400);
  assert.equal(Math.round((t.month(3) + t.month(4) + t.month(5)) * 100) / 100, 500);
});

test('a year goal replaces the yearly target', () => {
  const t = planTargets(plan, acc, 2027, accountLinks([goal('y', 'Y', 0, 5000)], acc, 2027));
  assert.equal(t.yearly, 5000);
  assert.equal(t.quarterOf(2), 1250);
});

test('goals shared with other accounts never set a number, and other accounts are not affected', () => {
  const links = accountLinks([goal('both', 'Q', 0, 9999, [acc.id, acc2.id])], acc, 2027);
  assert.equal(links.any, false);
  assert.equal(links.used.length, 1);
  assert.equal(accountLinks([goal('q1', 'Q', 0, 1500)], acc2, 2027).any, false);
});

test('the account target for a period can leave out the goal being edited', () => {
  const goals = [goal('q1', 'Q', 0, 1500)];
  assert.equal(accountPeriodTarget(plan, acc, {y: 2027, L: 'Q', p: 0}, goals), 1500);
  assert.equal(accountPeriodTarget(plan, acc, {y: 2027, L: 'Q', p: 0}, goals, 'q1'), 750);
});

test('a shared goal adds up each account\'s own target instead of its typed number', () => {
  const goals = [goal('q1', 'Q', 0, 1500)];
  const shared = goal('both', 'Q', 0, 9999, [acc.id, acc2.id]);
  const targetFor = (a, g) => accountPeriodTarget(a.id === acc.id ? plan : {...plan, target: 2000}, a, g, goals);
  const auto = goalAuto(shared, [acc, acc2], [], {goals, now: new Date(2027, 0, 5), targetFor});
  assert.equal(auto.summed, true);
  assert.equal(auto.target, 2000);
  assert.deepEqual(auto.parts.map(p => p.target), [1500, 500]);
});

test('account stats use the linked quarter target', () => {
  const s = accountStats(plan, acc, 2027, new Date(2027, 1, 10), accountLinks([goal('q1', 'Q', 0, 1500)], acc, 2027));
  assert.equal(s.quarters[0].target, 1500);
  assert.equal(s.quarters[3].target, 500);
  assert.equal(s.ladder[1].target, 1500);
});
