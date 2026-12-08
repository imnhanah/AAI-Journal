import test from 'node:test';
import assert from 'node:assert/strict';
import {isoWeekOf, isoWeekStart, ymd, periodRange, makeIndex, makePct, goalAuto, planGoals, copyYear, accountStats, planTargets, defaultAccountPlan, pace, replanPlan, readStore, writeStore, weekValues, monthGrid, monthWeeks, savingsAuto, accountGoals} from './goalsModel.js';

const acct = (id, trades, balance = 1000, cur = 'USD') => ({id, balance, baseCurrency: cur, trades});
const T = (date, pnl) => ({date, pnl});

test('ISO weeks match the calendar', () => {
  assert.deepEqual(isoWeekOf(new Date(2026, 11, 5)), {year: 2026, week: 49});
  assert.deepEqual(isoWeekOf(new Date(2026, 0, 1)), {year: 2026, week: 1});
  assert.equal(ymd(isoWeekStart(2026, 49)), '2026-11-30');
});

test('period ranges cover year, quarter, month, week and day', () => {
  assert.equal(ymd(periodRange({L: 'Q', y: 2026, p: 3})[0]), '2026-10-01');
  assert.equal(ymd(periodRange({L: 'M', y: 2026, p: 11})[1]), '2027-01-01');
  assert.equal(ymd(periodRange({L: 'D', y: 2026, date: '2026-12-05'})[1]), '2026-12-06');
});

test('parents average their children and leaves use their own progress', () => {
  const goals = [{id: 'a', L: 'Y', y: 2026, p: 0}, {id: 'b', L: 'Q', y: 2026, p: 0, par: 'a', own: 40}, {id: 'c', L: 'Q', y: 2026, p: 1, par: 'a', own: 80}];
  const pct = makePct(makeIndex(goals), []);
  assert.equal(pct(goals[0]), 60);
});

test('number goals fill themselves from closed trades in their period', () => {
  const a = acct('x', [T('2026-12-01', 30), T('2026-12-03', 20), T('2026-11-20', 500)]);
  const goal = {id: 'g', L: 'M', y: 2026, p: 11, type: 'Number', accs: ['x'], tg: 'Amount', tgv: '100'};
  assert.equal(goalAuto(goal, [a]).pct, 50);
  const pc = {...goal, tg: 'Percent', tgv: '+5%'};
  assert.ok(goalAuto(pc, [a]).target > 0);
  const mixed = goalAuto({...goal, accs: ['x', 'y']}, [a, acct('y', [], 100, 'GHS')]);
  assert.equal(mixed, null);
});

test('account targets are shares of the annual target and surplus does not shrink the next one', () => {
  const a = acct('x', [T('2026-01-10', 20), T('2026-02-10', 5), T('2026-12-02', 6)]);
  const plan = {...defaultAccountPlan(), target: 10};
  const t = planTargets(plan, a, 2026);
  assert.equal(Math.round(t.yearly), 100);
  assert.equal(t.month(5), 8);
  assert.equal(t.quarter, 25);
  const s = accountStats(plan, a, 2026, new Date(2026, 11, 5));
  assert.equal(s.months[0].state, 'met');
  assert.equal(s.months[1].state, 'below');
  assert.equal(s.months[11].state, 'current');
  assert.equal(s.months[2].target, 8);
  assert.equal(s.ladder[0].actual, 31);
});

test('pace labels', () => {
  assert.equal(pace(10, 8, .5).label, 'Target met');
  assert.equal(pace(5, 8, .5).label, 'Ahead');
  assert.equal(pace(1, 8, .5).label, 'Behind');
});

test('re-plan spreads what is left over the months that remain', () => {
  const a = acct('x', [T('2026-01-10', 20)]);
  const r = replanPlan({...defaultAccountPlan(), target: 10}, a, 2026, new Date(2026, 9, 5));
  assert.equal(Math.round(r.left), 80);
  assert.equal(r.monthsLeft, 3);
  assert.ok(Math.abs(r.value - 80 / 3) < 0.01);
});

test('wizard builds a linked plan and next year copies structure only', () => {
  const g = planGoals({pillar: 'health', year: 2026, today: new Date(2026, 11, 5), ann: 'A', q: ['1', '2', '3', '4'], m: 'M', w: 'W', d: 'D'});
  assert.equal(g.length, 8);
  const idx = makeIndex(g);
  assert.equal(idx.kids.get(g[0].id).length, 4);
  const next = copyYear(g, 2026, 2027);
  assert.equal(next.length, 6);
  assert.ok(next.every(n => n.y === 2027 && n.own === 0));
  assert.ok(next.filter(n => n.par).every(n => next.some(o => o.id === n.par)));
});

test('storage round trips and survives bad data', () => {
  const mem = {s: {}, getItem(k) { return this.s[k] ?? null; }, setItem(k, v) { this.s[k] = v; }};
  assert.deepEqual(readStore('u', mem).goals, []);
  writeStore('u', {goals: [{id: '1', L: 'Y', y: 2026}], pillars: [], plans: {}}, mem);
  assert.equal(readStore('u', mem).goals.length, 1);
  mem.s['aaicorefx:goals:u'] = '{bad';
  assert.deepEqual(readStore('u', mem).goals, []);
});

test('glance values come from the plan, not from placeholders', () => {
  const goals = [{id: 'm', L: 'M', y: 2026, p: 2, pillar: 'trading', own: 70}, {id: 'w', L: 'W', y: 2026, p: 10, own: 50}];
  const pct = makePct(makeIndex(goals), []);
  assert.equal(monthGrid(goals, [{id: 'trading'}], 2026, pct)[0].months[2], 70);
  assert.equal(monthGrid(goals, [{id: 'trading'}], 2026, pct)[0].months[3], null);
  assert.equal(weekValues(goals, 2026, pct)[9], 50);
});

test('month weeks list only the weeks of that month', () => {
  const dec = monthWeeks(2026, 11), all = new Set();
  for (let m = 0; m < 12; m++) monthWeeks(2026, m).forEach(w => { assert.ok(!all.has(w)); all.add(w); });
  assert.ok(dec.includes(49) && dec.includes(53) && !dec.includes(40));
  assert.equal(all.size, 53);
});

test('savings goals follow the saved balance or the profit share moved', () => {
  const sv = [{id: 's1', name: 'Fund', currency: 'GHS', saved: 2480, target: 4000, rate: 20,
    profits: [{date: '2026-12-02', amount: 1000}, {date: '2026-12-09', amount: 200}, {date: '2026-11-20', amount: 900}],
    transfers: [{date: '2026-12-10', amount: 150}, {date: '2026-11-25', amount: 99}]}];
  const bal = savingsAuto({sav: 's1', sm: 'bal', y: 2026, L: 'M', p: 11}, sv);
  assert.equal(bal.pct, 62); assert.equal(bal.actual, 2480);
  const share = savingsAuto({sav: 's1', sm: 'share', y: 2026, L: 'M', p: 11}, sv);
  assert.equal(share.target, 240); assert.equal(share.actual, 150); assert.equal(share.pct, 63); assert.equal(share.short, 90);
  const none = savingsAuto({sav: 's1', sm: 'share', y: 2026, L: 'M', p: 0}, sv);
  assert.equal(none.pct, 0);
  assert.equal(savingsAuto({sav: 'gone', y: 2026, L: 'M', p: 11}, sv), null);
  const idx = makeIndex([{id: 'y', y: 2026, pillar: 'money', L: 'Y', p: 0, sav: 's1', sm: 'bal', own: 0}, {id: 'q', y: 2026, pillar: 'money', L: 'Q', p: 3, par: 'y', own: 10}]);
  assert.equal(makePct(idx, [], sv)(idx.byId.get('y')), 62);
});

test('account goals come from Account Settings, as a percent and an amount', () => {
  const pctAcct = {id: 'a', balance: 1000, baseCurrency: 'USD', trades: [], yearlyGoalPct: 40, monthlyGoalPct: 3};
  const g = accountGoals(pctAcct, 2026);
  assert.equal(g.yearly.mode, 'Percent'); assert.equal(g.yearly.pct, 40); assert.equal(g.yearly.amount, 400); assert.equal(g.monthly.amount, 30);
  const amtAcct = {id: 'b', balance: 1000, baseCurrency: 'USD', trades: [], yearlyGoalSource: 'amount', yearlyGoalAmount: 500, yearlyGoalPct: 12};
  const h = accountGoals(amtAcct, 2026);
  assert.equal(h.yearly.mode, 'Amount'); assert.equal(h.yearly.target, 500); assert.equal(h.yearly.pct, 50);
  assert.equal(accountGoals({id: 'c', balance: 1000, trades: []}, 2026).yearly, null);
  assert.equal(defaultAccountPlan(amtAcct, 2026).mode, 'Amount');
  assert.equal(defaultAccountPlan(amtAcct, 2026).target, 500);
  assert.equal(defaultAccountPlan({id: 'c', balance: 1000, trades: []}, 2026).target, 10);
  assert.equal(defaultAccountPlan().target, 10);
});
