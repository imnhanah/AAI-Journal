import test from 'node:test';
import assert from 'node:assert/strict';
import { sessionFromTime, isUkSummer, isUsSummer } from './sessionClock.js';
import { MORE_SKILLS, sessionLine, marketClosed } from './aai/aaiMoreSkills.js';
import { parseMoreAction, runMoreAction } from './aai/aaiMoreActions.js';

const skill = id => MORE_SKILLS.find(item => item.id === id);
const money = v => `${v < 0 ? '-' : '+'}$${Math.abs(v).toFixed(2)}`;

test('sessions follow UK and US summer time (London 07:00 UTC in UK summer, 08:00 in winter)', () => {
  assert.equal(sessionFromTime('07:30', '2026-12-22'), 'Tokyo');
  assert.equal(sessionFromTime('07:30', '2026-07-15'), 'London');
  assert.equal(sessionFromTime('12:30', '2026-07-15'), 'NYC AM');
  assert.equal(sessionFromTime('12:30', '2026-12-22'), 'London');
  assert.equal(sessionFromTime('22:30', '2026-12-22'), 'Sydney');
  assert.equal(isUkSummer('2026-03-29'), true); assert.equal(isUkSummer('2026-03-28'), false);
  assert.equal(isUkSummer('2026-10-25'), false); assert.equal(isUkSummer('2026-10-24'), true);
  assert.equal(isUsSummer('2026-03-08'), true); assert.equal(isUsSummer('2026-11-01'), false);
});

test('AAI tells session opens in the member clock and knows the weekend', () => {
  const ctx = { now: new Date('2026-12-22T16:45:00Z'), timezone: 'Africa/Accra', timeFormat: '24', question: 'When does London open?' };
  const answer = skill('session-open').run(ctx);
  assert.match(answer.card.lead, /London opens at 08:00 tomorrow, in 15 h 15 min/);
  assert.equal(answer.card.type, 'sessions');
  assert.match(skill('session-now').run(ctx).card.lead, /New York AM until 17:00/);
  assert.equal(marketClosed(new Date('2026-12-26T12:00:00Z')), true);
  assert.equal(sessionLine({ ...ctx, now: new Date('2026-12-23T06:15:00Z') }), 'London opens in 1 h 45 min.');
});

test('lot size uses the app sizing maths and never guesses pips for gold', () => {
  const ctx = { fmtMoney: money, accountBalance: 1685.2, account: { baseCurrency: 'USD', defaultRiskPct: 1 }, instruments: [] };
  assert.match(skill('lot-size').run({ ...ctx, question: 'Lot size for a 20 pip stop on EURUSD at 1%?' }).lead, /0\.08 lots/);
  assert.match(skill('lot-size').run({ ...ctx, question: 'lot size gold 30 pip stop risk $20' }).lead, /no standard pip/);
  assert.match(skill('lot-size').run({ ...ctx, question: 'lot size gold stop $3 risk $20' }).lead, /Risking \$20\.00.*0\.06 lots/);
});

test('actions: review last trade, switch account, deposit and goals, without saving anything', () => {
  const ctx = { fmtMoney: money, balances: [{ id: 'b1', name: '3R' }, { id: 'b2', name: 'Test' }], workspaces: [], isRunning: () => false,
    trades: [{ id: 't1', date: '2026-12-21', closeDate: '2026-12-21', closeTime: '10:00', pnl: 30, asset: 'EURUSD', direction: 'BUY' }, { id: 't2', date: '2026-12-22', closeDate: '2026-12-22', closeTime: '09:00', pnl: -10, asset: 'XAUUSD', direction: 'SELL' }] };
  const calls = [];
  const handlers = { openReviewFor: id => calls.push(['review', id]), switchBalance: id => calls.push(['switch', id]), openFinance: draft => calls.push(['finance', draft]), openPage: page => calls.push(['page', page]) };
  runMoreAction(parseMoreAction('Review my last trade', ctx), ctx, handlers);
  runMoreAction(parseMoreAction('Switch to 3R', ctx), ctx, handlers);
  runMoreAction(parseMoreAction('Deposit $200 to Test', ctx), ctx, handlers);
  runMoreAction(parseMoreAction('Goal: 10 trades this week', ctx), ctx, handlers);
  assert.deepEqual(calls, [['review', 't2'], ['switch', 'b1'], ['finance', { type: 'deposit', amount: 200, balanceId: 'b2' }], ['page', 'goals']]);
  assert.equal(parseMoreAction('switch to dark mode', ctx), null);
});

test('asking AAI to read notifications never ticks a routine step', async () => {
  const { isRoutineReport } = await import('./aai/aaiQuick.js');
  assert.equal(isRoutineReport('read my notifications'), false);
  assert.equal(isRoutineReport('read my messages'), false);
  assert.equal(isRoutineReport('Read the news, checked my account'), true);
});
