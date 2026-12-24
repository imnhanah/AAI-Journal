import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { liveSteps, mt5Snapshot, startingAfterLink } from './newAccountLiveSync.js';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const row = { account_at: '2026-12-23T00:00:00Z', account_login: '52033184', account_server: 'FTMO-Server', account_currency: 'usd', account_balance: 3821.6, account_equity: 3821.6, account_deposits: 300, account_withdrawals: 50, account_first_deposit_at: '2026-10-06T09:00:00Z' };

test('MT5 snapshot: starting balance is the money put in, current is MT5’s balance', () => {
  const snap = mt5Snapshot(row);
  assert.equal(snap.starting, 250);
  assert.equal(snap.current, 3821.6);
  assert.equal(snap.currency, 'USD');
  assert.equal(snap.login, '52033184');
  assert.equal(mt5Snapshot({ ...row, account_at: null }), null);
  assert.equal(mt5Snapshot({ ...row, account_deposits: 0, account_withdrawals: 0 }).starting, null);
});

test('MT5 wins unless the journal already matches to the cent', () => {
  const snap = mt5Snapshot(row);
  assert.deepEqual(startingAfterLink(250, snap), { value: 250, changed: false });
  assert.deepEqual(startingAfterLink('250.00', snap), { value: 250, changed: false });
  assert.deepEqual(startingAfterLink(50, snap), { value: 250, changed: true });
  assert.deepEqual(startingAfterLink(50, null), { value: 50, changed: false });
});

test('the live checklist ticks key copied, MT5 connected, balance read', () => {
  assert.deepEqual(liveSteps({ key: 'k', copied: false, snapshot: null }).map(s => s.done), [false, false, false]);
  assert.deepEqual(liveSteps({ key: 'k', copied: true, snapshot: null }).map(s => s.done), [true, false, false]);
  assert.deepEqual(liveSteps({ key: 'k', copied: true, snapshot: mt5Snapshot(row) }).map(s => s.done), [true, true, true]);
});

test('create account links the waiting key, and the EA and server send the MT5 account', () => {
  const journal = read('./TradingJournal.jsx');
  assert.match(journal, /if \(liveLinkId\) \{ const linked = await attachMt5Link\(liveLinkId, nextWorkspace\.id\)/);
  assert.match(journal, /const next = startingAfterLink\(target\.startingBalance, snap\);/);
  const page = read('./CreateAccountPage.jsx');
  assert.match(page, /\[\['file', 'Upload a file'\], \['live', 'Live sync'\]\]/);
  assert.match(page, /<LiveSyncChecklist live=\{live\} money=\{moneyShort\}\/>/);
  assert.match(read('./MobileNewWorkspace.jsx'), /<LiveSyncPhone live=\{live\} money=\{moneyShort\}/);
  const ea = read('../public/downloads/AAI_Sync.mq5');
  assert.match(ea, /#property version   "1\.12"/);
  assert.match(ea, /DEAL_SL/);
  assert.match(ea, /DEAL_TYPE_BALANCE/);
  assert.match(ea, /\\"kind\\":\\"ping\\",\\"account\\":"\+AccountJson\(\)/);
  const server = read('../supabase/functions/mt5-sync/index.ts');
  assert.match(server, /function cleanAccount\(raw: any\)/);
  assert.match(server, /if \(pending\) return json\(409/);
  const sql = read('../supabase/mt5_sync_account.sql');
  assert.match(sql, /create or replace function public\.mt5_sync_create_pending_link\(\)/);
  assert.match(sql, /create or replace function public\.mt5_sync_attach_link\(p_link uuid, p_workspace uuid, p_balance uuid default null\)/);
});
