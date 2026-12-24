import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {findHandLogged, positionToTrade, positionTotals, realizedR, runningRow, sortInbox} from './mt5Sync.js';
import {matchBrokerTrades} from './brokerImportPlan.js';

const read = name => readFileSync(new URL(name, import.meta.url), 'utf8');
const closedInTwo = {
  ticket: '771234', symbol: 'EURUSD', side: 'BUY', open_time: '2026.12.22 08:05:11', open_price: 1.0842, volume: 0.2,
  sl0: 1.0822, tp0: 1.089, sl: 1.0835, tp: 1.089, commission_in: -0.7, closed: true,
  closes: [
    {t: '2026.12.22 09:02:40', v: 0.1, p: 1.0868, profit: 26, commission: -0.35, swap: 0},
    {t: '2026.12.22 09:31:05', v: 0.1, p: 1.089, profit: 48, commission: -0.35, swap: 0},
  ],
};

test('a position closed in two parts becomes one trade, keyed on its MT5 ticket', () => {
  const trade = positionToTrade(closedInTwo, {sessionOf: () => 'London'});
  assert.equal(trade.importKey, 'mt5-position:771234');
  assert.equal(trade.date, '2026-12-22'); assert.equal(trade.time, '08:05');
  assert.equal(trade.closeDate, '2026-12-22'); assert.equal(trade.closeTime, '09:31');
  assert.equal(trade.direction, 'BUY'); assert.equal(trade.asset, 'EURUSD');
  assert.equal(trade.exitPrice, 1.0879);
  assert.equal(trade.grossPnl, 74); assert.equal(trade.commission, 1.4); assert.equal(trade.pnl, 72.6);
  assert.equal(trade.session, 'London');
  assert.match(trade.context, /^Imported MetaTrader position #771234\nMT5 live sync · closed in 2 parts · first stop 1.0822 · target 1.0890 · 0.2 lots$/);
});

test('R uses the first stop, not a moved one', () => {
  const {exit} = positionTotals(closedInTwo);
  assert.equal(realizedR(closedInTwo, exit), 1.85);
  assert.equal(positionToTrade(closedInTwo).rr, 1.85);
  assert.equal(realizedR({...closedInTwo, sl0: 0}, exit), null);
  assert.equal(positionToTrade({...closedInTwo, sl0: 0}).rr, 0);
  const sell = {...closedInTwo, side: 'SELL', open_price: 1.09, sl0: 1.092, closes: [{t: '2026.12.22 09:00:00', v: 0.2, p: 1.086, profit: 80, commission: 0, swap: 0}]};
  assert.equal(realizedR(sell, positionTotals(sell).exit), 2);
});

test('a file import and live sync never add the same trade twice', () => {
  const fromFile = {id: 'a', date: '2026-12-22', time: '08:05', asset: 'EURUSD', direction: 'BUY', pnl: 72.6, context: 'Imported MetaTrader position #771234'};
  const {unique} = matchBrokerTrades([fromFile], [positionToTrade(closedInTwo)], null, () => false);
  assert.equal(unique.length, 0);
});

test('running trades stay off the journal until they close; open parts show what is banked', () => {
  const rows = [{link_id: 'L', ticket: '1', closed: false, history: false, state: {...closedInTwo, closed: false, closes: [closedInTwo.closes[0]]}},
    {link_id: 'L', ticket: '2', closed: true, history: false, state: closedInTwo}, {link_id: 'L', ticket: '3', closed: true, history: true, state: closedInTwo}];
  const {running, live, history} = sortInbox(rows);
  assert.equal(running.length, 1); assert.equal(live.length, 1); assert.equal(history.length, 1);
  assert.equal(positionToTrade(running[0].state), null);
  const row = runningRow(running[0]);
  assert.equal(row.volume, 0.1); assert.equal(row.partsClosed, 1); assert.equal(row.bankedSoFar, 24.95);
});

test('past trades flag a hand-logged trade with the same pair and direction within 2 minutes', () => {
  const trade = positionToTrade(closedInTwo);
  const mine = {id: 'h', asset: 'EUR/USD', direction: 'BUY', date: '2026-12-22', time: '08:06', context: ''};
  assert.equal(findHandLogged(trade, [mine])?.id, 'h');
  assert.equal(findHandLogged(trade, [{...mine, time: '08:09'}]), null);
  assert.equal(findHandLogged(trade, [{...mine, context: 'Imported MetaTrader position #9'}]), null);
});

test('security and lightness rules hold in the server pieces', () => {
  const sql = read('../supabase/mt5_sync_migration.sql');
  assert.match(sql, /key_hash text not null unique/);
  assert.match(sql, /encode\(extensions\.digest\(plain, 'sha256'\), 'hex'\)/);
  assert.doesNotMatch(sql, /grant select on public\.mt5_sync_links to authenticated/);
  assert.match(sql, /grant select \(id, user_id, workspace_id, balance_id, key_hint/);
  assert.match(sql, /pg_column_size\(state\) < 8192/);
  const fn = read('../supabase/functions/mt5-sync/index.ts');
  assert.match(fn, /\^aai_live_\[0-9a-f\]\{48\}\$/);
  assert.match(fn, /MAX_HISTORY = 100/);
  assert.doesNotMatch(fn, /from\('trades'\)/);
  const ea = read('../public/downloads/AAI_Sync.mq5');
  assert.match(ea, /TimeCurrent\(\)-g_lastPing>=120/);
  assert.match(ea, /IsWeekday\(\)/);
  // 1.12 can place a trade from its panel, but only on a click (with a confirm click by default),
  // and it never closes, changes or deletes a trade or order.
  assert.doesNotMatch(ea, /OrderSend|PositionClose|PositionModify|OrderDelete|OrderModify|TRADE_ACTION/);
  assert.equal(ea.match(/trade\.(Buy|Sell|OrderOpen)\(/g).length, 3);
  assert.equal(ea.match(/\bPlace\(\);/g).length, 1);
  assert.match(ea, /g_confirm=""; Place\(\); return;/);
  assert.match(ea, /input bool      ConfirmClicks  = true;/);
});

test('Live sync is Owners-only by default; members get it only when switched on', async () => {
  const sql = read('../supabase/mt5_sync_migration.sql');
  assert.match(sql, /add column if not exists live_sync_allowed boolean not null default false/);
  assert.match(sql, /m\.membership = 'owner'/);
  assert.match(sql, /if not public\.tj_live_sync_allowed\(\) then raise exception/);
  assert.match(sql, /grant execute on function public\.tj_live_sync_allowed_for\(uuid\) to service_role/);
  assert.match(read('../supabase/functions/mt5-sync/index.ts'), /rpc\('tj_live_sync_allowed_for', \{ who: link\.user_id \}\)[\s\S]*json\(403/);
  assert.match(read('../public/downloads/AAI_Sync.mq5'), /code==403/);
  const {normalizeAccess} = await import('./memberAccess.js');
  const base = {available: true, status: 'active', features: Object.fromEntries(['trade_logs', 'finance', 'challenge', 'case_studies', 'strategy_testing'].map(k => [k, true])), multiple_accounts_allowed: true, account_limit: null, accounts_used: 1, journal_cloud_write_allowed: true, image_upload_allowed: true};
  assert.equal(normalizeAccess(base).liveSyncAllowed, false);
  assert.equal(normalizeAccess({...base, live_sync_allowed: true}).liveSyncAllowed, true);
  const journal = read('./TradingJournal.jsx');
  assert.match(journal, /locked: !\(membership\?\.membership === 'owner' \|\| memberAccess\?\.liveSyncAllowed === true\)/);
  const ui = read('./MT5LiveSync.jsx');
  assert.match(ui, /Live sync isn’t on for your account/);
  assert.match(ui, /if \(!available \|\| locked\) return;/);
  assert.match(read('./AdminOffice.jsx'), /label="Live sync"/);
});

// ── Open positions as running trades, and the Live sync card figures ──
import {MT5_RUNNING_MARKER, mt5TradeId, mt5TicketOf, runningPositionToTrade, closingFields, withoutRunningMarker, mt5AccountFigures, mt5Money} from './mt5Sync.js';

const openSell = {ticket: '454812407', symbol: 'GBPUSD', side: 'SELL', open_time: '2026.12.24 01:27:27', open_price: 1.27506, volume: 0.01, sl0: 0, tp0: 0, sl: 0, tp: 0, commission_in: -0.04, closes: [], closed: false};

test('an open MT5 position is saved like a hand-logged running trade', () => {
  const trade = runningPositionToTrade(openSell, {sessionOf: () => 'Asia'});
  assert.equal(trade.date, '2026-12-24'); assert.equal(trade.time, '01:27');
  assert.equal(trade.asset, 'GBPUSD'); assert.equal(trade.direction, 'SELL'); assert.equal(trade.entryPrice, 1.27506);
  assert.equal(trade.exitPrice, ''); assert.equal(trade.closeDate, ''); assert.equal(trade.pnl, 0);
  assert.ok(trade.context.includes(MT5_RUNNING_MARKER));
  assert.equal(mt5TicketOf(trade), '454812407');
  assert.equal(trade.stopLossPrice, undefined, 'no stop sent when MT5 has none');
  const withStops = runningPositionToTrade({...openSell, sl: 1.278, tp: 1.27}, {});
  assert.equal(withStops.stopLossPrice, 1.278); assert.equal(withStops.takeProfitPrice, 1.27);
  assert.equal(runningPositionToTrade({...openSell, closed: true}), null);
});

test('one fixed trade id per account and ticket', async () => {
  const a = await mt5TradeId('ws-1', '454812407'), b = await mt5TradeId('ws-1', '454812407'), c = await mt5TradeId('ws-2', '454812407');
  assert.equal(a, b); assert.notEqual(a, c);
  assert.match(a, /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
});

test('closing fills only what MT5 knows and the marker comes off the note', () => {
  const fields = closingFields({...openSell, closed: true, closes: [{t: '2026.12.24 03:10:00', v: 0.01, p: 1.27306, profit: 2, commission: -0.04, swap: 0}]});
  assert.deepEqual(Object.keys(fields).sort(), ['closeDate', 'closeTime', 'commission', 'entryPrice', 'exitPrice', 'grossPnl', 'pnl', 'realizedRr', 'rr', 'stopLossPrice', 'swap', 'takeProfitPrice'].sort());
  assert.equal(fields.closeDate, '2026-12-24'); assert.equal(fields.closeTime, '03:10'); assert.equal(fields.pnl, 1.92);
  assert.equal(withoutRunningMarker(`Imported MetaTrader position #1\nMT5 live sync · 0.01 lots ${MT5_RUNNING_MARKER}\nMy note`), 'Imported MetaTrader position #1\nMT5 live sync · 0.01 lots\nMy note');
});

test('Live sync card: balance, equity, floating and the Demo / Live tag', () => {
  const demo = mt5AccountFigures({account_balance: '200.00', account_equity: '198.40', account_currency: 'USD', account_server: 'Pepperstone-Demo', account_at: '2026-12-23T23:23:33Z'});
  assert.equal(demo.tag, 'Demo'); assert.equal(demo.floating, -1.6); assert.equal(demo.tone, 'is-down');
  assert.equal(mt5Money(demo.balance, demo.currency), '$200.00');
  assert.equal(mt5AccountFigures({account_balance: 50, account_equity: 50, account_server: 'ICMarkets-Live07'}).tag, 'Live');
  assert.equal(mt5AccountFigures({account_balance: 50, account_equity: 50.004}).floating, 0);
  const empty = mt5AccountFigures({});
  assert.equal(empty.tag, null); assert.equal(mt5Money(empty.balance), '—'); assert.equal(mt5Money(empty.floating), '—');
});

test('the running strip is gone from Trade Logs; the trade itself is the running item', () => {
  const app = read('./TradingJournal.jsx');
  assert.doesNotMatch(app, /MT5RunningStrip/);
  assert.match(app, /createMt5RunningTrade\(user\.id, account\.id, id, draft\)/);
  assert.match(app, /closeMt5Trade\(known\.id, fields, MT5_RUNNING_MARKER\)/);
});

test('past closed positions the EA sends again close a trade that is still running', () => {
  const app = readFileSync(new URL('./TradingJournal.jsx', import.meta.url), 'utf8');
  assert.match(app, /readMt5Inbox\(account\.id, \{ history: true \}\)/);
  assert.match(app, /if \(known && isRunningTrade\(known\)\) \{ await closeRunning\(row, known\); continue; \}/);
  assert.match(app, /await fillMt5Levels\(known\.id, fields\)/);
});

test('a closed MT5 position carries its stop and target, and the close fills them in', () => {
  const state = { ticket: 454812407, closed: true, symbol: 'gbpusd', side: 'SELL', volume: 0.01, open_time: '2026.12.24 01:27:27', open_price: 1.27506, sl0: 1.27678, tp0: 1.27305, closes: [{ t: '2026.12.24 08:50:34', v: 0.01, p: 1.27678, profit: -1.72, commission: -0.08, swap: 0 }] };
  const fields = closingFields(state);
  assert.equal(fields.stopLossPrice, 1.27678);
  assert.equal(fields.takeProfitPrice, 1.27305);
  assert.equal(fields.entryPrice, 1.27506);
});
