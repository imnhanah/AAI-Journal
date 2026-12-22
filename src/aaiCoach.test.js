import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {AAI_GUIDE} from './aai/aaiGuide.js';
import {bestMatch, words} from './aai/aaiMatcher.js';
import {parseAction, runAction} from './aai/aaiActions.js';
import {normalizeAccess, aaiOff} from './memberAccess.js';
import {prepare} from '../supabase/functions/admin-office/core.js';

const guide = AAI_GUIDE.map(entry => ({...entry, kind: 'guide'}));
const match = question => bestMatch(question, guide)?.id;

test('the AAI guide covers every journal page and feature it promises', () => {
  const pages = ['dashboard', 'markups', 'tradelog', 'reviews', 'calendar', 'psychology', 'news', 'case-studies', 'goals', 'challenge', 'finance', 'backtest', 'settings', 'profile', 'themes'];
  for (const id of pages) assert.ok(AAI_GUIDE.some(entry => entry.id === id), `missing guide entry: ${id}`);
  const journal = readFileSync(new URL('./TradingJournal.jsx', import.meta.url), 'utf8');
  const nav = [...journal.matchAll(/\{ id: "([a-z-]+)", label:/g)].map(found => found[1]);
  for (const id of nav) assert.ok(AAI_GUIDE.some(entry => entry.page === id), `page without a guide entry: ${id}`);
  for (const entry of AAI_GUIDE) {
    assert.ok(entry.what && entry.where.desktop && entry.where.phone && entry.steps.length && entry.keywords.length, `incomplete entry: ${entry.id}`);
  }
});

test('AAI matches everyday wording to the right guide entry', () => {
  assert.equal(match('how do I connect a backtest to a playbook'), 'case-studies');
  assert.equal(match('where do I set my risk'), 'challenge');
  assert.equal(match('how do i log a trade'), 'tradelog');
  assert.equal(match('how do I withdraw money'), 'finance');
  assert.equal(match('where is the economic calendar'), 'news');
  assert.equal(match('how do i change the theme'), 'themes');
  assert.equal(match('qwerty zxcv'), undefined);
  assert.deepEqual(words('Which trades still need reviews?'), ['trade', 'still', 'need', 'review']);
});

test('AAI actions: light/dark, themes by name, blur, and opening pages', () => {
  const calls = [];
  const handlers = {themes: [{id: 'default', name: 'Default'}, {id: 'harbor', name: 'Harbor'}, {id: 'wine', name: 'Wine'}],
    setMode: mode => calls.push(['mode', mode]), setTheme: id => { calls.push(['theme', id]); return true; },
    setHidden: hidden => calls.push(['hidden', hidden]), openPage: page => { calls.push(['open', page]); return true; }};
  for (const [question, expected] of [
    ['switch to light mode', ['mode', 'light']], ['dark mode please', ['mode', 'dark']],
    ['switch to harbor', ['theme', 'harbor']], ['use the wine theme', ['theme', 'wine']],
    ['hide my numbers', ['hidden', true]], ['blur', ['hidden', true]], ['privacy mode', ['hidden', true]],
    ['show numbers', ['hidden', false]], ['unblur', ['hidden', false]],
    ['take me to my goals', ['open', 'goals']], ['open trade logs', ['open', 'tradelog']], ['go to strategy testing', ['open', 'backtest']],
  ]) {
    calls.length = 0;
    const answer = runAction(parseAction(question), handlers);
    assert.ok(answer?.lead, question);
    assert.deepEqual(calls[0], expected, question);
  }
  calls.length = 0;
  const missing = runAction(parseAction('switch to midnight'), handlers);
  assert.match(missing.lead, /can’t find a theme called “Midnight”/);
  assert.equal(calls.length, 0);
  assert.equal(parseAction('how did my trades go this week'), null);
  assert.equal(parseAction('which goals did I miss'), null);
});

const good = {available: true, status: 'active', deletion_at: null, features: {trade_logs: true, finance: true, challenge: true, case_studies: true, strategy_testing: true}, multiple_accounts_allowed: true, account_limit: null, accounts_used: 1, journal_cloud_write_allowed: true, image_upload_allowed: true};
test('the AAI member switch stays separate from the five-feature protocol and defaults on', () => {
  assert.equal(normalizeAccess(good).aaiAllowed, true);
  assert.equal(aaiOff(normalizeAccess(good), true), false);
  assert.equal(aaiOff(normalizeAccess({...good, aai_allowed: false}), true), true);
  assert.equal(aaiOff(null, true), false);
  assert.equal(aaiOff(normalizeAccess({...good, aai_allowed: false}), false), false);
  for (const value of [null, 'false', 0, {}]) assert.equal(normalizeAccess({...good, aai_allowed: value}).available, false);
});

test('the Office gateway passes boolean AAI changes and rejects malformed values', () => {
  for (const value of [true, false]) assert.equal(prepare({operation: 'admin_update_member', aai_allowed: value}).payload.aai_allowed, value);
  for (const value of ['false', null, 1, {}]) assert.equal(prepare({operation: 'admin_update_member', aai_allowed: value}), null);
  assert.equal(Object.hasOwn(prepare({operation: 'admin_update_member', plan: 'free'}).payload, 'aai_allowed'), false);
});

test('Teach AAI migration keeps answers Owner-written and questions private', () => {
  const sql = readFileSync(new URL('../supabase/aai_coach_migration.sql', import.meta.url), 'utf8');
  assert.match(sql, /add column aai_allowed boolean not null default true/);
  assert.match(sql, /"aai answers read by members" on public\.aai_answers for select to authenticated using \(true\)/);
  for (const verb of ['insert', 'update', 'delete']) assert.match(sql, new RegExp(`"aai answers ${verb} by owners"[^;]*tj_is_current_owner\\(\\)`));
  assert.match(sql, /"aai questions read by owners"[^;]*for select[^;]*tj_is_current_owner\(\)/);
  assert.match(sql, /"aai questions insert own"[^;]*asked_by = auth\.uid\(\) and public\.tj_aai_allowed\(\)/);
  assert.doesNotMatch(sql, /aai_questions for select to authenticated using \(true\)/);
});
