import test from 'node:test';
import assert from 'node:assert/strict';
import {stackedExposure, currencyExposure} from './stackedExposure.js';

const t = (date, direction, pnl, asset = 'EUR/USD') => ({date, direction, pnl, asset});

test('separates single-trade days from same-direction stacked days and mixed days', () => {
  const result = stackedExposure([
    t('2026-11-01', 'BUY', 100),
    t('2026-11-02', 'SELL', 50),
    t('2026-11-03', 'BUY', 30), t('2026-11-03', 'BUY', -10),
    t('2026-11-04', 'BUY', 5), t('2026-11-04', 'SELL', 5),
    t('2026-11-05', 'SELL', -40), t('2026-11-05', 'SELL', -20), t('2026-11-05', 'SELL', 10),
  ]);
  assert.deepEqual([result.singles.days, result.singles.pnl, result.singles.avg], [2, 150, 75]);
  assert.deepEqual([result.stacked.days, result.stacked.trades, result.stacked.pnl], [2, 5, -30]);
  assert.equal(result.mixed.days, 1);
  assert.deepEqual(result.worst, {date: '2026-11-05', dirs: 'SSS', pnl: -50});
  assert.equal(result.enough, false);
  assert.equal(result.title, 'Not enough days to compare yet');
});

test('compares once there are enough days on both sides', () => {
  const trades = [];
  for (let i = 1; i <= 3; i++) trades.push(t(`2026-10-0${i}`, 'BUY', 100));
  for (let i = 4; i <= 6; i++) trades.push(t(`2026-10-0${i}`, 'BUY', 5), t(`2026-10-0${i}`, 'BUY', 5));
  const result = stackedExposure(trades);
  assert.equal(result.enough, true);
  assert.equal(result.title, 'Your single-trade days made more per trade');
  assert.equal(stackedExposure([]).title, 'No stacked days');
  assert.equal(stackedExposure(undefined).stacked.days, 0);
});

test('currency exposure stays hidden for a single pair', () => {
  assert.equal(currencyExposure([t('2026-11-01', 'BUY', 1), t('2026-11-02', 'SELL', 1)]).show, false);
});

test('currency exposure flags two pairs betting against the same currency', () => {
  const result = currencyExposure([
    t('2026-11-02', 'BUY', 0, 'EUR/USD'),
    t('2026-11-02', 'BUY', 0, 'XAUUSD'),
  ]);
  assert.equal(result.show, true);
  assert.equal(result.basis, 'last day');
  assert.deepEqual(result.rows[0], {code: 'USD', net: -2});
  assert.deepEqual(result.alert, {code: 'USD', side: 'short', pairs: ['EUR/USD', 'XAU/USD']});
  const open = currencyExposure([t('2026-11-02', 'BUY', 0, 'EUR/USD'), t('2026-11-03', 'SELL', 0, 'XAUUSD')], (trade) => trade.date === '2026-11-03');
  assert.equal(open.basis, 'open');
  assert.equal(open.alert, null);
});
