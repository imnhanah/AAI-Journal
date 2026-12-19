import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { OVERDUE_TRADING_DAYS, tradeDayKey, tradeNotices, tradesToReview, tradingDaysBetween } from './tradeNotices.js';

const running = trade => trade.pnl === null;
// Mon 1 Dec 2026. The routine day starts at the Tokyo open (00:00 UTC), so noon UTC sits inside each day.
const at = day => new Date(`${day}T12:00:00Z`);
const trade = (id, date, extra = {}) => ({ id, asset: `PAIR${id}`, date, time: '10:00', pnl: 50, ...extra });
const kinds = list => list.map(notice => notice.kind);

test('trading days skip the weekend', () => {
  assert.equal(tradingDaysBetween('2026-12-01', '2026-12-01'), 0);
  assert.equal(tradingDaysBetween('2026-12-01', '2026-12-02'), 1);
  assert.equal(tradingDaysBetween('2026-12-04', '2026-12-05'), 0);
  assert.equal(tradingDaysBetween('2026-12-04', '2026-12-07'), 1);
  assert.equal(tradingDaysBetween('2026-11-30', '2026-12-14'), 10);
  assert.equal(OVERDUE_TRADING_DAYS, 3);
});

test('nothing is raised on the day the trade is logged', () => {
  const list = tradeNotices({ workspaceId: 'w', trades: [trade(1, '2026-12-01', { pnl: null }), trade(2, '2026-12-01')], isRunning: running, now: at('2026-12-01') });
  assert.deepEqual(kinds(list), ['over']);
  assert.equal(list[0].count, 0);
});

test('the next trading day flags a running trade and an unreviewed trade', () => {
  const list = tradeNotices({ workspaceId: 'w', trades: [trade(1, '2026-12-01', { pnl: null }), trade(2, '2026-12-01'), trade(3, '2026-12-01')], reviews: [{ tradeId: 3 }], isRunning: running, now: at('2026-12-02') });
  const inc = list.find(notice => notice.kind === 'inc'), rev = list.find(notice => notice.kind === 'rev');
  assert.equal(inc.key, 'inc:w:1'); assert.equal(inc.to, 'trade:1'); assert.equal(inc.urgent, true);
  assert.equal(rev.key, 'rev:w:2'); assert.equal(rev.to, 'review:2');
  assert.equal(list.filter(notice => notice.kind === 'rev').length, 1);
});

test('a Friday trade waits for Monday, not Saturday', () => {
  assert.deepEqual(kinds(tradeNotices({ workspaceId: 'w', trades: [trade(1, '2026-12-04', { pnl: null })], isRunning: running, now: at('2026-12-05') })), ['over']);
  assert.deepEqual(kinds(tradeNotices({ workspaceId: 'w', trades: [trade(1, '2026-12-04', { pnl: null })], isRunning: running, now: at('2026-12-07') })), ['inc', 'over']);
});

test('three trading days without a review roll into one counted summary that opens the review page', () => {
  const trades = [trade(1, '2026-12-01'), trade(2, '2026-12-02'), trade(3, '2026-12-03')];
  const thu = tradeNotices({ workspaceId: 'w', trades, isRunning: running, now: at('2026-12-04') });
  const over = thu.find(notice => notice.kind === 'over');
  assert.equal(over.count, 1); assert.equal(over.replace, true); assert.equal(over.to, 'review'); assert.equal(over.key, 'over:w');
  const mon = tradeNotices({ workspaceId: 'w', trades, isRunning: running, now: at('2026-12-07') });
  assert.equal(mon.find(notice => notice.kind === 'over').count, 2);
  assert.equal(mon.filter(notice => notice.kind === 'rev').length, 1);
});

test('the review window lists closed, unreviewed trades oldest first', () => {
  const list = tradesToReview({ trades: [trade(2, '2026-12-03'), trade(1, '2026-12-01'), trade(3, '2026-12-02', { pnl: null }), trade(4, '2026-12-02')], reviews: [{ tradeId: 4 }], isRunning: running });
  assert.deepEqual(list.map(item => item.id), [1, 2]);
});

test('a trade without a usable date is ignored', () => {
  assert.equal(tradeDayKey({ date: 'soon' }), null);
  assert.deepEqual(kinds(tradeNotices({ workspaceId: 'w', trades: [{ id: 1, date: '', pnl: null }], isRunning: running, now: at('2026-12-09') })), ['over']);
});

test('the bell gives every alert its own fixed colour and opens trades and reviews', () => {
  const tokens = readFileSync(new URL('./themeTokens.css', import.meta.url), 'utf8');
  const css = readFileSync(new URL('./memberAccess.css', import.meta.url), 'utf8');
  const bell = readFileSync(new URL('./MemberBell.jsx', import.meta.url), 'utf8');
  const journal = (readFileSync(new URL('./TradingJournal.jsx', import.meta.url), 'utf8')+'\n'+readFileSync(new URL('./DesktopPages.jsx', import.meta.url), 'utf8'));
  for (const name of ['guard', 'news-high', 'news-medium', 'news-low', 'claim', 'fail', 'savings', 'goal', 'week', 'admin', 'incomplete', 'review', 'overdue']) assert.match(tokens, new RegExp(`--notice-${name}: #[0-9a-f]{6};`));
  assert.match(css, /\[data-kind="inc"\]\{--nb:var\(--notice-incomplete\)\}/);
  assert.match(css, /\[data-kind="over"\]\{--nb:var\(--notice-overdue\)\}/);
  assert.match(css, /\[data-kind="missed"\]\[data-impact="high"\]\{--nb:var\(--notice-news-high\)\}/);
  assert.doesNotMatch(css, /\[data-kind[^{]*\{--nb:var\(--tj-/);
  assert.match(bell, /data-impact=\{row\.impact\}/);
  assert.match(bell, /mergeCountNotice\(itemsRef\.current, notice\)/);
  assert.match(journal, /setNoticeFocus\(\{ page: 'tradelog', id, edit: true, n: Date\.now\(\) \}\)/);
  assert.match(journal, /if \(!loaded \|\| loadError \|\| !account \|\| account\.isPlaceholder\) return undefined;/);
  assert.match(journal, /kind: 'week', quiet: true, title: 'New week, new levels'/);
});

test('every alert colour reads on its panel: bright shades in dark mode, one shade deeper in light mode', () => {
  const tokens = readFileSync(new URL('./themeTokens.css', import.meta.url), 'utf8');
  const lum = hex => { const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const names = ['guard', 'news-high', 'news-medium', 'news-low', 'claim', 'fail', 'savings', 'goal', 'week', 'admin', 'incomplete', 'review', 'overdue'];
  const light = tokens.match(/\[data-theme\^="light-"\] \{\n(  --notice-[\s\S]*?)\}/)?.[1] || '';
  for (const name of names) {
    const dark = tokens.match(new RegExp(`--notice-${name}: (#[0-9a-f]{6});`))[1];
    const deep = light.match(new RegExp(`--notice-${name}: (#[0-9a-f]{6});`))?.[1];
    assert.ok(deep, `${name} has a light-mode shade`);
    assert.ok(ratio(dark, '#161e1b') >= 4.5, `${name} dark ${dark}`);
    assert.ok(ratio(deep, '#ffffff') >= 4.5, `${name} light ${deep}`);
  }
});

test('a trade notice opens the journal that holds the trade, then the trade for updating', async () => {
  const { readFileSync } = await import('node:fs');
  const journal = readFileSync(new URL('./TradingJournal.jsx', import.meta.url), 'utf8');
  const pages = readFileSync(new URL('./DesktopPages.jsx', import.meta.url), 'utf8');
  assert.match(journal, /const owner = \(accounts \|\| \[\]\)\.find\(item => \(item\.trades \|\| \[\]\)\.some\(trade => String\(trade\.id\) === String\(id\)\)\);/);
  assert.match(journal, /if \(owner\.id !== activeId\) \{ setActiveId\(owner\.id\);/);
  assert.match(pages, /if \(focus\.edit && !readOnly && !locked\) editWorkspaceTrade\?\.\(focusTrade\);/);
  // Trade Logs has no image state of its own; resetting the board must not reach for one.
  const board = pages.slice(pages.indexOf('const restoreTradeLogBoard = () => {'), pages.indexOf('// Opened from a bell alert'));
  assert.doesNotMatch(board, /setSelectedImage/);
});
