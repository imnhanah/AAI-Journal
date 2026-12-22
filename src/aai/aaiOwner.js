// AAI Owner tools. Only ever used when the person asking is an Owner; members never reach this.
// Reading member activity needs the Owner-only database functions (supabase/aai_owner_migration.sql).

const lower = text => String(text || '').toLowerCase();

// Member switches AAI can change through the Administration Center (after the Owner unlocks it).
export const MEMBER_SWITCHES = [
  { field: 'aai_allowed', label: 'AAI', words: ['aai', 'the coach', 'the robot'] },
  { field: 'live_sync_allowed', label: 'Live sync', words: ['live sync', 'mt5 sync', 'trade sync', 'auto sync'] },
  { field: 'goals_allowed', label: 'Goals', words: ['goals', 'goal'] },
  { field: 'features.strategy_testing', label: 'Strategy Testing', words: ['strategy testing', 'strategy test', 'backtest', 'backtesting'] },
  { field: 'features.case_studies', label: 'Case Studies', words: ['case studies', 'case study'] },
  { field: 'features.challenge', label: 'Challenge', words: ['challenge', 'challenges'] },
  { field: 'features.finance', label: 'Finance', words: ['finance'] },
  { field: 'features.trade_logs', label: 'Trade Logs', words: ['trade logs', 'trade log', 'logging trades'] },
];

const NAME = "([a-z][a-z'’.-]*(?:\\s+[a-z][a-z'’.-]*)?)";
function controlOf(text) {
  const t = lower(text).replace(/[?!.]+$/, '').trim();
  const feature = MEMBER_SWITCHES.find(item => item.words.some(word => new RegExp(`\\b${word}\\b`).test(t)));
  if (!feature) return null;
  const off = /\b(turn|switch|toggle)\s+(\w+\s+)*?off\b|\boff\b|\b(remove|revoke|take away|block|disable|stop|cut)\b/.test(t);
  const on = /\b(turn|switch)\s+(\w+\s+)*?on\b|\b(give|allow|enable|unlock|grant|let)\b/.test(t);
  if (!off && !on) return null;
  const words = feature.words.map(word => word.replace(/\s+/g, '\\s+')).join('|');
  const name = (t.match(new RegExp(`\\bfor\\s+${NAME}\\s*$`)) || t.match(new RegExp(`\\b(?:give|allow|let|grant|remove|revoke|block)\\s+${NAME}(?:'s|’s)?\\s+(?:access|to|from|use|on)\\b`)) || t.match(new RegExp(`\\bfrom\\s+${NAME}\\s*$`)) || t.match(new RegExp(`(?:${words})\\s+(?:off|on)\\s+(?:for\\s+)?${NAME}\\s*$`)) || [])[1];
  if (!name) return null;
  const clean = name.replace(/\s+(access|use|to|from)$/, '').replace(/['’]s$/, '').trim();
  if (!clean || ['me', 'everyone', 'all', 'members'].includes(clean)) return null;
  return { kind: 'control', field: feature.field, label: feature.label, on: on && !off ? true : !off, name: clean };
}

// What an Owner is asking for, or null.
export function parseOwnerQuestion(text) {
  const raw = String(text || '').trim();
  const t = lower(raw);
  const announce = raw.match(/^\s*announce\s*[:,-]?\s*([\s\S]+)$/i);
  if (announce && announce[1].trim()) return { kind: 'announce', body: announce[1].trim() };
  if (/\b(active|my|current|show|list|see)\b.*\bannouncements?\b|^announcements?\??$/.test(t)) return { kind: 'announcements' };
  if (/\b(asking|asked)\s+(most|the most)|\btop questions\b|\bmost asked\b|\bwhat (are|do) members ask\b/.test(t)) return { kind: 'top' };
  if (/\bused aai\b|\busing aai\b|\baai (use|usage)\b/.test(t)) return { kind: 'activity', mode: 'aai' };
  if (/\b(hasn'?t|haven'?t|has not|have not|didn'?t|not)\b.*\b(log(ged)?|took|taken|made|placed)\b.*\btrades?\b|\bno trades? this week\b/.test(t)) return { kind: 'activity', mode: 'trade' };
  if (/\b(hasn'?t|haven'?t|has not|have not|didn'?t|not)\b.*\b(log(ged)?\s*in|sign(ed)?\s*in|logins?|been on|opened)\b|\bwho('s| is)? (active|quiet|inactive)\b|\binactive members\b/.test(t)) return { kind: 'activity', mode: 'signin' };
  return controlOf(raw);
}

const pad = n => String(n).padStart(2, '0');
const weekStart = now => { const d = new Date(now); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d; };
const initials = name => String(name || '?').split(/[\s._-]+/).filter(Boolean).slice(0, 2).map(part => part[0]).join('').toUpperCase() || '?';
export function when(value, now = new Date()) {
  if (!value) return 'never';
  const d = new Date(value); if (Number.isNaN(d.getTime())) return 'never';
  const today = new Date(now); today.setHours(0, 0, 0, 0);
  const day = new Date(d); day.setHours(0, 0, 0, 0);
  const diff = Math.round((today - day) / 86400000);
  if (diff <= 0) return `Today, ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  if (diff === 1) return 'Yesterday';
  if (diff < 7) return d.toLocaleDateString(undefined, { weekday: 'short' });
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

// Active this week vs quiet, from the Owner-only member activity.
export function activityCard(rows, mode, { now = new Date(), selfId = null } = {}) {
  const people = (rows || []).filter(row => row.user_id !== selfId);
  const from = weekStart(now).getTime();
  const sub = row => `Last sign-in ${when(row.last_sign_in_at, now)} · last trade ${row.last_trade_at ? when(row.last_trade_at, now) : 'none yet'}`;
  const toRow = (row, quiet, tag) => ({ id: row.user_id, initials: initials(row.name), name: row.name || row.email, sub: sub(row), tag, quiet });
  if (mode === 'aai') {
    const used = people.filter(row => row.aai_today);
    return { type: 'members', title: 'AAI today', ring: { pct: people.length ? used.length / people.length : 0, label: `${used.length} of ${people.length}`, caption: 'members used AAI today' },
      listTitle: used.length ? 'Used AAI today' : '', rows: used.map(row => toRow(row, false, when(row.last_sign_in_at, now))), empty: 'Nobody has used AAI yet today.' };
  }
  const stamp = row => Date.parse(mode === 'trade' ? row.last_trade_at : row.last_sign_in_at) || 0;
  const quiet = people.filter(row => stamp(row) < from), active = people.filter(row => stamp(row) >= from);
  return { type: 'members', title: mode === 'trade' ? 'Trades this week' : 'Sign-ins this week', active: active.length, quiet: quiet.length,
    listTitle: quiet.length ? (mode === 'trade' ? 'No trade this week' : 'Not signed in this week') : '',
    rows: quiet.map(row => toRow(row, true, mode === 'trade' ? (row.last_trade_at ? when(row.last_trade_at, now) : 'No trades') : when(row.last_sign_in_at, now))),
    empty: mode === 'trade' ? 'Every member logged a trade this week.' : 'Every member signed in this week.' };
}

// Most-asked topics (counts only) and the questions AAI couldn't answer yet.
export function questionsCard(topics, waiting, labelFor = id => id) {
  const most = (topics || []).filter(row => !['unanswered', 'action', 'guide', 'taught'].includes(row.topic)).slice(0, 5).map(row => ({ text: labelFor(row.topic), count: Number(row.uses) || 0 }));
  const groups = new Map();
  for (const row of waiting || []) {
    const key = lower(row.question).replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
    if (!key) continue;
    const group = groups.get(key) || { text: String(row.question).trim(), count: 0 };
    group.count++; groups.set(key, group);
  }
  const unanswered = [...groups.values()].sort((a, b) => b.count - a.count).slice(0, 5);
  return { type: 'questions', window: 'Last 30 days', most, unanswered };
}

// Members whose name or email matches what the Owner typed ("Kofi", "ama", "Ama Owusu").
export function findMembers(rows, name) {
  const q = lower(name).trim();
  if (!q) return [];
  const exact = [], partial = [];
  for (const row of rows || []) {
    const full = lower(row.name), email = lower(row.email), local = email.split('@')[0];
    const first = full.split(/\s+/)[0];
    if (full === q || first === q || local === q) exact.push(row);
    else if (full.includes(q) || local.includes(q.replace(/\s+/g, ''))) partial.push(row);
  }
  return exact.length ? exact : partial;
}
