import {supabase} from './supabaseClient.js';

// One notifications record per website login: which app alerts were shown, read and cleared, and the on/off switch.
// Reads use the table; writes go through the revision-guarded function tj_save_user_notices(expected_revision, next_data),
// the same pattern as Goals. If the table is not installed yet the bell keeps working on this device only.
const missing = e => {
  const t = `${e?.code || ''} ${e?.message || ''}`.toLowerCase();
  return /42p01|42883|pgrst202|pgrst205|does not exist|schema cache|could not find the (table|function)/.test(t);
};

export async function loadUserNotices(userId) {
  const {data, error} = await supabase.from('user_notices').select('data,revision').eq('user_id', userId).maybeSingle();
  if (error) return {error: error.message || 'Could not load notifications', unavailable: missing(error)};
  return {data: data?.data ?? null, revision: data?.revision ?? null};
}

export async function saveUserNotices(store, expectedRevision) {
  if (globalThis.__tjCloudWritesPaused === true) return {paused: true};
  const {data, error} = await supabase.rpc('tj_save_user_notices', {expected_revision: expectedRevision ?? null, next_data: store}).single();
  if (error) return {error: error.message || 'Could not save notifications', unavailable: missing(error)};
  if (data?.outcome === 'conflict') return {conflict: true, data: data.data ?? null, revision: data.revision ?? null};
  if (data?.outcome !== 'saved') return {error: 'The save was not confirmed by cloud storage.'};
  return {saved: true, revision: data.revision};
}
