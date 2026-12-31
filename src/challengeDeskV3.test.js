import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {challengeAlertFor, readAlertPrefs, writeAlertPrefs, CHALLENGE_ALERTS} from './challengeAlerts.js';
import {simulateChallengeOutcome} from './challengeSimulate.js';
import {buildChallengePlan} from './challengeModel.js';

const memory = () => { const data = {}; return {getItem: (k) => data[k] ?? null, setItem: (k, v) => { data[k] = String(v); }}; };
const prefs = {before: true, loss: true, pass: true, back: true};

test('all four challenge alerts are on by default and remember a switch', () => {
  const store = memory();
  assert.deepEqual(CHALLENGE_ALERTS.map(([key]) => key), ['before', 'loss', 'pass', 'back']);
  assert.deepEqual(readAlertPrefs(store), prefs);
  writeAlertPrefs({...prefs, pass: false}, store);
  assert.equal(readAlertPrefs(store).pass, false);
  assert.equal(readAlertPrefs(store).back, true);
});

test('the first look and edited history stay quiet', () => {
  const trail = [{kind: 'trade', level: 3, to: 4, outcome: 'pass', pnl: 30}];
  assert.equal(challengeAlertFor(null, trail, {prefs}), null);
  assert.equal(challengeAlertFor({n: 2}, trail, {prefs}), null);
});

test('a pass celebrates, a step-back gets a calm note, a first loss warns', () => {
  const pass = [{kind: 'trade', level: 13, to: 14, outcome: 'pass', pnl: 341}];
  assert.deepEqual(challengeAlertFor({n: 0}, pass, {prefs}), {kind: 'pass', from: 13, to: 14, pnl: 341, id: undefined});
  const back = [{kind: 'trade', level: 14, to: 13, outcome: 'back', pnl: -140}];
  assert.equal(challengeAlertFor({n: 0}, back, {prefs}).kind, 'back');
  const loss = [{kind: 'trade', level: 14, to: 14, outcome: 'loss', pnl: -140}];
  assert.equal(challengeAlertFor({n: 0}, loss, {prefs, countsLosses: true, losses: 1}).kind, 'loss');
  assert.equal(challengeAlertFor({n: 0}, loss, {prefs, countsLosses: false, losses: 1}), null);
  assert.equal(challengeAlertFor({n: 0}, pass, {prefs: {...prefs, pass: false}}), null);
});

test('a deposit-funded jump never celebrates; a withdrawal step-back is a calm note', () => {
  assert.equal(challengeAlertFor({n: 0}, [{kind: 'cash', type: 'deposit', level: 2, to: 4, amount: 50}], {prefs}), null);
  const alert = challengeAlertFor({n: 0}, [{kind: 'cash', type: 'withdrawal', level: 14, to: 12, amount: -400}], {prefs});
  assert.equal(alert.kind, 'back');
  assert.equal(alert.cash, 'withdrawal');
});

test('the rules simulator follows Mode 2 from the current level', () => {
  const plan = buildChallengePlan(20, 'streak', 30, 3.1);
  const current = plan[13];
  const base = {plan, current, live: 1685.2, risk: current.risk, profitTarget: current.profit, balanceTarget: current.end, mode: 'streak', adaptive: false, stepRule: 'one', failureFloor: 20};
  assert.equal(simulateChallengeOutcome('pass', base).to, 15);
  assert.equal(simulateChallengeOutcome('small', base).to, 14);
  assert.equal(simulateChallengeOutcome('loss', {...base, lossCount: 0}).to, 14);
  assert.equal(simulateChallengeOutcome('loss', {...base, lossCount: 1}).to, 13);
  assert.ok(simulateChallengeOutcome('withdraw', base).to < 14);
});

test('desktop Challenge v3 is wired to the lifecycle handlers and stays on theme', () => {
  const view = readFileSync(new URL('./ChallengeDeskV3.jsx', import.meta.url), 'utf8');
  const css = readFileSync(new URL('./challengeDeskV3.css', import.meta.url), 'utf8');
  assert.match(view, /challenge\.setStatus\(row\.level, value\)/);
  assert.match(view, /onSave=\{challenge\.setNote\}/);
  assert.match(view, /saveSetup\(\{ \.\.\.setup/);
  assert.match(view, /if \(await onDelete\(\)\) \{ setSetup\(null\); return true; \}/);
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b|rgba?\(|:\s*(?:white|black)\b/i);
  assert.doesNotMatch(css, /font-size:(?:[0-9]|1[01])(?:\.\d+)?px/);
});
