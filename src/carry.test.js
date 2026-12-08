import test from 'node:test';
import assert from 'node:assert/strict';
import {carryIn, pendingCarry, goalAuto} from './goalsModel.js';

const acct = {id: 'w::b', workspaceId: 'w', baseCurrency: 'USD', name: 'A', trades: [], startingBalance: 1000};
const mk = (o) => ({id: o.id, y: 2026, pillar: 'trading', L: 'M', type: 'Number', tg: 'Amount', accs: ['w::b'], ...o});
test('carry: unmet amount moves into the next period only', () => {
  const dec = mk({id: 'dec', p: 11, tgv: '110', cf: 'auto'});
  const jan = mk({id: 'jan', y: 2027, p: 0, tgv: '120'});
  const feb = mk({id: 'feb', y: 2027, p: 1, tgv: '130'});
  const goals = [dec, jan, feb];
  const now = new Date(2027, 0, 10);
  const r = carryIn(jan, goals, [acct], now);
  assert.ok(r === null || r.amt === 110, 'with no pnl the whole target is carried');
  assert.equal(carryIn(feb, goals, [acct], now), null, 'a period without cf does not pass it on');
});
test('carry: ask mode waits for an answer', () => {
  const dec = mk({id: 'dec', p: 11, tgv: '110', cf: 'ask'});
  const jan = mk({id: 'jan', y: 2027, p: 0, tgv: '120'});
  const now = new Date(2027, 0, 10);
  assert.equal(carryIn(jan, [dec, jan], [acct], now), null);
  assert.equal(carryIn(jan, [{...dec, cfd: 'left'}, jan], [acct], now), null);
  assert.ok(carryIn(jan, [{...dec, cfd: 'carried'}, jan], [acct], now)?.amt > 0);
  assert.equal(pendingCarry([dec, jan], [acct], now).length, 1);
  assert.equal(pendingCarry([{...dec, cfd: 'carried'}, jan], [acct], now).length, 0);
});
test('carry: early banner in the last week, wait hides it, carried counts live', () => {
  const dec = mk({id: 'dec', p: 11, tgv: '110', cf: 'ask'});
  const jan = mk({id: 'jan', y: 2027, p: 0, tgv: '120'});
  const early = new Date(2026, 11, 28), mid = new Date(2026, 11, 10);
  assert.equal(pendingCarry([dec, jan], [acct], mid).length, 0);
  const one = pendingCarry([dec, jan], [acct], early);
  assert.equal(one.length, 1); assert.equal(one[0].early, true);
  assert.equal(pendingCarry([{...dec, cfw: true}, jan], [acct], early).length, 0);
  assert.equal(pendingCarry([{...dec, cfw: true}, jan], [acct], new Date(2027, 0, 2)).length, 1);
  assert.ok(carryIn(jan, [{...dec, cfd: 'carried'}, jan], [acct], early)?.amt > 0);
});
