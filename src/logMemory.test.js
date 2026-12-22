import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {lastMarkupMemory, lastTradeMemory} from './logMemory.js';

const read = name => readFileSync(new URL(name, import.meta.url), 'utf8');

test('a new trade remembers the last trade’s pair and direction, plus recent pairs', () => {
  const trades = [
    {date: '2026-12-10', time: '09:00', asset: 'GBPUSD', direction: 'BUY'},
    {date: '2026-12-11', time: '22:12', asset: 'XAUUSD', direction: 'SELL'},
    {date: '2026-12-11', time: '08:00', asset: 'EURUSD', direction: 'BUY'},
    {date: '2026-12-09', time: '10:00', asset: 'xauusd', direction: 'BUY'},
    {date: '2026-12-01', time: '10:00', asset: 'USDJPY', direction: 'SELL'},
    {date: '2026-11-01', time: '10:00', asset: 'AUDUSD', direction: 'BUY'},
  ];
  assert.deepEqual(lastTradeMemory(trades), {asset: 'XAUUSD', direction: 'SELL', recent: ['XAUUSD', 'EURUSD', 'GBPUSD', 'USDJPY']});
  assert.deepEqual(lastTradeMemory([]), {asset: '', direction: '', recent: []});
});

test('a new markup remembers the last markup’s pair and bias', () => {
  const markups = [{date: '2026-12-21', time: '07:00', instrument: 'EURUSD', bias: 'Bullish'}, {date: '2026-12-22', time: '06:30', instrument: 'XAUUSD', bias: 'Bearish'}];
  assert.deepEqual(lastMarkupMemory(markups), {instrument: 'XAUUSD', bias: 'Bearish', recent: ['XAUUSD', 'EURUSD']});
});

test('only new journal logs use the memory; editing and backtests never do', () => {
  const journal = read('./TradingJournal.jsx');
  assert.match(journal, /useState\(\(\) => !editing && !draft && !backtest \? lastTradeMemory\(account\?\.trades\)/);
  assert.match(journal, /const pairMemory = !editing && !backtest \?/);
  assert.match(journal, /useState\(\(\) => !editing && !draft \? lastMarkupMemory\(markups\)/);
  assert.match(journal, /instruments:knownInstruments, markups, onClose/);
  assert.match(read('./MobileMarkups.jsx'), /\{pairMemory\}<\/Field>/);
});
