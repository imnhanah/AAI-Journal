// AAI chat history, kept on this device only (nothing goes to the database). The last 30 chats,
// each with its messages, so "View history" can reopen them. Buttons that ran code are dropped,
// because code can't be saved; buttons that open a page or ask a question still work.
const LIMIT = 30, FEED_LIMIT = 40;
const keyOf = userId => `tj:aai-chats:${userId}`;
const greetKeyOf = userId => `tj:aai-greeted:${userId}`;

export function readHistory(userId, storage = globalThis.localStorage) {
  try { const saved = JSON.parse(storage?.getItem(keyOf(userId)) || 'null'); return saved && Array.isArray(saved.chats) ? saved : { current: null, chats: [] }; }
  catch { return { current: null, chats: [] }; }
}
function writeHistory(userId, history, storage = globalThis.localStorage) {
  try { storage?.setItem(keyOf(userId), JSON.stringify(history)); } catch { /* storage full or blocked: history is optional */ }
}
// A feed entry that can be saved: no code, no typing animation.
export function savable(entry) {
  if (!entry || (entry.role !== 'me' && !entry.block)) return null;
  const at = Number.isFinite(entry.at) ? { at: entry.at } : {};
  if (entry.role === 'me') return { id: entry.id, role: 'me', text: String(entry.text || ''), ...at };
  const block = JSON.parse(JSON.stringify(entry.block));
  if (Array.isArray(entry.block.actions)) block.actions = entry.block.actions.filter(action => action.open || action.ask).map(({ label, open, ask }) => ({ label, open, ask }));
  return { id: entry.id, role: entry.role, block, ...at };
}
export function saveChat(userId, chat, storage = globalThis.localStorage) {
  if (!userId || !chat?.id) return;
  const feed = (chat.feed || []).map(savable).filter(Boolean).slice(-FEED_LIMIT);
  const questions = feed.filter(entry => entry.role === 'me');
  if (!questions.length) return;
  const history = readHistory(userId, storage);
  const row = { id: chat.id, title: questions[0].text.slice(0, 80), count: questions.length, at: chat.at || Date.now(), updated: Date.now(), feed };
  history.chats = [row, ...history.chats.filter(item => item.id !== chat.id)].slice(0, LIMIT);
  history.current = chat.id;
  writeHistory(userId, history, storage);
}
export function setCurrentChat(userId, id, storage = globalThis.localStorage) { const history = readHistory(userId, storage); history.current = id; writeHistory(userId, history, storage); }
export function currentChat(userId, storage = globalThis.localStorage) { const history = readHistory(userId, storage); return history.chats.find(item => item.id === history.current) || null; }

// Today / Yesterday / Earlier, newest first, with an optional search.
export function groupChats(chats, { query = '', now = new Date() } = {}) {
  const q = String(query || '').trim().toLowerCase();
  const start = new Date(now); start.setHours(0, 0, 0, 0);
  const yesterday = start.getTime() - 864e5;
  const match = chat => !q || chat.title.toLowerCase().includes(q) || chat.feed.some(entry => String(entry.text || entry.block?.lead || '').toLowerCase().includes(q));
  const groups = [['Today', []], ['Yesterday', []], ['Earlier', []]];
  for (const chat of [...chats].sort((a, b) => b.updated - a.updated).filter(match)) groups[chat.updated >= start.getTime() ? 0 : chat.updated >= yesterday ? 1 : 2][1].push(chat);
  return groups.filter(([, list]) => list.length);
}

// The greeting shows once per trading session (Tokyo, London, New York AM/PM, Sydney): this remembers the last one.
export function greetedSession(userId, storage = globalThis.localStorage) { try { return storage?.getItem(greetKeyOf(userId)) || ''; } catch { return ''; } }
export function markGreeted(userId, sessionKey, storage = globalThis.localStorage) { try { storage?.setItem(greetKeyOf(userId), sessionKey); } catch { /* optional */ } }
