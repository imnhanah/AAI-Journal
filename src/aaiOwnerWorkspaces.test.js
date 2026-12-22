import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {allWorkspacesAnswer, matchWorkspace, scopeContext} from './aai/aaiWorkspaces.js';
import {activityCard, findMembers, parseOwnerQuestion, questionsCard} from './aai/aaiOwner.js';

const ws = [{id: 'a', name: 'TEST', trades: []}, {id: 'b', name: 'Fractal Flow', trades: []}, {id: 'c', name: 'Gold Account', trades: []}];

test('workspaces: named loosely, partial names, or all of them', () => {
  assert.equal(matchWorkspace('How is Fractal Flow doing this week?', ws).workspace.id, 'b');
  assert.equal(matchWorkspace('trades needing review in fract', ws).workspace.id, 'b');
  assert.equal(matchWorkspace('trades needing review in gold account', ws).workspace.id, 'c');
  assert.equal(matchWorkspace('Trades this week across all my workspaces', ws).all, true);
  assert.equal(matchWorkspace('Which workspace has most to review?', ws).all, true);
  assert.equal(matchWorkspace('How did my trades go this week?', ws), null);
  assert.equal(matchWorkspace('how does strategy testing work', ws), null);
});

test('workspaces: another workspace answers from its own data only', () => {
  const ctx = {currentWorkspaceId: 'a', trades: [{id: 1}], allMarkups: [{accountId: 'a'}, {accountId: 'b'}], allReviews: [{accountId: 'b', tradeId: 9}], guardrails: {x: 1}, balanceOf: () => 500};
  const other = scopeContext(ctx, {id: 'b', name: 'Fractal Flow', trades: [{id: 9}]});
  assert.equal(other.accountName, 'Fractal Flow');
  assert.deepEqual(other.trades, [{id: 9}]);
  assert.equal(other.markups.length, 1);
  assert.equal(other.guardrails, null);
  assert.equal(scopeContext(ctx, {id: 'a'}), ctx);
});

test('workspaces: all-workspace comparison with a row per workspace and links that switch', () => {
  const now = new Date(2026, 11, 22, 12);
  const day = '2026-12-22';
  const list = [{id: 'a', name: 'TEST', trades: [{date: day, closeDate: day, pnl: 50}]}, {id: 'b', name: 'Fractal Flow', trades: [{date: day, closeDate: day, pnl: -20}]}];
  const block = allWorkspacesAnswer('week', {workspaces: list, now, fmtMoney: v => `${v >= 0 ? '+' : '-'}$${Math.abs(v)}`, isRunning: () => false});
  assert.equal(block.card.type, 'compare');
  assert.equal(block.card.label, 'All workspaces');
  assert.equal(block.card.rows.length, 2);
  assert.deepEqual(block.card.rows[1].open, {page: 'tradelog', workspaceId: 'b'});
});

test('owner questions are recognised; normal questions are not', () => {
  assert.deepEqual(parseOwnerQuestion('turn AAI off for Kofi'), {kind: 'control', field: 'aai_allowed', label: 'AAI', on: false, name: 'kofi'});
  assert.equal(parseOwnerQuestion('give Ama access to Strategy Testing').field, 'features.strategy_testing');
  assert.equal(parseOwnerQuestion('give Ama access to Strategy Testing').on, true);
  assert.equal(parseOwnerQuestion('Announce: markets closed Friday').body, 'markets closed Friday');
  assert.equal(parseOwnerQuestion("who hasn't logged in this week?").mode, 'signin');
  assert.equal(parseOwnerQuestion("who hasn't logged a trade this week?").mode, 'trade');
  assert.equal(parseOwnerQuestion('how many members used AAI today?').mode, 'aai');
  assert.equal(parseOwnerQuestion('What are members asking most?').kind, 'top');
  for (const q of ['How did my trades go this week?', 'Where am I on my challenge?', 'turn on dark mode', 'switch to midnight']) assert.equal(parseOwnerQuestion(q), null, q);
});

test('members overview: active vs quiet, never the Owner asking', () => {
  const now = new Date(2026, 11, 23, 10);
  const rows = [
    {user_id: 'me', name: 'Nana', email: 'n@x.com', last_sign_in_at: now.toISOString()},
    {user_id: 'k', name: 'Kofi Mensah', email: 'k@x.com', last_sign_in_at: new Date(2026, 11, 22, 9).toISOString(), last_trade_at: new Date(2026, 11, 22, 9).toISOString(), aai_today: true},
    {user_id: 'a', name: 'Ama Owusu', email: 'a@x.com', last_sign_in_at: new Date(2026, 11, 10).toISOString()},
  ];
  const card = activityCard(rows, 'signin', {now, selfId: 'me'});
  assert.equal(card.active, 1); assert.equal(card.quiet, 1);
  assert.equal(card.rows[0].name, 'Ama Owusu');
  assert.equal(activityCard(rows, 'aai', {now, selfId: 'me'}).rows.length, 1);
});

test('names that match more than one member are all offered', () => {
  const rows = [{name: 'Kofi Mensah', email: 'kofi@x.com'}, {name: 'Ama Owusu', email: 'ama.o@x.com'}, {name: 'Ama Boateng', email: 'amab@x.com'}];
  assert.equal(findMembers(rows, 'ama').length, 2);
  assert.equal(findMembers(rows, 'kofi').length, 1);
});

test('top questions: topic counts plus unanswered questions grouped', () => {
  const card = questionsCard([{topic: 'week', uses: 9}, {topic: 'unanswered', uses: 3}], [{question: 'Lot size for $500?'}, {question: 'lot size for $500'}], t => ({week: 'My week'}[t] || t));
  assert.deepEqual(card.most, [{text: 'My week', count: 9}]);
  assert.equal(card.unanswered[0].count, 2);
});

test('owner database functions refuse everyone but Owners; members only log their own topic counts', () => {
  const sql = readFileSync(new URL('../supabase/aai_owner_migration.sql', import.meta.url), 'utf8');
  for (const fn of ['aai_member_activity', 'aai_top_topics']) {
    const body = sql.slice(sql.indexOf(`function public.${fn}`), sql.indexOf('$$;', sql.indexOf(`function public.${fn}`)));
    assert.match(body, /if not public\.tj_is_current_owner\(\) then\s+raise exception/);
  }
  assert.match(sql, /insert into public\.aai_usage \(user_id, day, topic, uses\)\s+values \(auth\.uid\(\)/);
  assert.match(sql, /revoke all on public\.aai_usage from anon, authenticated/);
  assert.match(sql, /aai_announcements_owner_insert[\s\S]*with check \(public\.tj_is_current_owner\(\) and created_by = auth\.uid\(\)\)/);
  assert.doesNotMatch(sql, /aai_usage \([^)]*question/);
});

test('AAI asks the Administration Center to make member changes; the office door and PIN still apply', () => {
  const office = readFileSync(new URL('./AdminOffice.jsx', import.meta.url), 'utf8');
  assert.match(office, /if \(!session \|\| !intent/);
  assert.match(office, /onRun=\{\(\{ pin \}\) => officeApi\.updateMember\(\{ \.\.\.intentChange\(intentAsk\.row\), pin \}\)/);
  const journal = readFileSync(new URL('./TradingJournal.jsx', import.meta.url), 'utf8');
  assert.match(journal, /adminIntent: intent => \{ if \(!aaiIsOwner \|\| !adminOfficeUiEnabled\) return false;/);
  const ui = readFileSync(new URL('./aai/AAIAssistant.jsx', import.meta.url), 'utf8');
  assert.match(ui, /const ownerTool = async question => \{\n    if \(!isOwner\) return null;/);
});
