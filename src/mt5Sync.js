// MT5 live sync: turns the EA's position snapshots into journal trades shaped exactly like the
// MetaTrader file import (same ticket key), so a trade can never be added twice.
// Pure functions only — no network, no storage.

export const MT5_LIVE_TAG = 'MT5 live sync';
const n = (value) => { const x = Number(value); return Number.isFinite(x) ? x : null; };
const round = (value, places = 2) => Math.round(value * 10 ** places) / 10 ** places;
const day = (t) => String(t || '').slice(0, 10).replace(/\./g, '-');
const clock = (t) => String(t || '').slice(11, 16);

// Parts closed, the volume-weighted exit price and the money totals.
export function positionTotals(state) {
  const closes = Array.isArray(state?.closes) ? state.closes : [];
  const volume = closes.reduce((sum, c) => sum + (n(c.v) || 0), 0);
  const exit = volume ? closes.reduce((sum, c) => sum + (n(c.p) || 0) * (n(c.v) || 0), 0) / volume : null;
  const gross = closes.reduce((sum, c) => sum + (n(c.profit) || 0), 0);
  const rawCommission = (n(state?.commission_in) || 0) + closes.reduce((sum, c) => sum + (n(c.commission) || 0), 0);
  const rawSwap = closes.reduce((sum, c) => sum + (n(c.swap) || 0), 0);
  const last = closes.reduce((latest, c) => (String(c.t) > String(latest || '') ? c.t : latest), '');
  return { parts: closes.length, volume, exit, gross: round(gross), rawCommission: round(rawCommission), rawSwap: round(rawSwap), net: round(gross + rawCommission + rawSwap), lastClose: last };
}

// R from the first stop: how far price went in your favour, divided by your first risk.
export function realizedR(state, exit) {
  const entry = n(state?.open_price), stop = n(state?.sl0);
  if (entry === null || exit === null || !stop || stop <= 0) return null;
  const risk = state.side === 'SELL' ? stop - entry : entry - stop;
  if (!(risk > 0)) return null;
  const move = state.side === 'SELL' ? entry - exit : exit - entry;
  return round(move / risk, 2);
}

// A closed position → the same trade shape the MetaTrader file import produces.
export function positionToTrade(state, { sessionOf = () => '' } = {}) {
  if (!state?.ticket || !state.closed) return null;
  const t = positionTotals(state);
  const date = day(state.open_time), time = clock(state.open_time);
  const r = realizedR(state, t.exit);
  const digits = String(state.open_price).split('.')[1]?.length || 5;
  const fmt = (v) => (v ? Number(v).toFixed(Math.min(digits, 5)) : null);
  const facts = [
    `${MT5_LIVE_TAG}`,
    t.parts > 1 ? `closed in ${t.parts} parts` : null,
    fmt(state.sl0) ? `first stop ${fmt(state.sl0)}` : null,
    fmt(state.tp0) ? `target ${fmt(state.tp0)}` : null,
    n(state.volume) ? `${n(state.volume)} lots` : null,
  ].filter(Boolean).join(' · ');
  const session = sessionOf(time, date);
  return {
    id: `mt5-${state.ticket}`, importKey: `mt5-position:${state.ticket}`,
    date, time, closeDate: day(t.lastClose), closeTime: clock(t.lastClose),
    asset: String(state.symbol || '').toUpperCase(), direction: state.side === 'SELL' ? 'SELL' : 'BUY',
    entryPrice: n(state.open_price), exitPrice: t.exit === null ? '' : round(t.exit, Math.min(digits, 5)),
    grossPnl: t.gross, commission: Math.abs(t.rawCommission), swap: Math.abs(t.rawSwap), pnl: t.net,
    rr: r ?? (t.net < 0 ? -1 : 0), realizedRr: r,
    session, entrySession: session, rating: 0, types: [], confluence: [], mistakes: [], screenshots: [],
    context: `Imported MetaTrader position #${state.ticket}\n${facts}`,
  };
}

// A running position → a light row for Trade Logs (not saved until it closes).
export function runningRow(row) {
  const s = row?.state || {};
  const t = positionTotals(s);
  return {
    key: `${row.link_id}:${row.ticket}`, ticket: row.ticket, balanceId: row.balance_id || null,
    asset: String(s.symbol || '').toUpperCase(), direction: s.side === 'SELL' ? 'SELL' : 'BUY',
    date: day(s.open_time), time: clock(s.open_time), entry: n(s.open_price),
    volume: round((n(s.volume) || 0) - t.volume, 2), sl: n(s.sl) || null, tp: n(s.tp) || null,
    partsClosed: t.parts, bankedSoFar: t.parts ? t.net : null,
  };
}

// Inbox rows split by what the journal does with them.
export function sortInbox(rows = []) {
  const running = [], live = [], history = [];
  for (const row of rows) {
    if (!row?.state) continue;
    if (row.history) history.push(row);
    else if (row.closed) live.push(row);
    else running.push(row);
  }
  return { running, live, history };
}

const minutes = (date, time) => { const ms = Date.parse(`${date}T${time || '00:00'}:00Z`); return Number.isFinite(ms) ? ms / 60000 : null; };
const hasTicket = (trade) => /Imported (?:MetaTrader|cTrader) position #/i.test(trade?.context || '');

// A hand-logged trade (no broker ticket) with the same pair and direction, opened within 2 minutes.
export function findHandLogged(trade, existing = []) {
  const at = minutes(trade.date, trade.time);
  if (at === null) return null;
  return existing.find((item) => !hasTicket(item)
    && String(item.asset || '').replace(/[^A-Z0-9]/gi, '').toUpperCase() === String(trade.asset || '').replace(/[^A-Z0-9]/gi, '').toUpperCase()
    && String(item.direction || '').toUpperCase() === trade.direction
    && Math.abs((minutes(item.date, item.time) ?? Infinity) - at) <= 2) || null;
}
