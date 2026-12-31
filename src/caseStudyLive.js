// Live trades next to a case study's backtest. Live trades are the study's linked
// journal trades; each is measured in its own R so accounts of any size compare.
// Group tags (the backtest's own columns, e.g. Phase) are kept in the study's
// backtest as liveTags: { [tradeId]: { [columnId]: value } }.

import { backtestStats, normaliseLiveTags } from './caseStudyBacktest.js';
export { normaliseLiveTags };

export const LIVE_TARGET = 30;
const text = (value) => (value === null || value === undefined ? '' : String(value)).trim();
const words = (value) => text(value).toLowerCase().split(/[^a-z0-9/+]+/).filter(Boolean);

// The values a column takes in the backtest, most used first.
export function columnValues(backtest, columnId) {
  const counts = new Map();
  for (const trade of backtest?.trades || []) {
    const value = text(trade.fields?.[columnId]);
    if (value) counts.set(value, (counts.get(value) || 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([value]) => value);
}

// A trade's own fields can fill a tag when one backtest value appears in them as a whole word,
// e.g. entry type "Pro Trend" gives Trend "Pro". Single letters are never guessed.
export function guessTag(trade, values) {
  const source = new Set([...words(trade?.entryType), ...words(trade?.entrySession || trade?.session), ...words(trade?.asset)]);
  const hits = values.filter((value) => value.length >= 2 && words(value).length && words(value).every((word) => source.has(word)));
  return hits.length === 1 ? hits[0] : '';
}

const closedR = (trade) => {
  if (!trade) return undefined;
  if (/\[aaicorefx-running-trade\]/i.test(trade.context || '')) return undefined;
  const value = Number(trade.rr ?? trade.realizedRr);
  return Number.isFinite(value) ? value : undefined;
};

// Journal trades in the backtest's trade shape, oldest first, with tags (saved or guessed).
export function liveBacktestTrades(trades, backtest) {
  const columns = (backtest?.columns || []).filter((column) => column.group);
  const tags = normaliseLiveTags(backtest?.liveTags, backtest?.columns || []);
  const values = Object.fromEntries(columns.map((column) => [column.id, columnValues(backtest, column.id)]));
  return (Array.isArray(trades) ? trades : [])
    .map((trade) => {
      const fields = {}, guessed = {};
      for (const column of columns) {
        const saved = tags[trade.id]?.[column.id];
        if (saved) fields[column.id] = saved;
        else { const guess = guessTag(trade, values[column.id]); if (guess) { fields[column.id] = guess; guessed[column.id] = true; } }
      }
      return { id: trade.id, opened: `${trade.date || ''} ${trade.time || ''}`.trim(), date: trade.date || '', asset: trade.asset || '', side: /sell|short/i.test(trade.direction || '') ? 'Sell' : 'Buy', r: closedR(trade), fields, guessed };
    })
    .sort((a, b) => a.opened.localeCompare(b.opened));
}

// One plain sentence on how live compares so far. Describes; never advises.
export function liveVerdict(backtestStatsValue, liveStatsValue) {
  const live = liveStatsValue, bt = backtestStatsValue;
  if (!live.count) return 'No closed live trades yet. Link trades in the Links tab to compare them with the backtest.';
  const r = (value) => `${value > 0 ? '+' : value < 0 ? '−' : ''}${Math.abs(value).toFixed(2)}R`;
  const pct = (value) => `${Math.round(value * 100)}%`;
  const sign = live.average > 0 ? `Live is positive (${r(live.average)} a trade)` : live.average < 0 ? `Live is negative (${r(live.average)} a trade)` : 'Live is flat so far';
  const gap = live.winRate < bt.winRate - 0.05 ? ` and wins less often than the backtest (${pct(live.winRate)} vs ${pct(bt.winRate)})`
    : live.winRate > bt.winRate + 0.05 ? ` and wins more often than the backtest (${pct(live.winRate)} vs ${pct(bt.winRate)})`
    : ` and wins about as often as the backtest (${pct(live.winRate)} vs ${pct(bt.winRate)})`;
  const early = live.count < LIVE_TARGET ? ` With ${live.count} live trade${live.count === 1 ? '' : 's'} it's too early to call; the comparison firms up around ${LIVE_TARGET}.` : '';
  return `${sign}${gap}.${early}`;
}

export function liveGroups(backtest, liveTrades, columnId) {
  const values = columnValues(backtest, columnId);
  const live = liveTrades.filter((trade) => typeof trade.r === 'number');
  const rows = values.map((value) => ({
    value,
    backtest: backtestStats((backtest?.trades || []).filter((trade) => text(trade.fields?.[columnId]) === value)),
    live: backtestStats(live.filter((trade) => trade.fields[columnId] === value)),
  }));
  const unset = live.filter((trade) => !trade.fields[columnId] || !values.includes(trade.fields[columnId])).length;
  return { rows, unset };
}
