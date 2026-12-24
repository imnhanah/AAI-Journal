// Teach AAI storage. Taught answers: every member reads, only Owners write (enforced by RLS).
// Waiting questions: any member can add theirs; only Owners can read or remove them.
// Until the migration is applied the tables don't exist; every call then reports `unavailable` and AAI keeps working.
import { supabase } from '../supabaseClient.js';

const CACHE_KEY = 'tj:aai-taught:v1';
const missing = error => /42p01|42883|pgrst205|pgrst202|does not exist|schema cache|could not find the (table|function)/.test(`${error?.code || ''} ${error?.message || ''}`.toLowerCase());
const fail = (error, fallback) => ({ error: error?.message || fallback, unavailable: missing(error) });
export const cleanKeywords = list => [...new Set((Array.isArray(list) ? list : String(list || '').split(',')).map(word => String(word).trim().toLowerCase()).filter(Boolean))].slice(0, 30);

export function cachedTaughtAnswers() {
  try { const rows = JSON.parse(localStorage.getItem(CACHE_KEY) || '[]'); return Array.isArray(rows) ? rows : []; } catch { return []; }
}

export async function loadTaughtAnswers() {
  try {
    const { data, error } = await supabase.from('aai_answers').select('id,question,answer,keywords,updated_at').order('updated_at', { ascending: false }).limit(500);
    if (error) return { ...fail(error, 'Could not load taught answers'), rows: cachedTaughtAnswers() };
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(data || [])); } catch { /* cache is optional */ }
    return { rows: data || [] };
  } catch (error) { return { ...fail(error, 'Could not load taught answers'), rows: cachedTaughtAnswers() }; }
}

export async function saveTaughtAnswer({ id, question, answer, keywords }) {
  const row = { question: String(question || '').trim().slice(0, 300), answer: String(answer || '').trim().slice(0, 4000), keywords: cleanKeywords(keywords) };
  if (row.question.length < 3 || !row.answer) return { error: 'Write the question and the answer first.' };
  try {
    const query = id ? supabase.from('aai_answers').update(row).eq('id', id) : supabase.from('aai_answers').insert(row);
    const { data, error } = await query.select('id,question,answer,keywords,updated_at').single();
    return error ? fail(error, 'Could not save the answer') : { row: data };
  } catch (error) { return fail(error, 'Could not save the answer'); }
}

export async function deleteTaughtAnswer(id) {
  try { const { error } = await supabase.from('aai_answers').delete().eq('id', id); return error ? fail(error, 'Could not delete the answer') : { ok: true }; }
  catch (error) { return fail(error, 'Could not delete the answer'); }
}

const sent = new Set();
// Saves a question AAI couldn't answer. Each question is sent once per session.
export async function logUnansweredQuestion(question) {
  const text = String(question || '').trim().slice(0, 300);
  const key = text.toLowerCase();
  if (text.length < 3 || sent.has(key)) return { ok: true };
  sent.add(key);
  try { const { error } = await supabase.from('aai_questions').insert({ question: text }); return error ? fail(error, 'Could not save the question') : { ok: true }; }
  catch (error) { return fail(error, 'Could not save the question'); }
}

export async function loadWaitingQuestions() {
  try {
    const { data, error } = await supabase.from('aai_questions').select('id,question,created_at').order('created_at', { ascending: false }).limit(200);
    return error ? { ...fail(error, 'Could not load questions'), rows: [] } : { rows: data || [] };
  } catch (error) { return { ...fail(error, 'Could not load questions'), rows: [] }; }
}

export async function dismissQuestion(id) {
  try { const { error } = await supabase.from('aai_questions').delete().eq('id', id); if (error) return fail(error, 'Could not remove the question');
    // AAI's count drops straight away once a question is answered or dismissed.
    try { window.dispatchEvent(new Event('tj:aai-questions-changed')); } catch { /* no window */ }
    return { ok: true }; }
  catch (error) { return fail(error, 'Could not remove the question'); }
}

// AAI's personal switch (Profile → Show AAI). Kept on the account so it follows the member to every device; on by default.
const SHOW_EVENT = 'tj:aai-visible';
export const showAAIFrom = metadata => metadata?.show_aai !== false;
export async function setShowAAI(show) {
  window.dispatchEvent(new CustomEvent(SHOW_EVENT, { detail: !!show }));
  try { const { error } = await supabase.auth.updateUser({ data: { show_aai: !!show } }); return error ? { error: error.message } : { ok: true }; }
  catch (error) { return { error: error?.message || 'Could not save' }; }
}
// Card style for AAI's answers (Profile → AAI card style): Glow by default, saved on the member's account.
const STYLE_EVENT = 'tj:aai-card-style';
export const cardStyleFrom = metadata => metadata?.aai_card_style === 'slim' ? 'slim' : 'glow';
export async function setAAICardStyle(style) {
  const next = style === 'slim' ? 'slim' : 'glow';
  window.dispatchEvent(new CustomEvent(STYLE_EVENT, { detail: next }));
  try { const { error } = await supabase.auth.updateUser({ data: { aai_card_style: next } }); return error ? { error: error.message } : { ok: true }; }
  catch (error) { return { error: error?.message || 'Could not save' }; }
}
export const onCardStyleChange = handler => { const listener = event => handler(event.detail === 'slim' ? 'slim' : 'glow'); window.addEventListener(STYLE_EVENT, listener); return () => window.removeEventListener(STYLE_EVENT, listener); };
export const onShowAAIChange = handler => { const listener = event => handler(!!event.detail); window.addEventListener(SHOW_EVENT, listener); return () => window.removeEventListener(SHOW_EVENT, listener); };

const isoDay = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
// ---- once per trigger: remembered on this device and on the member's account (so phone and computer agree) ----
const seenKey = userId => `tj:aai-seen:${userId}`;
const keep = keys => {
  const cutoff = isoDay(new Date(Date.now() - 21 * 86400000));
  return keys.filter(key => { const date = key.match(/\d{4}-\d\d-\d\d/); return !date || date[0] >= cutoff; }).slice(-120);
};
export function createSeenStore(userId, fromAccount) {
  let local = [];
  try { local = JSON.parse(localStorage.getItem(seenKey(userId)) || '[]'); } catch { local = []; }
  const set = new Set(keep([...(Array.isArray(local) ? local : []), ...(Array.isArray(fromAccount) ? fromAccount : [])]));
  let timer = null;
  const save = () => {
    const list = keep([...set]);
    try { localStorage.setItem(seenKey(userId), JSON.stringify(list)); } catch { /* optional */ }
    clearTimeout(timer);
    timer = setTimeout(() => { supabase.auth.updateUser({ data: { aai_seen: list } }).catch(() => {}); }, 4000);
  };
  return {
    has: key => set.has(key),
    add: key => { if (!key || set.has(key)) return; set.add(key); save(); },
    // Challenge signatures: the last state AAI saw for each challenge, so it can tell when one changes.
    sig: name => [...set].reverse().find(key => key.startsWith(`sig:${name}=`))?.split('=')[1] || null,
    setSig: (name, sig) => { [...set].filter(key => key.startsWith(`sig:${name}=`)).forEach(key => set.delete(key)); set.add(`sig:${name}=${sig}`); save(); },
  };
}

// Coach moments switch (Profile → Coach moments): on by default, saved on the member's account.
const COACH_EVENT = 'tj:aai-coach';
export const coachFrom = metadata => metadata?.aai_coach !== false;
export async function setAAICoach(on) {
  window.dispatchEvent(new CustomEvent(COACH_EVENT, { detail: !!on }));
  try { const { error } = await supabase.auth.updateUser({ data: { aai_coach: !!on } }); return error ? { error: error.message } : { ok: true }; }
  catch (error) { return { error: error?.message || 'Could not save' }; }
}
// Pop-up sounds (Profile → AAI sounds): on by default, Soft bell by default, saved on the member's account.
const SOUND_EVENT = 'tj:aai-sound';
const SOUND_IDS = ['bell', 'pluck', 'air', 'greet'];
export const soundFrom = metadata => ({ on: metadata?.aai_sound_on !== false, sound: SOUND_IDS.includes(metadata?.aai_sound) ? metadata.aai_sound : 'bell' });
export async function setAAISound(next) {
  const value = { on: next?.on !== false, sound: SOUND_IDS.includes(next?.sound) ? next.sound : 'bell' };
  window.dispatchEvent(new CustomEvent(SOUND_EVENT, { detail: value }));
  try { const { error } = await supabase.auth.updateUser({ data: { aai_sound_on: value.on, aai_sound: value.sound } }); return error ? { error: error.message } : { ok: true }; }
  catch (error) { return { error: error?.message || 'Could not save' }; }
}
export const onAAISoundChange = handler => { const listener = event => handler(event.detail); window.addEventListener(SOUND_EVENT, listener); return () => window.removeEventListener(SOUND_EVENT, listener); };
export const onCoachChange = handler => { const listener = event => handler(!!event.detail); window.addEventListener(COACH_EVENT, listener); return () => window.removeEventListener(COACH_EVENT, listener); };


// ---- Owner tools (need supabase/aai_owner_migration.sql; until then each call reports `unavailable`) ----
// Usage counts: the topic AAI answered with (e.g. 'week'), never the words the member typed.
let usageOff = false;
export function logAAIUse(topic) {
  if (usageOff || !/^[a-z0-9-]{1,40}$/.test(String(topic || ''))) return;
  supabase.rpc('aai_log_use', { p_topic: topic }).then(({ error }) => { if (error && missing(error)) usageOff = true; }, () => {});
}
// Owners only (the database refuses anyone else).
export async function loadMemberActivity() {
  try { const { data, error } = await supabase.rpc('aai_member_activity'); return error ? { ...fail(error, 'Could not load member activity'), rows: [] } : { rows: data || [] }; }
  catch (error) { return { ...fail(error, 'Could not load member activity'), rows: [] }; }
}
export async function loadTopTopics(days = 30) {
  try { const { data, error } = await supabase.rpc('aai_top_topics', { p_days: days }); return error ? { ...fail(error, 'Could not load question counts'), rows: [] } : { rows: data || [] }; }
  catch (error) { return { ...fail(error, 'Could not load question counts'), rows: [] }; }
}
// AAI announcements: every member reads the active ones; only Owners write or switch them off.
export async function loadActiveAnnouncements() {
  try { const { data, error } = await supabase.from('aai_announcements').select('id,body,author_name,created_at').eq('active', true).order('created_at', { ascending: false }).limit(5); return error ? { ...fail(error, 'Could not load announcements'), rows: [] } : { rows: data || [] }; }
  catch (error) { return { ...fail(error, 'Could not load announcements'), rows: [] }; }
}
export async function createAnnouncement(body, authorName) {
  const text = String(body || '').trim().slice(0, 240);
  if (!text) return { error: 'Write the announcement first.' };
  try { const { data, error } = await supabase.from('aai_announcements').insert({ body: text, author_name: String(authorName || '').trim().slice(0, 60) || null }).select('id,body,created_at').single(); return error ? fail(error, 'Could not send the announcement') : { row: data }; }
  catch (error) { return fail(error, 'Could not send the announcement'); }
}
export async function removeAnnouncement(id) {
  try { const { error } = await supabase.from('aai_announcements').update({ active: false }).eq('id', id); return error ? fail(error, 'Could not remove the announcement') : { ok: true }; }
  catch (error) { return fail(error, 'Could not remove the announcement'); }
}
