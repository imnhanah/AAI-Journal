import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {goalTargets, accountLinks, accountPeriodTarget} from './goalsModel.js';

const read = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
const account = {id: 'ws::b1', workspaceId: 'ws', balanceId: 'b1', solo: false, balance: 100, trades: []};
const goal = (id, L, p, amount) => ({id, y: 2027, L, p, type: 'Number', tg: 'Amount', tgv: String(amount), accs: ['ws::b1'], title: id});

test('account targets come only from goals: months add up to their quarter and the year', () => {
  const goals = [goal('jan', 'M', 0, 120), goal('feb', 'M', 1, 342), goal('mar', 'M', 2, 438)];
  const t = goalTargets(account, 2027, accountLinks(goals, account, 2027));
  assert.equal(t.month(0), 120);
  assert.equal(t.quarterOf(0), 900);
  assert.equal(t.yearly, 900);
  assert.equal(t.month(5), 0);
  assert.equal(accountPeriodTarget(null, account, {y: 2027, L: 'Q', p: 0}, goals), 900);
  assert.equal(accountPeriodTarget(null, account, {y: 2027, L: 'M', p: 0}, []), null);
});

test('a year goal shares what is left over the quarters and months without their own goal', () => {
  const goals = [goal('year', 'Y', 0, 1200), goal('q1', 'Q', 0, 300)];
  const t = goalTargets(account, 2027, accountLinks(goals, account, 2027));
  assert.equal(t.yearly, 1200);
  assert.equal(t.quarterOf(0), 300);
  assert.equal(t.quarterOf(1), 300);
  assert.equal(t.month(0), 100);
});

test('the Accounts view has no ladder, quarters, settings prompts or plan-goal box', () => {
  const view = read('./GoalsGlance.jsx');
  for (const gone of ['tj-goals-ladder2', 'tj-goals-qrow', 'tj-gk-used', 'tj-goals-newm', 'Manage account goals', 'Re-plan the rest of the year', 'Re-base from today']) assert.ok(!view.includes(gone), gone);
  assert.match(view, /Right now<small>/);
  assert.match(view, /\+ Add goal to an account/);
  assert.match(view, /const withGoals = accounts\.filter\(a => accountLinks\(ctx\.goals, a, year\)\.any\);/);
});

test('goal boxes are gone from Settings, Challenge setup and New account; Goals fills them in from goals', () => {
  const journal = read('./TradingJournal.jsx');
  assert.ok(!journal.includes('Monthly Growth Goal'));
  assert.ok(!journal.includes('key:"goals-toggle"'));
  assert.ok(!read('./ChallengeLifecyclePage.jsx').includes('field="monthlyGoalPct"'));
  assert.ok(!read('./DesktopChallenge.jsx').includes('field="yearlyGoalPct"'));
  assert.ok(!read('./MobileNewWorkspace.jsx').includes('id="goals"'));
  const page = read('./GoalsPage.jsx');
  assert.match(page, /if \(!onSaveGoals \|\| readOnly \|\| syncStatus !== 'synced'\) return;/);
  assert.match(page, /goalsClearPatch\(a, \{yearly: !\(want\.yearly > 0\), monthly: !\(want\.monthly > 0\)\}\)/);
});
