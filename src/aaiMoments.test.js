import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {canTradeMoment, challengeMoment, eveningMoment, greetingMoment, movedStop, resultText, reviewMoment, ruleState, weeklyPattern} from './aai/aaiMoments.js';

const now = new Date(2026, 11, 22, 18, 30); // Tue 22 Dec 2026, 6:30pm
const fmtMoney = v => `${v < 0 ? '-' : '+'}$${Math.abs(v).toFixed(2)}`;
const rules = ok => [{ruleId: 'a', checked: true}, {ruleId: 'b', checked: ok}];
const t = (id, date, time, pnl, extra = {}) => ({id, date, time, closeDate: date, closeTime: time, pnl, ruleEvaluations: rules(true), mistakes: [], ...extra});
const ctx = extra => ({now, firstName: 'Nana', fmtMoney, isRunning: () => false, trades: [], reviews: [], markups: [], guardrails: {}, challenges: [], ...extra});
const plain = text => text.replace(/<[^>]+>/g, '');

test('process: rules and the member\'s own mistake tags decide "followed the plan"', () => {
  assert.equal(ruleState(t(1, '2026-12-22', '10:00', 50)), 'followed');
  assert.equal(ruleState(t(1, '2026-12-22', '10:00', 50, {ruleEvaluations: rules(false)})), 'broke');
  assert.equal(ruleState(t(1, '2026-12-22', '10:00', 50, {mistakes: ['FOMO entry']})), 'broke');
  assert.equal(ruleState({ruleEvaluations: [], mistakes: []}), 'unknown');
  assert.equal(movedStop({mistakes: ['Moved SL early']}), true);
  assert.equal(movedStop({mistakes: ['Chased entry']}), false);
});

test('results show R when every trade has it, money otherwise', () => {
  const c = ctx();
  assert.equal(resultText(c, [{pnl: 40, realizedRr: 1}, {pnl: 20, realizedRr: 0.5}]), '+1.5R');
  assert.equal(resultText(c, [{pnl: 40, realizedRr: 1}, {pnl: 44}]), '+$84.00');
});

test('after a review: reacts to the process', () => {
  const win = t('w', '2026-12-22', '10:00', 80, {realizedRr: 2.1});
  const loss = t('l', '2026-12-22', '11:00', -40);
  const c = ctx({trades: [win, loss]});
  assert.match(plain(reviewMoment(c, {id: 'r1', tradeId: 'w'}).steps[0].text), /Clean trade\. You followed your plan, \+2\.1R/);
  assert.match(reviewMoment(c, {id: 'r2', tradeId: 'l'}).steps[0].text, /Good loss/);
  const moved = [t('a', '2026-12-21', '09:00', -10, {mistakes: ['Moved SL early']}), t('b', '2026-12-22', '09:00', -10, {mistakes: ['Moved SL early']}), t('c', '2026-12-22', '12:00', -10, {mistakes: ['Moved SL early']})];
  assert.match(plain(reviewMoment(ctx({trades: moved}), {id: 'r3', tradeId: 'c'}).steps[0].text), /moved your stop again\. That’s the third time this week/);
  assert.equal(reviewMoment(c, {id: 'x', tradeId: 'missing'}), null);
  const bare = reviewMoment(ctx({trades: [{id: 'n', date: '2026-12-22', pnl: 30, realizedRr: 1}]}), {id: 'r4', tradeId: 'n'});
  assert.match(bare.key, /^review-setup:/);
  assert.match(plain(bare.steps[0].text), /Tick your rules/);
});

test('can I trade: nudges, and only the loss limit is a firm stop', () => {
  const two = [t(1, '2026-12-22', '09:00', 30), t(2, '2026-12-22', '10:00', -20)];
  const nudge = canTradeMoment(ctx({trades: two}));
  assert.match(plain(nudge.steps[0].text), /taken two trades today and one was a loss.*A\+ setup/);
  assert.notEqual(nudge.tone, 'stop');
  const stop = canTradeMoment(ctx({guardrails: {tradeEntryLocked: true}}));
  assert.equal(stop.tone, 'stop');
  assert.equal(canTradeMoment(ctx({trades: [t(1, '2026-12-22', '09:00', 30)]})), null);
});

test('evening wrap-up: the day in one line plus what is left', () => {
  const day = [t('a', '2026-12-22', '09:00', 40, {realizedRr: 1}), t('b', '2026-12-22', '11:00', 20, {realizedRr: 0.5})];
  const m = eveningMoment(ctx({trades: day}));
  assert.match(plain(m.steps[0].text), /^Two trades today, \+1\.5R, and you stuck to your plan\.$/);
  assert.match(m.steps[1].text, /haven’t reviewed today’s trades/);
  assert.equal(eveningMoment(ctx({trades: day, now: new Date(2026, 11, 22, 11)})), null);
});

test('weekly pattern: only with enough data, and picks a real gap', () => {
  assert.equal(weeklyPattern(ctx({trades: [t(1, '2026-12-18', '10:00', 10)]})), null);
  const trades = [];
  // 8 Fridays mostly losing, 16 other weekdays mostly winning
  const fridays = ['2026-10-02', '2026-10-09', '2026-10-16', '2026-10-23', '2026-10-30', '2026-11-06', '2026-11-13', '2026-11-20'];
  fridays.forEach((d, i) => trades.push(t(`f${i}`, d, '10:00', i < 6 ? -20 : 20)));
  const others = ['2026-10-05', '2026-10-06', '2026-10-07', '2026-10-08', '2026-10-12', '2026-10-13', '2026-10-14', '2026-10-15', '2026-10-19', '2026-10-20', '2026-10-21', '2026-10-22', '2026-10-26', '2026-10-27', '2026-10-28', '2026-10-29'];
  others.forEach((d, i) => trades.push(t(`o${i}`, d, '10:00', i < 13 ? 25 : -20)));
  const m = weeklyPattern(ctx({trades}));
  assert.ok(m);
  assert.match(plain(m.steps[0].text), /Fridays/);
});

test('challenge: level passed and close to passing', () => {
  const item = {name: '3R', state: {}, level: 15, levels: 30, passed: 14, failed: false, complete: false, target: 4000, balance: 3700, winTarget: 364, risk: 182};
  const passed = challengeMoment(ctx(), item, '14|13|0|0');
  assert.match(plain(passed.steps[0].text), /passed level 14 on 3R\. Level 15 next/);
  const near = challengeMoment(ctx(), {...item, balance: 3900}, '15|14|0|0');
  assert.match(plain(near.steps[0].text), /from passing level 15 on 3R/);
  assert.equal(challengeMoment(ctx(), item, null), null);
});

test('greeting: hello first, then the most important thing', async () => {
  const m = await greetingMoment(ctx({now: new Date(2026, 11, 22, 8), guardrails: {tradeEntryLocked: true}}));
  assert.equal(m.steps[0].text, 'Good morning, Nana');
  assert.match(m.steps[1].text, /loss limit is hit/);
  assert.match(m.key, /^greet:2026-12-22$/);
});

test('coach moments: bubble only, switch in Profile, signals from the journal', () => {
  const coach = readFileSync(new URL('./aai/AAICoach.jsx', import.meta.url), 'utf8');
  assert.match(coach, /aai-moment/);
  const journal = readFileSync(new URL('./TradingJournal.jsx', import.meta.url), 'utf8');
  assert.match(journal, /signalMoment\('log-open'\)/);
  assert.match(journal, /signalMoment\('review'/);
  const profile = readFileSync(new URL('./aai/AAIProfileSection.jsx', import.meta.url), 'utf8');
  assert.match(profile, /Coach moments/);
});
