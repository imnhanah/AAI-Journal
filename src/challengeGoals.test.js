import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildChallengePlan} from './challengeModel.js';
import {challengeGoals, challengePace, challengePaceStatus, challengeStateFor, isChallengeGoal, paceFromSetup} from './challengeGoals.js';

const plan = buildChallengePlan(1, 'risk', 30, 1.5);
const state = {activeLevel: 3, automation: {startedAt: '2027-01-04T10:00:00', mode: 'risk', levelCount: 30, rewardRatio: 1.5, startingBalance: plan[0].start, pace: {perWeek: 1, perMonth: 3}}};
const account = {id: 'ws::b1', balanceId: 'b1', workspaceId: 'ws'};

test('a challenge with a pace makes its own level goals for months, quarters, the year and weeks', () => {
  const goals = challengeGoals(account, state, 2027);
  const find = (L, p) => goals.find(g => g.L === L && g.p === p);
  assert.equal(find('M', 0).title, 'Reach Level 4');
  assert.equal(find('M', 1).title, 'Reach Level 7');
  assert.equal(find('Q', 0).title, 'Reach Level 10');
  assert.equal(find('M', 9).title, 'Finish Level 30');
  assert.equal(find('M', 10), undefined);
  assert.equal(find('Y', 0).title, 'Finish Level 30');
  assert.equal(find('W', 1).title, 'Reach Level 2');
  assert.equal(find('W', 2).title, 'Reach Level 3');
  assert.ok(goals.every(g => isChallengeGoal(g) && g.accs[0] === 'ws::b1' && Number(g.tgv) > 0 && g.type === 'Number' && g.tg === 'Amount'));
  assert.equal(Number(find('M', 0).tgv), Math.round((plan[3].start - plan[0].start) * 100) / 100);
});

test('no pace, no goals; the pace comes from the setup form as whole numbers', () => {
  assert.deepEqual(challengeGoals(account, {automation: {...state.automation, pace: null}}, 2027), []);
  assert.equal(challengePace({pace: {perWeek: 0, perMonth: 0}}), null);
  assert.deepEqual(paceFromSetup({pacePerWeek: '2', pacePerMonth: 4.7}), {perWeek: 2, perMonth: 4});
  assert.equal(challengeStateFor({balance: {b1: state}, account: {}}, account), state);
});

test('pace status compares the real climb with the plan', () => {
  const s = challengePaceStatus(state, new Date('2027-01-18T10:00:00'));
  assert.equal(s.first, 1);
  assert.equal(s.active, 3);
  assert.equal(s.expected, 3);
  assert.equal(s.diff, 0);
  assert.ok(s.finish instanceof Date);
});

test('challenge goals are read-only on the Goals page and the pace is saved with the challenge', () => {
  const page = readFileSync(new URL('./GoalsPage.jsx', import.meta.url), 'utf8');
  assert.match(page, /if \(GUARDED\.has\(key\) && isChallengeGoal\(g\)\) \{ setMenu\(null\); paceNote\(g\); return undefined; \}/);
  assert.match(page, /return made\.length \? \[\.\.\.made, \.\.\.store\.goals\.filter\(g => !replaced\(g\)\)\] : store\.goals;/);
  const journal = readFileSync(new URL('./TradingJournal.jsx', import.meta.url), 'utf8');
  assert.match(journal, /if\(nextPace\) nextState\.automation=\{\.\.\.\(nextState\.automation \|\| \{\}\),pace:nextPace\};/);
  assert.match(readFileSync(new URL('./ChallengeSetupWindow.jsx', import.meta.url), 'utf8'), /<ChallengePaceFields /);
  assert.match(readFileSync(new URL('./ChallengeStartDesk.jsx', import.meta.url), 'utf8'), /<ChallengePaceFields /);
});
