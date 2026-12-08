import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {guardrailsView, limitState, paceState} from './guardrailsView.js';

const now = new Date(2026, 10, 28, 12); // 28 Nov 2026
const base = {enabled:true, guardrailBalance:58.78, dailyPnl:0, monthlyPnl:-17.5, yearlyPnl:8.78,
  dailyLossLimitPct:50, monthlyLossLimitPct:80, dailyLossCap:29.39, monthlyLossCap:47.02,
  monthlyGoalPct:255, yearlyGoalPct:1000, monthlyGoal:150, yearlyGoal:80000, dailyLossHit:false, monthlyLossHit:false};
const trades = [{date:'2026-11-28'}, {date:'2026-11-03'}, {date:'2026-10-30'}];

test('both parts on: clear to trade, closest limit drives the room', () => {
  const view = guardrailsView(base, {trades, now});
  assert.equal(view.state, 'ok');
  assert.equal(view.title, 'Clear to trade');
  assert.equal(view.risk, true);
  assert.equal(view.goals.length, 2);
  assert.equal(view.roomValue, 29.39);
  assert.equal(view.limits[0].trades, 1);
  assert.equal(view.limits[1].trades, 2);
  assert.equal(view.limits[1].reset, 'Resets 1 Dec');
  assert.equal(view.goals[0].pace, 'behind');
});

test('caution from 60% used, paused when a limit is hit', () => {
  assert.equal(limitState(.59, false), 'ok');
  assert.equal(limitState(.6, false), 'warn');
  assert.equal(limitState(.2, true), 'stop');
  const warn = guardrailsView({...base, dailyPnl:-20}, {trades, now});
  assert.equal(warn.title, 'Trade with care');
  const stop = guardrailsView({...base, dailyPnl:-29.39, dailyLossHit:true}, {trades, now});
  assert.equal(stop.title, 'Trade paused');
  assert.equal(stop.roomValue, 0);
  assert.equal(stop.roomLabel, 'Logging resumes next trading day');
});

test('goals off shows only the guardrails', () => {
  const view = guardrailsView({...base, monthlyGoalPct:0, yearlyGoalPct:0}, {trades, now});
  assert.equal(view.goals.length, 0);
  assert.equal(view.risk, true);
});

test('loss limits off shows goals, tracked by pace', () => {
  const view = guardrailsView({...base, dailyLossLimitPct:0, monthlyLossLimitPct:0}, {trades, now});
  assert.equal(view.risk, false);
  assert.equal(view.state, 'goals');
  assert.equal(view.title, 'Behind pace');
  assert.equal(view.roomValue, 167.5);
  assert.match(view.note, /never pauses/);
});

test('everything off hides the card', () => {
  assert.equal(guardrailsView({...base, enabled:false}, {trades, now}), null);
  assert.equal(guardrailsView({...base, dailyLossLimitPct:0, monthlyLossLimitPct:0, monthlyGoalPct:0, yearlyGoalPct:0}, {trades, now}), null);
});

test('pace states', () => {
  assert.equal(paceState(150, 150, .5), 'done');
  assert.equal(paceState(100, 150, .5), 'ahead');
  assert.equal(paceState(75, 150, .5), 'on');
  assert.equal(paceState(10, 150, .5), 'behind');
});

test('guardrails card only shows when one account is selected', () => {
  const journal = (readFileSync(new URL('./TradingJournal.jsx', import.meta.url), 'utf8')+'\n'+readFileSync(new URL('./DesktopPages.jsx', import.meta.url), 'utf8'));
  assert.match(journal, /const showGuardrails = balances\.length <= 1 \|\| Boolean\(selectedBalanceId\);/);
  const card = readFileSync(new URL('./GuardrailsCard.jsx', import.meta.url), 'utf8');
  assert.match(card, /aria-label="Account goals and guardrails"/);
  assert.equal((card.match(/data-chart-fill="horizontal"/g) || []).length, 2);
});
