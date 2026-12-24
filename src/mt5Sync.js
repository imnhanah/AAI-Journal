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
  // The stop and target the trade was placed with (first stop first, as R uses it), as prices.
  const sl = n(state.sl0) || n(state.sl) || null, tp = n(state.tp0) || n(state.tp) || null;
  const session = sessionOf(time, date);
  return {
    id: `mt5-${state.ticket}`, importKey: `mt5-position:${state.ticket}`,
    date, time, closeDate: day(t.lastClose), closeTime: clock(t.lastClose),
    asset: String(state.symbol || '').toUpperCase(), direction: state.side === 'SELL' ? 'SELL' : 'BUY',
    entryPrice: n(state.open_price), exitPrice: t.exit === null ? '' : round(t.exit, Math.min(digits, 5)),
    ...(sl || tp ? { calculationMethod: 'price', stopLossPrice: sl ?? '', takeProfitPrice: tp ?? '' } : {}),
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

// ── Open positions as running trades ────────────────────────────────────────────
// An open MT5 position is saved exactly like a trade logged by hand with no exit yet:
// no close date or time, no exit price, P&L 0 and the journal's running marker on the note.
// The ticket line ("Imported MetaTrader position #…") is the link the broker import already
// uses, so the same row is filled in when the position closes and is never added twice.
export const MT5_RUNNING_MARKER = '[aaicorefx-running-trade]';
const TICKET_LINE = /Imported MetaTrader position #(\d{1,20})(?!\d)/;
export const mt5TicketOf = (trade) => String(trade?.context || '').match(TICKET_LINE)?.[1] || null;
export const withoutRunningMarker = (context) => String(context || '').replace(MT5_RUNNING_MARKER, '').replace(/[ \t]+$/gm, '').trim();

// One id per workspace and ticket, so two tabs (or a retry) can never insert the trade twice.
export async function mt5TradeId(workspaceId, ticket) {
  const bytes = new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(`aai-mt5:${workspaceId}:${ticket}`)));
  const hex = [...bytes.slice(0, 16)].map((b) => b.toString(16).padStart(2, '0')).join('');
  const variant = ((parseInt(hex[16], 16) & 0x3) | 0x8).toString(16);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-5${hex.slice(13, 16)}-${variant}${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

// What MT5 knows about an open position, shaped like a manual running trade.
export function runningPositionToTrade(state, { sessionOf = () => '' } = {}) {
  if (!state?.ticket || state.closed) return null;
  const date = day(state.open_time), time = clock(state.open_time);
  const digits = String(state.open_price).split('.')[1]?.length || 5;
  const fmt = (v) => (v ? Number(v).toFixed(Math.min(digits, 5)) : null);
  const sl = n(state.sl) || n(state.sl0) || null, tp = n(state.tp) || n(state.tp0) || null;
  const facts = [MT5_LIVE_TAG, fmt(state.sl0) ? `first stop ${fmt(state.sl0)}` : null, fmt(state.tp0) ? `target ${fmt(state.tp0)}` : null, n(state.volume) ? `${n(state.volume)} lots` : null].filter(Boolean).join(' · ');
  const session = sessionOf(time, date);
  return {
    importKey: `mt5-position:${state.ticket}`, date, time, closeDate: '', closeTime: '',
    asset: String(state.symbol || '').toUpperCase(), direction: state.side === 'SELL' ? 'SELL' : 'BUY',
    entryPrice: n(state.open_price), exitPrice: '',
    ...(sl || tp ? { calculationMethod: 'price', stopLossPrice: sl ?? '', takeProfitPrice: tp ?? '' } : {}),
    grossPnl: 0, commission: 0, swap: 0, pnl: 0, rr: null, realizedRr: null,
    session, entrySession: session, rating: 0, types: [], confluence: [], mistakes: [], screenshots: [],
    context: `Imported MetaTrader position #${state.ticket}\n${facts} ${MT5_RUNNING_MARKER}`,
  };
}

// The parts MT5 fills in when the position closes. Everything else on the trade stays as it is.
export function closingFields(state) {
  const closed = positionToTrade(state);
  if (!closed) return null;
  const { entryPrice, exitPrice, closeDate, closeTime, grossPnl, commission, swap, pnl, rr, realizedRr, stopLossPrice, takeProfitPrice } = closed;
  return { entryPrice, exitPrice, closeDate, closeTime, grossPnl, commission, swap, pnl, rr, realizedRr, stopLossPrice, takeProfitPrice };
}

// ── Live sync card: what the EA last read from the MT5 account ─────────────────────
const numOrNull = (value) => (value === null || value === undefined || value === '' ? null : (Number.isFinite(Number(value)) ? Number(value) : null));
// Money as MT5 reports it: the account's currency symbol and 2 decimals.
export function mt5Money(value, currency = 'USD') {
  const n = numOrNull(value);
  if (n === null) return '—';
  try { return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency || 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n); }
  catch { return `${n < 0 ? '-' : ''}${Math.abs(n).toFixed(2)}`; }
}
// What the EA last read from the MT5 account: balance, equity, floating P/L and a Demo / Live tag.
export function mt5AccountFigures(link) {
  const balance = numOrNull(link?.account_balance), equity = numOrNull(link?.account_equity);
  const floating = balance !== null && equity !== null ? (Math.round((equity - balance) * 100) / 100 || 0) : null;
  const server = String(link?.account_server || '').trim();
  return {
    balance, equity, floating, server, currency: String(link?.account_currency || '').trim().toUpperCase(),
    tag: balance === null ? null : /demo/i.test(server) ? 'Demo' : 'Live',
    tone: floating === null || floating === 0 ? 'is-flat' : floating > 0 ? 'is-up' : 'is-down',
    readAt: link?.account_at || null,
  };
}
