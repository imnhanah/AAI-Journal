import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { backtestFindings, backtestStats, emptyBacktest, equitySeries, groupBacktestTrades, importBacktestTrades, normaliseBacktest, parseR, parseWhen, tradeHours } from './caseStudyBacktest.js';

const TABLE = [
  ['#','Opened','Closed','Side','R','What-if R','Trend','Score','Entry','Notes'],
  ['1','Jul 7 10:00','Jul 7 11:00','Sell','+2.4','Missed','Counter','75','1.33939','short by a pip'],
  ['2','Jul 9 12:00','Jul 10 02:45','Buy','2.4','3','With','75','1.30',''],
  ['3','Jul 13 11:30','Jul 13 15:15','Buy','−1','-1','Counter','100','1.31',''],
  ['4','Aug 3 13:00','Aug 3 15:00','Sell','2.4R','3','Counter','100','1.32',''],
].map((row) => row.join('\t')).join('\n');
const load = () => { const base = { ...emptyBacktest(), period: 'Jul – Dec 2026', primaryLabel: '71% entry', altLabel: '75% entry' }; const result = importBacktestTrades(TABLE, base); return normaliseBacktest({ ...base, columns: result.columns, trades: result.trades }); };

test('values, dates and hours are read the way traders write them', () => {
  assert.equal(parseR('+2.4'), 2.4); assert.equal(parseR('−1.0R'), -1); assert.equal(parseR('Missed'), null); assert.equal(parseR(''), undefined);
  assert.equal(parseWhen('Jul 7 10:00', 2026), '2026-07-07T10:00');
  assert.equal(parseWhen('2026-08-03 13:00'), '2026-08-03T13:00');
  assert.equal(parseWhen('07/08/2026 09:15'), '2026-08-07T09:15');
  assert.equal(tradeHours({ opened: '2026-07-09T12:00', closed: '2026-07-10T02:45' }), 14.75);
  assert.equal(tradeHours({ opened: '2026-07-09T12:00', closed: '2026-07-10T02:45', hours: 4 }), 4);
});

test('a pasted table becomes trades plus the trader\'s own columns', () => {
  const bt = load();
  assert.equal(bt.trades.length, 4);
  assert.deepEqual(bt.columns.map((column) => [column.label, column.group]), [['Trend', true], ['Score', true], ['Entry', false]]);
  assert.equal(bt.trades[0].alt, null);
  assert.equal(bt.trades[0].note, 'short by a pip');
  assert.match(importBacktestTrades('Opened\tSide\nJul 7\tBuy', emptyBacktest()).error, /column called R/);
});

test('the report numbers come from the table', () => {
  const bt = load();
  const taken = backtestStats(bt.trades, 'r');
  assert.deepEqual([taken.count, taken.wins, taken.losses, Number(taken.total.toFixed(1)), taken.drawdown, taken.longestLosing], [4, 3, 1, 6.2, -1, 1]);
  const whatIf = backtestStats(bt.trades, 'alt');
  assert.deepEqual([whatIf.count, whatIf.missed, whatIf.total], [3, 1, 5]);
  assert.deepEqual(equitySeries(bt.trades, 'r'), [0, 2.4, 4.8, 3.8, 6.2]);
  assert.deepEqual(groupBacktestTrades(bt, 'month').map((group) => [group.label, group.trades.length]), [['Jul', 3], ['Aug', 1]]);
  const score = bt.columns.find((column) => column.label === 'Score');
  assert.deepEqual(groupBacktestTrades(bt, score.id).map((group) => group.label), ['Score 75', 'Score 100']);
});

test('findings are written from the numbers', () => {
  const findings = backtestFindings(load());
  assert.equal(findings[0].title, 'Overall');
  assert.match(findings[0].text, /^3 wins and 1 loss \(75%\) for \+6\.2R/);
  assert.ok(findings.some((item) => item.title === '75% entry' && /never filled, it was a win at 71% entry/.test(item.text)));
  assert.ok(findings.some((item) => item.title === 'Trend'));
});

test('studies show the backtest on desktop and read-only on phones, with no class clashes', () => {
  const library = readFileSync(new URL('./CaseStudyLibrary.jsx', import.meta.url), 'utf8');
  const mobile = readFileSync(new URL('./MobileCaseStudies.jsx', import.meta.url), 'utf8');
  const css = readFileSync(new URL('./caseStudyBacktest.css', import.meta.url), 'utf8');
  assert.match(library, /onUpdate\(\{ backtest: emptyBacktest\(\) \}\)/);
  assert.match(library, /<CaseStudyBacktest value=\{study\.backtest\} liveTrades=\{linkedTrades\} onLinkTrades=\{\(\) => setTab\('links'\)\} onChange=/);
  assert.match(library, /<BacktestSummaryRow key=\{other\.id\}/);
  assert.match(mobile, /<CaseStudyBacktest value=\{study\.backtest\} readOnly liveTrades=/);
  assert.doesNotMatch(css, /(^|[^\w-])\.bt-/m);
  assert.match(css, /@container \(max-width:640px\)/);
});

test('every Compare column gets a finding, and switching Compare off removes it', () => {
  const table = ['Opened\tSide\tR\tPhase\tEntry model\tTrend\tSession', 'Jul 1 10:00\tBuy\t2\tPhase A\tEM1\tWith\tLondon', 'Jul 2 10:00\tSell\t-1\tPhase B\tEM2\tCounter\tOverlap', 'Jul 3 10:00\tBuy\t2\tPhase C\tEM1\tWith\tLondon', 'Jul 4 10:00\tSell\t2\tPhase A\tEM2\tCounter\tOverlap'].join('\n');
  const base = emptyBacktest();
  const result = importBacktestTrades(table, base);
  const bt = normaliseBacktest({ ...base, columns: result.columns, trades: result.trades });
  const titles = backtestFindings(bt).map((item) => item.title);
  for (const name of ['Phase', 'Entry model', 'Trend', 'Session']) assert.ok(titles.includes(name), name);
  const off = normaliseBacktest({ ...bt, columns: bt.columns.map((column) => column.label === 'Session' ? { ...column, group: false } : column) });
  assert.ok(!backtestFindings(off).map((item) => item.title).includes('Session'));
});
