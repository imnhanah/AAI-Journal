import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {isMarkupLine, isRoutineReport, isRoutineStart, isTradeLine, pairOf, parseMarkupLine, parseTradeLine, routineTicksFromText, stepQuestion} from './aai/aaiQuick.js';
import {activeRoutineItems} from './dailyRoutine.js';

const inst = ['XAUUSD', 'EURUSD', 'NAS100'];

test('quick log: reads direction, pair, entry, stop and target from one sentence', () => {
  const p = parseTradeLine('bought gold at 2350, stop 2340, target 2380', inst);
  assert.deepEqual(p.draft, {asset: 'XAUUSD', direction: 'BUY', entryPrice: '2350', stopLossPrice: '2340', takeProfitPrice: '2380', calculationMethod: 'price'});
  assert.deepEqual(p.missing, []);
  const short = parseTradeLine('short GBPUSD @ 1.2710 sl 1.2740 tp 1.2650', inst);
  assert.equal(short.direction, 'SELL'); assert.equal(short.entryPrice, '1.2710'); assert.equal(short.takeProfitPrice, '1.2650');
});

test('quick log: leaves what it can\'t read empty and names it', () => {
  const p = parseTradeLine('sold eu at 1.0850', inst);
  assert.deepEqual(p.missing, ['stop', 'target']);
  assert.equal(p.draft.stopLossPrice, undefined);
});

test('questions still go to AAI\'s normal answers', () => {
  for (const q of ['Did I trade the plans I marked up today?', 'How much loss do I have left today?', 'Where am I on my challenge?', 'Which case studies need work?']) {
    assert.equal(isTradeLine(q), false, q);
    assert.equal(isMarkupLine(q, inst), false, q);
  }
  assert.equal(isTradeLine('bought gold at 2350'), true);
});

test('pairs use the member\'s own spelling when they have it', () => {
  assert.equal(pairOf('bought gold at 2350', ['XAU/USD']), 'XAU/USD');
  assert.equal(pairOf('went long nas at 18250'), 'NAS100');
  assert.equal(pairOf('sold eur/usd at 1.08'), 'EURUSD');
});

test('quick markup: pair, bias, zone, target and note', () => {
  const p = parseMarkupLine('gold buy zone 2340, target 2380, waiting for London', inst);
  assert.deepEqual(p.draft, {instrument: 'XAUUSD', bias: 'Bullish', levels: 'Buy zone 2340 · Target 2380', notes: 'Waiting for London'});
  assert.equal(isMarkupLine('eurusd sell zone 1.0900-1.0920 tp 1.0850', inst), true);
  assert.equal(parseMarkupLine('eurusd sell zone 1.0900-1.0920 tp 1.0850', inst).bias, 'Bearish');
});

test('routine: start phrases and ticking steps by typing', () => {
  assert.equal(isRoutineStart('start my routine'), true);
  assert.equal(isRoutineStart('Have I been following my daily routine?'), false);
  const items = activeRoutineItems({});
  assert.equal(isRoutineReport('read the news, checked my account'), true);
  assert.deepEqual(routineTicksFromText('read the news, checked my account', items), ['read_news', 'checked_accounts']);
  assert.equal(stepQuestion({label: 'Looked at the chart'}), 'Looked at the chart?');
});

test('AAI only fills forms in; the journal opens them through its own entry and routine gates', () => {
  const journal = readFileSync(new URL('./TradingJournal.jsx', import.meta.url), 'utf8');
  assert.match(journal, /openTrade: draft => \{ if \(guardrails\?\.tradeEntryLocked\) return 'locked'; return openNewTrade\(draft\)/);
  assert.match(journal, /routineGate\.current\.request\('markup', draft\)/);
  const quick = readFileSync(new URL('./aai/aaiQuick.js', import.meta.url), 'utf8');
  assert.doesNotMatch(quick, /supabase|save[A-Z]/);
});

test('mic: browser speech-to-text, hidden where the browser has none', () => {
  const ui = readFileSync(new URL('./aai/AAIAssistant.jsx', import.meta.url), 'utf8');
  assert.match(ui, /window\.SpeechRecognition \|\| window\.webkitSpeechRecognition/);
  assert.match(ui, /\{SpeechInput && <button type="button" className=\{`aai-mic/);
});

test('mic: browser language when English (else en-GB), live words, keeps listening, calm line when blocked', () => {
  const ui = readFileSync(new URL('./aai/AAIAssistant.jsx', import.meta.url), 'utf8');
  assert.match(ui, /return \/\^en\(-\|\$\)\/i\.test\(lang\) \? lang : 'en-GB'/);
  assert.match(ui, /rec\.lang = MIC_LANG; rec\.interimResults = true; rec\.continuous = true;/);
  assert.match(ui, /Mic isn’t available here\. You can type instead\./);
  assert.match(ui, /if \(quickEnds\.current >= 3\)/);
  const css = readFileSync(new URL('./aai/aai.css', import.meta.url), 'utf8');
  assert.match(css, /\.aai-mic\.is-on::before, \.aai-mic\.is-on::after \{[^}]*border-radius: 50%/);
});
