// Pips for a trade: its stop, target and result in pips.
// Trades logged in pips use what was typed (the result from R × stop when no exit pips were saved).
// Trades logged with prices are worked out from the prices with the instrument's pip size.
import { pipUnit } from './positionSizing.js';
import { normalizeInstrument } from './instrumentCatalog.js';

const num = (value) => (value === '' || value == null || !Number.isFinite(Number(value)) ? null : Number(value));
const one = (value) => (value == null ? null : Math.round(value * 10) / 10);

export function tradePips(trade, isRunning = () => false) {
  if (!trade || isRunning(trade)) return null;
  if (trade.calculationMethod === 'pips') {
    const stop = num(trade.stopLossPips), target = num(trade.takeProfitPips);
    let result = num(trade.exitPips);
    const r = num(trade.rr);
    if (result == null && r != null && stop) result = r * stop;
    return result == null ? null : { result: one(result), stop: one(stop), target: one(target) };
  }
  const unit = pipUnit(trade.asset);
  const entry = num(trade.entryPrice), exit = num(trade.exitPrice);
  if (!unit || entry == null || exit == null) return null;
  const sell = trade.direction === 'SELL';
  const stopPrice = num(trade.stopLossPrice), targetPrice = num(trade.takeProfitPrice);
  return {
    result: one((sell ? entry - exit : exit - entry) / unit),
    stop: stopPrice == null ? null : one(Math.abs(entry - stopPrice) / unit),
    target: targetPrice == null ? null : one(Math.abs(targetPrice - entry) / unit),
  };
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// Everything the Analytics "Pips" section shows, from the closed trades that have pips.
export function pipsSummary(trades = [], isRunning = () => false) {
  const rows = trades.map((trade) => ({ trade, pips: tradePips(trade, isRunning) })).filter((row) => row.pips);
  const wins = rows.filter((row) => row.pips.result > 0), losses = rows.filter((row) => row.pips.result < 0);
  const sum = (list) => one(list.reduce((total, row) => total + row.pips.result, 0));
  const planned = wins.filter((row) => row.pips.target > 0);
  const plannedPips = planned.reduce((total, row) => total + row.pips.target, 0);
  const caughtPips = planned.reduce((total, row) => total + Math.min(row.pips.result, row.pips.target), 0);
  const group = (keyOf) => {
    const map = new Map();
    rows.forEach((row) => { const key = keyOf(row.trade); if (!key) return; const item = map.get(key) || { key, pips: 0, trades: 0 }; item.pips += row.pips.result; item.trades += 1; map.set(key, item); });
    return [...map.values()].map((item) => ({ ...item, pips: one(item.pips) }));
  };
  const monthKey = (trade) => String(trade.closeDate || trade.date || '').slice(0, 7);
  const months = group(monthKey).sort((a, b) => a.key.localeCompare(b.key)).slice(-6)
    .map((item) => ({ ...item, label: MONTHS[Number(item.key.slice(5, 7)) - 1] || item.key }));
  return {
    count: rows.length,
    total: sum(rows),
    wins: wins.length, avgWin: wins.length ? one(sum(wins) / wins.length) : null,
    losses: losses.length, avgLoss: losses.length ? one(sum(losses) / losses.length) : null,
    caught: plannedPips > 0 ? Math.round(caughtPips / plannedPips * 100) : null,
    months,
    sessions: group((trade) => trade.entrySession || trade.session || '').sort((a, b) => b.pips - a.pips),
    instruments: group((trade) => (trade.asset ? normalizeInstrument(trade.asset) : '')).sort((a, b) => b.pips - a.pips),
  };
}
