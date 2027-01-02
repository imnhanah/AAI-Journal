import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PRESET_MISTAKE_TAGS, costliestMistake, describeCost, findTagInText, fixLine, mistakeCosts, sameTags, toggleHiddenTag, visibleMistakeTags, renamedTag, tradeTags, isTagHidden} from './mistakeCosts.js';
import {mistakeAnswer} from './aai/aaiMistakes.js';
import {weeklyPattern} from './aai/aaiMoments.js';
import {analysePeriod, writeTopic} from './aai/aaiReflection.js';

const read = name => readFileSync(new URL(name, import.meta.url), 'utf8');
const t = (id, pnl, r, mistakes = [], date = '2026-12-10') => ({id, date, time: '10:00', pnl, realizedRr: r, mistakes});
const month = [t(1, -40, -1, ['Entered early']), t(2, -50, -1, ['Entered early', 'FOMO']), t(3, 20, 0.5, ['Entered early']), t(4, -60, -1.2, ['Moved stop']), t(5, 90, 2), t(6, 120, 2.4), t(7, 30, 0.6, ['Closed too early'])];
const money = v => `${v < 0 ? '-' : '+'}$${Math.abs(v).toFixed(2)}`;

test('the nine preset tags, and hidden tags stay on trades that already have them', () => {
  assert.deepEqual([...PRESET_MISTAKE_TAGS], ['Entered early', 'Entered late', 'Moved stop', 'Closed too early', 'Oversized', 'Revenge trade', 'Broke session rule', 'No trade plan', 'FOMO']);
  const shown = visibleMistakeTags(['Traded news', 'fomo'], ['Oversized'], ['Oversized', 'Chased Entry']);
  assert.ok(!shown.slice(0, 9).includes('Oversized'));
  assert.ok(shown.includes('Traded news') && shown.includes('Oversized') && shown.includes('Chased Entry'));
  assert.equal(shown.filter(tag => tag.toLowerCase() === 'fomo').length, 1);
  assert.deepEqual(toggleHiddenTag(toggleHiddenTag([], 'FOMO'), 'fomo'), []);
  assert.ok(sameTags(['FOMO', 'Moved stop'], ['moved stop', 'fomo']));
});

test('adds up each tag: count, P&L, R and win rate with vs without, biggest cost first', () => {
  const costs = mistakeCosts(month);
  assert.equal(costs.tagged, 5); assert.equal(costs.total, 7); assert.ok(costs.enough);
  const [top, next] = costs.rows;
  assert.equal(top.tag, 'Entered early'); assert.equal(top.count, 3); assert.equal(top.pnl, -70); assert.equal(top.r, -1.5);
  assert.equal(Math.round(top.winRate * 100), 33); assert.equal(Math.round(top.winRateWithout * 100), 75);
  assert.equal(next.tag, 'Moved stop');
  assert.equal(describeCost(top, {money}), 'Entered early: 3 times this month, -$70.00, -1.5R.');
  assert.equal(fixLine(top, {money, voice: 'you'}), 'Fix: entered early cost you $70.00 this month.');
});

test('too few tagged trades: AAI says so instead of naming a mistake', () => {
  const few = mistakeCosts([t(1, -40, -1, ['Moved stop']), t(2, 50, 1), t(3, 20, 1)]);
  assert.equal(few.enough, false); assert.equal(costliestMistake(few), null);
  const ctx = {now: new Date('2026-12-20T09:00:00'), trades: [t(1, -40, -1, ['Moved stop']), t(2, 50, 1)], fmtMoney: money};
  assert.match(mistakeAnswer(ctx).lead, /Only 1 trade has a mistake tag/);
});

test('chat finds the tag in plain words and answers with a card', () => {
  assert.equal(findTagInText('how much has moving my stop cost me?', PRESET_MISTAKE_TAGS), 'Moved stop');
  assert.equal(findTagInText('is fomo hurting me', PRESET_MISTAKE_TAGS), 'FOMO');
  const ctx = {now: new Date('2026-12-20T09:00:00'), trades: month, fmtMoney: money};
  const top = mistakeAnswer({...ctx, question: "what's my most costly mistake?"});
  assert.match(top.lead, /most costly mistake this month is “Entered early”: \$70\.00 over 3 trades/);
  assert.equal(top.card.type, 'mistake'); assert.equal(top.card.withRate, '33%'); assert.equal(top.card.withoutRate, '75%');
  const stop = mistakeAnswer({...ctx, question: 'how much has moving my stop cost me?'});
  assert.match(stop.lead, /^Moved stop cost you \$60\.00 this month, over 1 trade\./);
});

test('coach weekly pattern and Draft with AAI lead with the costliest tag', () => {
  const ctx = {now: new Date('2026-12-20T09:00:00'), trades: month, fmtMoney: money};
  assert.match(weeklyPattern(ctx).steps[0].text, /Fix: <strong>entered early<\/strong> cost you <strong>\$70\.00<\/strong> this month \(3 times\)/);
  const a = analysePeriod({trades: month, from: '2026-12-01', to: '2026-12-31'});
  assert.match(writeTopic('fix', a, {kind: 'month', money}), /^Fix: entered early cost me \$70\.00 this month\./);
});

test('tags only label a trade: the save writes the mistakes list and nothing else', () => {
  const db = read('./db.js');
  assert.match(db, /export async function updateTradeMistakes\(id,x\)\{[^\n]*versionedUpdate\("trades",id,x,\{mistakes\}\)/);
  const journal = read('./TradingJournal.jsx');
  assert.match(journal, /const \{ mistakes: pickedMistakes, \.\.\.r \} = input/);
  assert.match(journal, /updateTradeMistakes\(tradeId,/);
  const review = read('./DesktopPages.jsx');
  assert.match(review, /mistakes: tradeTags\(selectedTrade\)/);
  assert.match(review, /className="rv-mtags" role="group" aria-label="Mistake tags"/);
  assert.match(review, /mistakeCosts: mistakeCosts\(rows\)/);
  assert.match(read('./ReviewPage.jsx'), /<MistakeCostCard costs=\{m\.mistakeCosts\}/);
  assert.match(read('./MobilePeriodReviews.jsx'), /<MistakeCostCard phone/);
});

test('an old "No markup" tag reads as "No trade plan" and counts as the same tag', () => {
  assert.equal(renamedTag('No markup'), 'No trade plan');
  assert.equal(renamedTag(' no MARKUP '), 'No trade plan');
  assert.equal(renamedTag('FOMO'), 'FOMO');
  assert.deepEqual(tradeTags({ mistakes: ['No markup', 'No trade plan'] }), ['No trade plan']);
  assert.equal(isTagHidden(['No markup'], 'No trade plan'), true);
});
