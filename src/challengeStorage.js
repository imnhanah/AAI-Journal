import {journalWriteSafetyEnabled, journalWriteProtocol, writeOperationKey} from './journalWriteSafety.js';
// One storage boundary for every challenge operation. Local mode must never
// contact Supabase, including schema probes and delete/setup flows.
export function createChallengeStorage({ isLocal, local, cloud }) {
  const table = scope => scope === 'balance' ? 'balance_challenge_progress' : 'challenge_progress';
  const column = scope => scope === 'balance' ? 'balance_id' : 'account_id';
  return {
    read: (scope, id, userId) => isLocal()
      ? local.readChallengeProgress(scope, id, userId)
      : cloud.from(table(scope)).select('*').eq(column(scope), id).eq('user_id', userId).maybeSingle(),
    save: async (scope, payload, baseRevision = undefined) => {
      if (isLocal()) return local.saveChallengeProgress(scope,payload);
      if (globalThis.__tjCloudWritesPaused===true) return {error:{message:'Saving is paused for this account.'}};
      if (!journalWriteSafetyEnabled) return cloud.from(table(scope)).upsert(payload,{onConflict:column(scope)});
      if (baseRevision===undefined) return {error:{message:'Load the saved challenge before saving. Your draft is kept.'}};
      const {updated_at:clientTime,...value}=payload;
      const args={kind:scope==='balance'?'balance-challenge':'challenge',target_id:payload[column(scope)],expected_version:baseRevision,value};
      return cloud.rpc('tj_save_progress',{...args,operation_key:await writeOperationKey('challenge',payload.user_id,args),protocol:journalWriteProtocol});
    },
    remove: async (scope,id,userId,baseRevision=undefined) => {
      if(isLocal())return local.deleteChallengeProgress(scope,id,userId);
      if(globalThis.__tjCloudWritesPaused===true)return {error:{message:'Saving is paused for this account.'}};
      if(!journalWriteSafetyEnabled)return cloud.from(table(scope)).delete().eq(column(scope),id).eq('user_id',userId);
      if(baseRevision===undefined)return {error:{message:'Load the saved challenge before deleting it.'}};
      const args={kind:scope==='balance'?'balance-challenge':'challenge',target_id:id,expected_version:baseRevision,value:{remove:true}};
      return cloud.rpc('tj_save_progress',{...args,operation_key:await writeOperationKey('challenge-delete',userId,args),protocol:journalWriteProtocol});
    },
    probe: (scope, id) => isLocal()
      ? Promise.resolve({ error: null })
      : cloud.from(table(scope)).select('automation').eq(column(scope), id).limit(0),
    snapshot: async userId => {
      if (isLocal()) {
        const backup = await local.exportLocalJournal(userId);
        return backup.data.challengeProgress || { account: {}, balance: {} };
      }
      const result = { account: {}, balance: {} };
      for (const scope of ['account', 'balance']) {
        const { data, error } = await cloud.from(table(scope)).select('*').eq('user_id', userId);
        if (error) throw error;
        for (const row of data || []) result[scope][row[column(scope)]] = row;
      }
      return result;
    },
  };
}


// A start form has no loaded revision. Only a successful read can turn
// that unknown revision into a verified empty slot (null).
export async function readChallengeSetupBaseline(storage, scope, id, userId, expectedRevision) {
  const {data, error} = await storage.read(scope, id, userId);
  if (error) throw new Error(error.message || 'Could not load saved challenge progress.');
  if (data ? !data.updated_at || data.updated_at !== expectedRevision : expectedRevision != null) {
    throw new Error('Challenge progress changed elsewhere. Reload the challenge before saving. Your draft is kept.');
  }
  return {progress: data, revision: data?.updated_at ?? null};
}

function activationQuery(cloud, scope, id, userId) {
  const balance = scope === 'balance';
  const table = balance ? 'workspace_balances' : 'accounts';
  return {balance, row: () => cloud.from(table), match: query => query.eq('id', id).eq('user_id', userId)};
}

async function readCloudChallengeActivation(cloud, scope, id, userId) {
  const {balance, row, match} = activationQuery(cloud, scope, id, userId);
  const {data, error} = await match(row().select(balance ? 'challenge_enabled,updated_at' : 'rating_style,updated_at')).single();
  if (error || !data) throw new Error(error?.message || 'Could not verify the saved account.');
  const style = data.rating_style;
  const preferences = !balance && style && style !== 'stars' ? JSON.parse(style) : {};
  return {
    enabled: balance ? data.challenge_enabled === true : preferences.challengeEnabled === true,
    revision: data.updated_at,
    disabledPatch: balance ? {challenge_enabled:false}
      : {rating_style:JSON.stringify({...preferences, challengeEnabled:false})},
  };
}

export async function verifyCloudChallengeDeletion(cloud, storage, scope, id, userId) {
  const [activation, progress] = await Promise.all([
    readCloudChallengeActivation(cloud, scope, id, userId), storage.read(scope, id, userId),
  ]);
  if (progress.error) throw new Error(progress.error.message || 'Could not verify saved challenge progress.');
  if (activation.enabled || progress.data) {
    throw new Error('The cloud still has this challenge enabled or has saved progress. Sync the journal before retrying.');
  }
}

// Some installations acknowledge deletion after removing progress alone.
// Only repair the enable flag if that exact account row remained unchanged.
export async function removeCloudChallenge(cloud, storage, scope, id, userId, expectedProgressRevision) {
  const before = await readCloudChallengeActivation(cloud, scope, id, userId);
  const baseline = await readChallengeSetupBaseline(storage, scope, id, userId, expectedProgressRevision);
  const removed = await storage.remove(scope, id, userId, baseline.revision);
  if (removed.error) throw new Error(removed.error.message || removed.error);
  const progress = await storage.read(scope, id, userId);
  if (progress.error) throw new Error(progress.error.message || 'Could not verify saved challenge progress.');
  if (progress.data) throw new Error('Saved challenge progress still exists. Sync the journal before retrying.');
  const after = await readCloudChallengeActivation(cloud, scope, id, userId);
  if (!after.enabled) return;
  if (!before.enabled || !before.revision || after.revision !== before.revision) {
    throw new Error('The saved account changed during deletion. Sync the journal before retrying.');
  }
  const {row, match} = activationQuery(cloud, scope, id, userId);
  const {data, error} = await match(row().update(after.disabledPatch))
    .eq('updated_at', before.revision).select('id').maybeSingle();
  if (error || !data) throw new Error(error?.message || 'The saved account changed during deletion. Sync the journal before retrying.');
  await verifyCloudChallengeDeletion(cloud, storage, scope, id, userId);
}

export function withoutChallengeProgress(snapshot, scope, id) {
  if (!snapshot?.[scope] || !Object.hasOwn(snapshot[scope], id)) return snapshot;
  const records = {...snapshot[scope]};
  delete records[id];
  return {...snapshot, [scope]:records};
}


// A card for an inactive balance mounts only after setup succeeds. Seed that
// mount from the saved row, even if it missed the live update event.
export function withChallengeProgress(snapshot, scope, id, state) {
  return {...snapshot, [scope]:{...snapshot?.[scope], [id]:state}};
}

export function preferChallengeProgress(cached, seed) {
  if (!cached || !seed) return cached || seed;
  if (!seed.baseRevision) return cached;
  return Date.parse(cached.baseRevision) > Date.parse(seed.baseRevision) ? cached : seed;
}
