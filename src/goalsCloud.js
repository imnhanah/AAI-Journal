import {supabase} from './supabaseClient.js';

// One Goals record per website login. Reads use the table; writes go through the revision-guarded function
// tj_save_user_goals(expected_revision, next_data), the same pattern as the Case Study Library.
const missing = e => {
  const t = `${e?.code || ''} ${e?.message || ''}`.toLowerCase();
  return /42p01|42883|pgrst202|pgrst205|does not exist|schema cache|could not find the (table|function)/.test(t);
};

export async function loadUserGoals(userId) {
  const {data, error} = await supabase.from('user_goals').select('data,revision,updated_at').eq('user_id', userId).maybeSingle();
  if (error) return {error: error.message || 'Could not load goals', unavailable: missing(error)};
  // null data with no error = the cloud genuinely has nothing yet
  return {data: data?.data ?? null, revision: data?.revision ?? null, updatedAt: data?.updated_at ? Date.parse(data.updated_at) : 0};
}

export async function saveUserGoals(userId, store, expectedRevision) {
  if (globalThis.__tjCloudWritesPaused === true) return {paused: true};
  const {data, error} = await supabase.rpc('tj_save_user_goals', {expected_revision: expectedRevision ?? null, next_data: store}).single();
  if (error) return {error: error.message || 'Could not save goals', unavailable: missing(error)};
  const at = data?.updated_at ? Date.parse(data.updated_at) : Date.now();
  if (data?.outcome === 'conflict') return {conflict: true, data: data.data ?? null, revision: data.revision ?? null, updatedAt: at};
  if (data?.outcome !== 'saved') return {error: 'The save was not confirmed by cloud storage.'};
  return {saved: true, revision: data.revision, updatedAt: at};
}
