import test from 'node:test';
import assert from 'node:assert/strict';
import {collectSavings} from './goalsSavings.js';
import {savingsAuto} from './goalsModel.js';

test('reads savings accounts, the saved balance and the profit share events from a journal', () => {
  const account = {
    id: 'w1', name: 'Main', baseCurrency: 'GHS', balance: 1000,
    savingsAccounts: [{id: 's1', name: 'Business fund', target: 4000, allocationPct: 20}],
    financeMovements: [{id: 'm1', type: 'transfer', savingsAccountId: 's1', date: '2026-12-10', amount: 150}],
    trades: [{id: 't1', closeDate: '2026-12-02', date: '2026-12-02', pnl: 1000, status: 'closed'}, {id: 't2', date: '2026-12-03', pnl: 500, status: 'open'}],
  };
  const list = collectSavings([account, {id: 'w2', name: 'Empty'}, null]);
  assert.equal(list.length, 1);
  assert.equal(list[0].name, 'Business fund');
  assert.equal(list[0].currency, 'GHS');
  assert.equal(list[0].target, 4000);
  assert.equal(list[0].rate, 20);
  assert.equal(list[0].profits.length, 1);
  assert.equal(list[0].transfers.length, 1);
  const share = savingsAuto({sav: 's1', sm: 'share', y: 2026, L: 'M', p: 11}, list);
  assert.equal(share.target, 200);
  assert.equal(share.actual, 150);
  assert.equal(share.pct, 75);
});
