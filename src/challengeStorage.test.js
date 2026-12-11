import test from 'node:test';
import assert from 'node:assert/strict';
import { createChallengeStorage, readChallengeSetupBaseline, removeCloudChallenge, verifyCloudChallengeDeletion, withChallengeProgress, preferChallengeProgress, withoutChallengeProgress } from './challengeStorage.js';
import * as local from './localJournalDb.js';

// Small asynchronous IndexedDB test double. Copies values at the database
// boundary so tests exercise the real local read/modify/write implementation.
const journals = new Map();
globalThis.indexedDB = {
  open() {
    const request = {};
    queueMicrotask(() => {
      request.result = {
        close() {},
        transaction() {
          const transaction = {
            objectStore: () => ({
              get(key) {
                const query = {};
                queueMicrotask(() => { query.result = structuredClone(journals.get(key)); query.onsuccess?.(); });
                return query;
              },
              put(value, key) {
                journals.set(key, structuredClone(value));
                queueMicrotask(() => transaction.oncomplete?.());
              },
            }),
          };
          return transaction;
        },
      };
      request.onsuccess?.();
    });
    return request;
  },
};

const payload = (scope, id, userId, activeLevel = 4) => ({
  [scope === 'balance' ? 'balance_id' : 'account_id']:id,
  user_id:userId, active_level:activeLevel, statuses:{1:'Passed',4:'In progress'},
  notes:{4:'Stay disciplined'}, automation:{mode:'risk',startedAt:'2026-10-08T12:00:00Z',levelCount:20,rewardRatio:1.35},
});
const noCloud = { from() { throw new Error('Local mode contacted Supabase'); } };
const db = createChallengeStorage({ isLocal:local.isLocalJournal, local, cloud:noCloud });

async function createLocalAccount(userId) {
  const created = await local.createAccount(userId, { name:'Test account', balance:1000, baseCurrency:'USD' });
  assert.equal(created.error, undefined);
  const balance = await local.createWorkspaceBalance(userId, created.data.id, { name:'Primary balance', startingBalance:1000, baseCurrency:'USD' });
  assert.equal(balance.error, undefined);
  return (await local.fetchAllUserData(userId)).data.accounts[0];
}

test('a new device-only journal has no generated account, trade, or review', async () => {
  local.configureLocalJournal('empty-device-user', true);
  const { data } = await local.fetchAllUserData('empty-device-user');
  assert.deepEqual(data.accounts, []);
  assert.deepEqual(data.reviews, []);
  assert.deepEqual(data.periodReviews, []);
});

test('free challenges persist for account and balance, survive reload, and restore from backup', async () => {
  local.configureLocalJournal('free-user', true);
  const account = await createLocalAccount('free-user');
  for (const [scope, id] of [['account',account.id],['balance',account.balances[0].id]]) {
    assert.equal((await db.read(scope,id,'free-user')).data, null);
    assert.equal((await db.probe(scope,id)).error,null);
    assert.equal((await db.save(scope,payload(scope,id,'free-user'))).error,null);
  }
  local.configureLocalJournal(null,false);
  local.configureLocalJournal('free-user',true);
  assert.equal((await db.read('account',account.id,'free-user')).data.active_level,4);
  const backup = await local.exportLocalJournal('free-user');
  assert.equal(backup.data.challengeProgress.balance[account.balances[0].id].notes[4],'Stay disciplined');
  await db.remove('account',account.id,'free-user');
  assert.equal((await db.read('account',account.id,'free-user')).data,null);
  await local.importLocalJournal('free-user',JSON.parse(JSON.stringify(backup)));
  assert.equal((await db.read('account',account.id,'free-user')).data.automation.levelCount,20);
  assert.equal((await db.snapshot('free-user')).account[account.id].active_level,4);
});

test('concurrent trade and challenge saves do not overwrite each other',async () => {
  local.configureLocalJournal('concurrent-user',true);
  const account = await createLocalAccount('concurrent-user');
  const trade = await local.createTrade('concurrent-user', account.id, { asset:'EUR/USD', context:'Original', pnl:0 });
  await Promise.all([
    db.save('account',payload('account',account.id,'concurrent-user',5)),
    local.updateTrade(trade.data.id,{context:'Updated concurrently'}),
    db.save('balance',payload('balance',account.balances[0].id,'concurrent-user',6)),
  ]);
  const backup = await local.exportLocalJournal('concurrent-user');
  assert.equal(backup.data.accounts[0].trades[0].context,'Updated concurrently');
  assert.equal(backup.data.challengeProgress.account[account.id].active_level,5);
  assert.equal(backup.data.challengeProgress.balance[account.balances[0].id].active_level,6);
});

test('retrying a create with the same stable trade or markup id is idempotent', async () => {
  local.configureLocalJournal('idempotent-save-user', true);
  const account = await createLocalAccount('idempotent-save-user');
  const trade = { id:'retry-safe-trade', asset:'EUR/USD', pnl:12 };
  const markup = { id:'retry-safe-markup', instrument:'EUR/USD', status:'Planned' };
  const [firstTrade, secondTrade, firstMarkup, secondMarkup] = await Promise.all([
    local.createTrade('idempotent-save-user', account.id, trade),
    local.createTrade('idempotent-save-user', account.id, trade),
    local.createMarkup('idempotent-save-user', account.id, markup),
    local.createMarkup('idempotent-save-user', account.id, markup),
  ]);
  assert.equal(firstTrade.data.id, trade.id);
  assert.equal(secondTrade.data.id, trade.id);
  assert.equal(firstMarkup.data.id, markup.id);
  assert.equal(secondMarkup.data.id, markup.id);
  const saved = await local.fetchAllUserData('idempotent-save-user');
  assert.equal(saved.data.accounts[0].trades.filter(item => item.id === trade.id).length, 1);
  assert.equal(saved.data.markups.filter(item => item.id === markup.id).length, 1);
});

test('local challenges are user-isolated and legacy backups remain supported',async () => {
  local.configureLocalJournal('other-user',true);
  assert.ok((await db.read('account','anything','free-user')).error);
  assert.ok((await db.save('account',payload('account','anything','free-user'))).error);
  assert.ok((await db.save('account',payload('account','nonexistent','other-user'))).error);
  const backup = await local.exportLocalJournal('free-user');
  await local.importLocalJournal('other-user',backup);
  const account = backup.data.accounts[0];
  assert.equal((await db.read('account',account.id,'other-user')).data.user_id,'other-user');
  delete backup.data.challengeProgress;
  assert.ok((await local.importLocalJournal('other-user',backup)).data);
  assert.equal((await db.read('account',account.id,'other-user')).data,null);
});

test('cloud mode retains user-scoped cloud operations',async () => {
  const calls=[];
  const chain={};
  for (const method of ['select','eq','upsert','delete','limit']) chain[method]=(...args)=>{calls.push([method,...args]);return chain;};
  chain.maybeSingle=async()=>({data:null,error:null});
  const cloud={from:table=>{calls.push(['from',table]);return chain;}};
  const storage=createChallengeStorage({isLocal:()=>false,local:{},cloud});
  await storage.read('balance','balance-id','owner');
  assert.deepEqual(calls,[['from','balance_challenge_progress'],['select','*'],['eq','balance_id','balance-id'],['eq','user_id','owner']]);
  calls.length=0;
  storage.save('account',payload('account','account-id','owner'));
  assert.equal(calls[0][1],'challenge_progress');
  assert.deepEqual(calls[1][2],{onConflict:'account_id'});
  calls.length=0;
  storage.remove('account','account-id','owner');
  assert.deepEqual(calls.slice(-2),[['eq','account_id','account-id'],['eq','user_id','owner']]);
});

test('challenge setup distinguishes a verified first start from failed reads and stale edits', async () => {
  const read = (data, error = null) => ({read: async (...args) => {
    assert.deepEqual(args, ['balance', 'ad', 'owner']);
    return {data, error};
  }});
  const baseline = (storage, revision) => readChallengeSetupBaseline(storage, 'balance', 'ad', 'owner', revision);
  assert.deepEqual(await baseline(read(null)), {progress:null, revision:null});
  await assert.rejects(baseline(read(null, {message:'offline'})), /offline/);
  const existing = {updated_at:'2026-12-11T21:00:00Z', automation:{mode:'adaptive'}};
  await assert.rejects(baseline(read(existing)), /changed elsewhere/);
  await assert.rejects(baseline(read(existing), '2026-12-11T20:59:00Z'), /changed elsewhere/);
  await assert.rejects(baseline(read(null), existing.updated_at), /changed elsewhere/);
  assert.deepEqual(await baseline(read(existing), existing.updated_at),
    {progress:existing, revision:existing.updated_at});
});


test('deleting a local challenge keeps it off after reload and preserves balances, trades, and certificates', async () => {
  const user = 'challenge-delete-user';
  local.configureLocalJournal(user, true);
  const account = await createLocalAccount(user);
  const balance = account.balances[0];
  const certificate = {id:'past-completion'};
  await local.updateAccount(account.id, {challengeEnabled:true, challengeCertificates:[certificate]});
  await local.updateWorkspaceBalance(user, account.id, {...balance, challengeEnabled:true, challengeCertificates:[certificate]});
  await local.createTrade(user, account.id, {asset:'EUR/USD', context:'Keep this trade', pnl:10});
  await db.save('account', payload('account', account.id, user));
  await db.save('balance', payload('balance', balance.id, user));
  assert.equal((await db.remove('balance', balance.id, user)).error, null);
  let reloaded = (await local.fetchAllUserData(user)).data.accounts[0];
  assert.equal(reloaded.balances[0].challengeEnabled, false);
  assert.equal(reloaded.challengeEnabled, true);
  assert.equal((await db.read('balance', balance.id, user)).data, null);
  assert.equal((await db.remove('account', account.id, user)).error, null);
  local.configureLocalJournal(null, false);
  local.configureLocalJournal(user, true);
  reloaded = (await local.fetchAllUserData(user)).data.accounts[0];
  assert.equal(reloaded.challengeEnabled, false);
  assert.equal((await db.read('account', account.id, user)).data, null);
  assert.equal(reloaded.trades[0].context, 'Keep this trade');
  assert.deepEqual(reloaded.challengeCertificates, [certificate]);
  assert.deepEqual(reloaded.balances[0].challengeCertificates, [certificate]);
});

test('cloud deletion requires a disabled account flag and absent progress', async () => {
  const verify = (scope, data, progress, error = null) => {
    const query = {select: () => query, eq: () => query, single: async () => ({data, error})};
    const cloud = {from: name => {
      assert.equal(name, scope === 'balance' ? 'workspace_balances' : 'accounts');
      return query;
    }};
    return verifyCloudChallengeDeletion(cloud, {read:async () => ({data:progress})}, scope, 'id', 'owner');
  };
  await verify('balance', {challenge_enabled:false}, null);
  await verify('account', {rating_style:'{"challengeEnabled":false}'}, null);
  await assert.rejects(verify('balance', {challenge_enabled:true}, null), /still has/);
  await assert.rejects(verify('balance', {challenge_enabled:false}, {active_level:1}), /saved progress/);
  await assert.rejects(verify('account', null, null, {message:'Offline'}), /Offline/);
  const original = {balance:{ad:{active_level:2},other:{active_level:3}}, account:{test:{active_level:1}}};
  assert.deepEqual(withoutChallengeProgress(original, 'balance', 'ad'),
    {balance:{other:{active_level:3}}, account:original.account});
  assert.equal(original.balance.ad.active_level, 2);
});

test('cloud challenge deletion repairs only an unchanged enable flag after progress disappears', async () => {
  for (const scenario of ['repair', 'atomic', 'concurrent', 'stale-progress']) {
    const account = {challenge_enabled:true, updated_at:'before'};
    let progress = {updated_at:'progress'};
    let writes = 0;
    const cloud = {from: () => {
      let patch;
      const query = {
        select: () => query,
        eq: () => query,
        single: async () => ({data:{...account}}),
        update: value => { patch = value; return query; },
        maybeSingle: async () => {
          assert.deepEqual(patch, {challenge_enabled:false});
          Object.assign(account, patch);
          writes++;
          return {data:{id:'account'}};
        },
      };
      return query;
    }};
    const storage = {
      read: async () => ({data:progress}),
      remove: async (scope, id, user, revision) => {
        assert.equal(revision, 'progress');
        if (scenario !== 'stale-progress') progress = null;
        if (scenario === 'atomic') account.challenge_enabled = false;
        if (scenario === 'concurrent') account.updated_at = 'changed';
        return {error:null};
      },
    };
    const attempt = removeCloudChallenge(cloud, storage, 'balance', 'account', 'user', 'progress');
    if (scenario === 'concurrent' || scenario === 'stale-progress') {
      await assert.rejects(attempt, /changed during deletion|progress still exists/);
      assert.equal(account.challenge_enabled, true);
    } else {
      await attempt;
      assert.equal(account.challenge_enabled, false);
    }
    assert.equal(writes, scenario === 'repair' ? 1 : 0);
  }
});


test('a new challenge card gets the confirmed settings even after missing the save event', () => {
  const empty = {activeLevel:1, automation:null, baseRevision:null};
  const saved = {activeLevel:1, baseRevision:'2026-12-11T22:04:39Z',
    automation:{mode:'adaptive', adaptiveRiskPct:15, adaptiveDrawdownPct:60, rewardRatio:2.5, levelCount:20}};
  const other = {activeLevel:3};
  const snapshot = withChallengeProgress({balance:{other}}, 'balance', 'new', saved);
  assert.equal(preferChallengeProgress(empty, snapshot.balance.new), saved);
  assert.equal(snapshot.balance.other, other);
  const newer = {...saved, baseRevision:'2026-12-11T22:05:00Z'};
  assert.equal(preferChallengeProgress(newer, snapshot.balance.new), newer);
});
