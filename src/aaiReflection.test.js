import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {analysePeriod, draftReflection, repeatedPhrases, topicOf, writeTopic} from './aai/aaiReflection.js';

const t = (id, date, pnl, session, extra = {}) => ({id, date, pnl, session, asset: 'EURUSD', direction: 'BUY', realizedRr: pnl > 0 ? 2 : -1, mistakes: [], ruleEvaluations: [], ...extra});
const trades = [t(1, '2026-12-08', 216, 'NYC AM', {premarketMarkupId: 'm1'}), t(2, '2026-12-09', 153.6, 'NYC AM', {premarketMarkupId: 'm2'}), t(3, '2026-12-10', -51.2, 'Tokyo', {mistakes: ['Moved SL early']}), t(4, '2026-12-10', 96, 'London'), t(5, '2026-12-11', 60, 'NYC AM')];
const reviews = [{tradeId: 1, doneWell: 'I waited for confirmation', executionScore: 5}, {tradeId: 3, wentWrong: 'I entered early on news', lessons: 'Wait for the M15 close', psychologyScore: 3}, {tradeId: 4, doneWell: 'waited for confirmation again', wentWrong: 'entered early a bit'}];
const money = v => `${v < 0 ? '-' : '+'}$${Math.abs(v).toFixed(2)}`;
const a = analysePeriod({trades, tradeReviews: reviews, markups: [{id: 'm9', date: '2026-12-09', status: 'Not Executed'}], routine: {completions: {'2026-12-08': {completedAt: 'x'}}}, previousFocus: 'Wait for the candle close', from: '2026-12-08', to: '2026-12-14'});

test('finds phrases the member wrote more than once', () => {
  const found = repeatedPhrases(['I entered early on news', 'entered early a bit', 'waited for confirmation']);
  assert.deepEqual(found[0], {phrase: 'entered early', count: 2});
});

test('every box is matched to what its question asks', () => {
  assert.equal(topicOf('week2_wentWell', 'What went well this week?'), 'well');
  assert.equal(topicOf('week2_fix', 'What do I need to fix?'), 'fix');
  assert.equal(topicOf('week2_focus', 'What is my focus for next week?'), 'focus');
  assert.equal(topicOf('goals', 'Did I complete the goals I set for this period? Why or why not?'), 'goalsReview');
  assert.equal(topicOf('goals', 'What are my goals for next month?'), 'focus');
  assert.equal(topicOf('habits', 'Which habits will I keep or strengthen next quarter?'), 'habitsKeep');
  assert.equal(topicOf('technicalWins', 'Technical: What commonalities were present in my winning trades?'), 'wins');
  assert.equal(topicOf('overallWell', 'Overall performance'), 'well');
  assert.equal(topicOf('missedTrades', 'Missed trades'), 'missed');
});

test('writes short lines in the member\'s voice from the period\'s data', () => {
  assert.equal(writeTopic('well', a, {kind: 'week', money}).split('. ')[0], '5 trades, 4 wins, +$474.40');
  assert.match(writeTopic('well', a, {kind: 'week', money}), /NYC AM trades were my best/);
  assert.match(writeTopic('fix', a, {kind: 'week', money}), /My one loss .*Tokyo.* I wrote "entered early" twice\. Only 1 of 5 trades has a mistake tag, so it's too early to say which mistake costs the most\./);
  assert.equal(writeTopic('focus', a, {kind: 'week', money}), 'Wait for the M15 close.');
  assert.match(writeTopic('missed', a, {money}), /1 planned setup I marked up but didn't take/);
  assert.match(writeTopic('habits', a, {money}), /did Start Day on 1 of them/);
  assert.doesNotMatch(writeTopic('rules', a, {money}), /-\$/);
});

test('drafts every box it can, and nudges when most trades aren\'t reviewed', () => {
  const fields = [{key: 'w1', label: 'What went well this week?'}, {key: 'w2', label: 'What do I need to fix?'}, {key: 'w3', label: 'What is my focus for next week?'}];
  const out = draftReflection({kind: 'week', fields, analysis: a, money});
  assert.deepEqual(Object.keys(out.drafts), ['w1', 'w2', 'w3']);
  assert.equal(out.nudge, '');
  const few = analysePeriod({trades, tradeReviews: reviews.slice(0, 1), from: '2026-12-08', to: '2026-12-14'});
  assert.match(draftReflection({kind: 'week', fields, analysis: few, money}).nudge, /Review your other 4 trades to get a sharper reflection/);
  const none = draftReflection({kind: 'week', fields, analysis: analysePeriod({trades: []}), money});
  assert.deepEqual(none.drafts, {w3: 'Follow my plan on every trade.'});
});

test('the button only fills boxes; it never saves, and asks before replacing writing', () => {
  const ui = readFileSync(new URL('./aai/AAIReflectDraft.jsx', import.meta.url), 'utf8');
  assert.match(ui, /Replace it, or add AAI’s draft below\?/);
  assert.doesNotMatch(ui, /onSave|supabase|save\(/);
  const page = readFileSync(new URL('./ReviewPage.jsx', import.meta.url), 'utf8');
  assert.match(page, /Drafted by AAI, edit as you like/);
  assert.equal((page.match(/ctx\.aai\(\{/g) || []).length, 5);
});
