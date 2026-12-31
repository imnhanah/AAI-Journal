import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {normaliseAutoCheck, describeAutoCheck, evaluateAutoCheck, evaluateAutoRules, syncAutoEvaluations} from './ruleAutoCheck.js';

test('only well-formed checks are kept', () => {
  assert.equal(normaliseAutoCheck(null), null);
  assert.equal(normaliseAutoCheck({kind: 'hours', from: '8:00', to: '18:00'}), null);
  assert.deepEqual(normaliseAutoCheck({kind: 'hours', from: '08:00', to: '18:00'}), {kind: 'hours', from: '08:00', to: '18:00'});
  assert.deepEqual(normaliseAutoCheck({kind: 'tradesPerDay', max: '2'}), {kind: 'tradesPerDay', max: 2});
  assert.equal(normaliseAutoCheck({kind: 'tradesPerDay', max: '1.5'}), null);
  assert.equal(normaliseAutoCheck({kind: 'stopTarget'}), null);
  assert.deepEqual(normaliseAutoCheck({kind: 'stopTarget', minStop: '5', maxR: '3.2', maxStop: ''}), {kind: 'stopTarget', minStop: 5, maxStop: null, minR: null, maxR: 3.2});
  assert.equal(normaliseAutoCheck({kind: 'risk', maxPct: '0'}), null);
  assert.equal(normaliseAutoCheck({kind: 'other'}), null);
});

test('trading hours: inside, before, after, overnight and missing time', () => {
  const hours = {kind: 'hours', from: '08:00', to: '18:00'};
  assert.equal(evaluateAutoCheck(hours, {time: '10:15'}).status, 'kept');
  assert.deepEqual(evaluateAutoCheck(hours, {time: '19:12'}), {status: 'missed', detail: 'Opened 19:12 · after 18:00'});
  assert.equal(evaluateAutoCheck(hours, {time: '07:59'}).detail, 'Opened 07:59 · before 08:00');
  assert.equal(evaluateAutoCheck(hours, {time: '18:00'}).status, 'missed');
  assert.equal(evaluateAutoCheck({kind: 'hours', from: '22:00', to: '02:00'}, {time: '23:30'}).status, 'kept');
  assert.equal(evaluateAutoCheck(hours, {time: ''}).status, 'unknown');
});

test('trades and losses per day count only earlier trades that day, not this one', () => {
  const day = [
    {id: 'a', date: '2026-12-31', time: '09:00', pnl: -10},
    {id: 'b', date: '2026-12-31', time: '11:00', pnl: -12},
    {id: 'c', date: '2026-12-30', time: '09:00', pnl: -5},
  ];
  const ctx = {id: 'new', date: '2026-12-31', time: '12:00', dayTrades: day};
  assert.deepEqual(evaluateAutoCheck({kind: 'tradesPerDay', max: 2}, ctx), {status: 'missed', detail: '3rd trade today · limit 2'});
  assert.equal(evaluateAutoCheck({kind: 'tradesPerDay', max: 2}, {...ctx, time: '10:00'}).detail, '2 of 2 today');
  assert.equal(evaluateAutoCheck({kind: 'tradesPerDay', max: 2}, {...ctx, id: 'b', time: '11:00'}).detail, '2 of 2 today');
  assert.equal(evaluateAutoCheck({kind: 'lossesPerDay', max: 2}, ctx).status, 'missed');
  assert.equal(evaluateAutoCheck({kind: 'lossesPerDay', max: 2}, {...ctx, time: '10:00'}).status, 'kept');
});

test('stop and target: each limit is checked only when it is set', () => {
  const rule = {kind: 'stopTarget', minStop: 5, maxR: 3.2};
  assert.deepEqual(evaluateAutoCheck(rule, {stopPips: 6.2, targetR: 3.1}), {status: 'kept', detail: '6.2 pips · 3.1R'});
  assert.equal(evaluateAutoCheck(rule, {stopPips: 4, targetR: 3.1}).status, 'missed');
  assert.match(evaluateAutoCheck(rule, {stopPips: 6, targetR: 4}).detail, /target over 3.2R/);
  assert.equal(evaluateAutoCheck(rule, {stopPips: 6}).status, 'unknown');
  assert.equal(evaluateAutoCheck({kind: 'stopTarget', minStop: 5}, {stopPips: 6}).status, 'kept');
});

test('risk: a fixed limit on normal accounts, the level plan on a challenge', () => {
  const rule = {kind: 'risk', maxPct: 1};
  assert.equal(evaluateAutoCheck(rule, {riskPct: 1}).status, 'kept');
  assert.equal(evaluateAutoCheck(rule, {riskPct: 1.5}).status, 'missed');
  assert.deepEqual(evaluateAutoCheck(rule, {riskPct: 25.03, challenge: {level: 14, riskPct: 25}}), {status: 'kept', detail: '25.03% · Level 14 planned 25%'});
  assert.equal(evaluateAutoCheck(rule, {riskPct: 30, challenge: {level: 14, riskPct: 25}}).status, 'missed');
  assert.equal(evaluateAutoCheck(rule, {}).status, 'unknown');
});

test('auto results fill the trade\'s rule evaluations and leave hand-ticked rules alone', () => {
  const rules = [{id: 'r1', text: 'Hours', autoCheck: {kind: 'hours', from: '08:00', to: '18:00'}}, {id: 'r2', text: 'Zone'}];
  const results = evaluateAutoRules(rules, {time: '19:00'});
  assert.deepEqual(Object.keys(results), ['r1']);
  const start = [{ruleId: 'r2', name: 'Zone', checked: true}];
  const next = syncAutoEvaluations(start, rules, results);
  assert.deepEqual(next.find((entry) => entry.ruleId === 'r1'), {ruleId: 'r1', name: 'Hours', checked: false, auto: true, detail: 'Opened 19:00 · after 18:00'});
  assert.equal(next.find((entry) => entry.ruleId === 'r2').checked, true);
  assert.equal(syncAutoEvaluations(next, rules, results), next);
  const cleared = syncAutoEvaluations(next, [{id: 'r1', text: 'Hours'}, rules[1]], {});
  assert.equal(cleared.some((entry) => entry.ruleId === 'r1'), false);
});

test('descriptions read plainly', () => {
  assert.equal(describeAutoCheck({kind: 'hours', from: '08:00', to: '18:00'}), 'Opened between 08:00 and 18:00');
  assert.equal(describeAutoCheck({kind: 'stopTarget', minStop: 5, maxR: 3.2}), 'Stop 5 pips or more · target 3.2R or less');
  assert.equal(describeAutoCheck(null), '');
});

test('rules carry their auto check through the database, setup and Log trade', () => {
  const db = readFileSync(new URL('./db.js', import.meta.url), 'utf8');
  const journal = readFileSync(new URL('./TradingJournal.jsx', import.meta.url), 'utf8');
  const setup = readFileSync(new URL('./DesktopJournalSetup.jsx', import.meta.url), 'utf8');
  const phone = readFileSync(new URL('./MobileSetupLists.jsx', import.meta.url), 'utf8');
  const sql = readFileSync(new URL('../supabase/rules_auto_check.sql', import.meta.url), 'utf8');
  const css = readFileSync(new URL('./ruleAuto.css', import.meta.url), 'utf8');
  assert.match(db, /autoCheck:q\.auto_check\?\?null/);
  assert.match(db, /autoCheck!==undefined\?\{auto_check:autoCheck\}:\{\}/);
  assert.match(journal, /evaluateAutoRules\(activeRules,/);
  assert.match(journal, /syncAutoEvaluations\(current\.ruleEvaluations, activeRules, autoRuleResults\)/);
  assert.match(setup, /rowExtra=\{ruleExtra\}/);
  assert.match(phone, /<RuleAutoEditor value=\{row\.autoCheck\}/);
  assert.match(sql, /add column if not exists auto_check jsonb/);
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b|rgba?\(/i);
  assert.doesNotMatch(css, /font-size:\s*(?:[0-9]|1[01])(?:\.\d+)?px/);
  assert.doesNotMatch(css, /outline:\s*(?!none)[^;]+;/);
});

test('a challenge account in a multi-account trade saves its own level\'s planned risk, sized or not', () => {
  const journal = readFileSync(new URL('./TradingJournal.jsx', import.meta.url), 'utf8');
  assert.match(journal, /const planned = multiChallengeSizing\.find\(\(item\) => item\.balance\.id === result\.balanceId\);/);
  assert.match(journal, /\.\.\.\(planned \? \{ riskPct: Number\(planned\.row\.riskPct\.toFixed\(2\)\) \} : \{\}\)/);
  assert.doesNotMatch(journal, /item\.balance\.id === result\.balanceId && item\.supported && item\.lots > 0\);\n\s*const sizedFields = sized \? \{ positionSize: [^}]*riskPct/);
});
