import assert from 'node:assert/strict';
import test from 'node:test';
import {matchBrokerTrades} from './brokerImportPlan.js';

const position = (id, closeTime) => {
  const key = `ctrader:EUR/USD:BUY:2026-11-17 ${closeTime}:00:18`;
  return {
    id, importKey:key, context:`Imported cTrader position #${key} [close-only]`,
    asset:'EUR/USD', direction:'BUY', date:'2026-11-17', time:'',
    closeDate:'2026-11-17', closeTime, pnl:18, openingTimestampMissing:true,
  };
};
const stored = ({importKey, ...trade}) => trade;
const match = (existing, incoming) => matchBrokerTrades(existing, incoming, null, trade => !!trade.importHasEvidence);

test('cTrader same-day positions retain separate broker identities after reload', () => {
  const first = position('first','09:30');
  const second = position('second','15:30');
  const result = match([stored(first),stored(second)],[first,second,position('third','17:30')]);
  assert.deepEqual(result.unique.map(trade => trade.id),['third']);
  assert.deepEqual(result.duplicates,[]);
});

test('matching copies with their own evidence or review are preserved', () => {
  const original=stored(position('original','09:30'));
  const reviewed={...original,id:'reviewed',importHasReview:true};
  const evidence={...original,id:'evidence',importHasEvidence:true};
  assert.deepEqual(match([original,reviewed,evidence],[]).duplicates.map(trade=>trade.id),['original']);
});

test('an imported timing repair preserves a manual opening time', () => {
  const incoming=position('incoming','09:30');
  const saved={...stored(incoming),id:'original',time:'07:45',closeDate:'',
    context:incoming.context.replace('[close-only]','[opening-time:manual]')};
  const result=match([saved],[incoming]);
  assert.equal(result.unique.length,0);
  assert.equal(result.importedTradeUpdates[0].time,'07:45');
  assert.match(result.importedTradeUpdates[0].context,/\[opening-time:manual\]/);
});

test('desktop Import trades is its own page: tick the trades, matched like the import itself', async () => {
  const { readFileSync } = await import('node:fs');
  const page = readFileSync(new URL('./ImportTradesPage.jsx', import.meta.url), 'utf8');
  const journal = readFileSync(new URL('./TradingJournal.jsx', import.meta.url), 'utf8');
  const css = readFileSync(new URL('./importTradesPage.css', import.meta.url), 'utf8');
  assert.match(page, /matchBrokerTrades\(account\.trades \|\| \[\], plan\.trades, null, \(\) => false\)/);
  assert.match(page, /onImport\(\{ \.\.\.plan, trades: chosen \}, setProgress,/);
  assert.match(journal, /'import-trades':'\/import-trades'/);
  assert.match(journal, /\{page === "import-trades" && !phoneViewport && !account\.isPlaceholder && <ImportTradesPage /);
  assert.match(journal, /onOpenImport=\{\(\) => settingsNavRef\.current\?\.\('import-trades'\)\}/);
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b|rgba?\(/i);
  assert.doesNotMatch(css, /font-size:(?:[0-9]|1[01])(?:\.\d+)?px/);
});

test('Edit challenge: section list follows the scroll, honest preview note, pinned save bar', async () => {
  const { readFileSync } = await import('node:fs');
  const desk = readFileSync(new URL('./ChallengeDeskV3.jsx', import.meta.url), 'utf8');
  const css = readFileSync(new URL('./challengeDeskV3.css', import.meta.url), 'utf8');
  assert.match(desk, /scroller\.addEventListener\('scroll', follow, \{ passive: true \}\)/);
  assert.match(desk, /planChanged \? 'The dashed line is the plan you have now; the solid line is after your change\.'/);
  assert.match(desk, /disabled=\{savingSetup \|\| !valid \|\| !dirty\}/);
  assert.match(css, /\.cx3-setm > \.cx3-foot \{position:sticky;bottom:12px;/);
});
