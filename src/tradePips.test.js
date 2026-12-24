import test from 'node:test';
import assert from 'node:assert/strict';
import { tradePips, pipsSummary } from './tradePips.js';

test('a trade logged with prices: stop, target and result in pips from the prices', () => {
  const sell = { asset: 'GBPUSD', direction: 'SELL', calculationMethod: 'price', entryPrice: 1.27506, exitPrice: 1.27678, stopLossPrice: 1.27678, takeProfitPrice: 1.27305 };
  assert.deepEqual(tradePips(sell), { result: -17.2, stop: 17.2, target: 20.1 });
  assert.equal(tradePips({ asset: 'XAU/USD', direction: 'BUY', entryPrice: 2000, exitPrice: 2001.5 }).result, 150);
  assert.equal(tradePips({ asset: 'USDJPY', direction: 'BUY', entryPrice: 150, exitPrice: 150.25 }).result, 25);
});

test('a trade logged in pips: what was typed, the result from R × stop', () => {
  assert.deepEqual(tradePips({ calculationMethod: 'pips', stopLossPips: '13', takeProfitPips: '44', rr: '3.38' }), { result: 43.9, stop: 13, target: 44 });
  assert.equal(tradePips({ calculationMethod: 'pips', stopLossPips: '10', rr: '-1' }).result, -10);
});

test('running trades and trades without pips are left out', () => {
  assert.equal(tradePips({ asset: 'GBPUSD', entryPrice: 1.2, exitPrice: 1.21 }, () => true), null);
  assert.equal(tradePips({ asset: 'GBPUSD', entryPrice: 1.2 }), null);
  assert.equal(tradePips({ calculationMethod: 'pips', stopLossPips: '' }), null);
});

test('the summary adds up pips by month, session and instrument', () => {
  const trades = [
    { calculationMethod: 'pips', stopLossPips: 10, takeProfitPips: 30, rr: 3, closeDate: '2026-10-07', entrySession: 'NYC AM', asset: 'EUR/USD' },
    { calculationMethod: 'pips', stopLossPips: 10, takeProfitPips: 30, rr: -1, closeDate: '2026-11-08', entrySession: 'London', asset: 'EUR/USD' },
    { asset: 'GBPUSD', direction: 'SELL', entryPrice: 1.27506, exitPrice: 1.27678, stopLossPrice: 1.27678, takeProfitPrice: 1.27305, closeDate: '2026-12-24', entrySession: 'Tokyo' },
  ];
  const s = pipsSummary(trades);
  assert.equal(s.count, 3); assert.equal(s.total, 2.8);
  assert.equal(s.avgWin, 30); assert.equal(s.avgLoss, -13.6); assert.equal(s.caught, 100);
  assert.deepEqual(s.months.map((m) => [m.label, m.pips]), [['Oct', 30], ['Nov', -10], ['Dec', -17.2]]);
  assert.equal(s.sessions[0].key, 'NYC AM');
});
