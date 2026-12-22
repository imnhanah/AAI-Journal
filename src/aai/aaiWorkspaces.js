// AAI across workspaces: answer from the workspace a question names, or from all of them.
// Only the member's own workspaces are ever passed in (the ones already loaded on their profile).

const norm = text => String(text || '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
const ALL = /\b(all|every|each)\s+(of\s+)?(my\s+)?workspaces?\b|\bacross\s+(all\s+)?(my\s+)?workspaces?\b|\bwhich workspace\b|\bmy workspaces\b|\bworkspaces\b/;

// Skills whose answers belong to one workspace (and so carry a workspace label).
export const WORKSPACE_SKILLS = new Set(['week', 'markups-today', 'needs-review', 'challenge', 'account', 'loss-left', 'mistake']);

// "how's workspace B doing", "trades needing review in gold" → that workspace; "across my workspaces" → all.
export function matchWorkspace(question, workspaces = []) {
  const q = norm(question);
  if (!q || !workspaces.length) return null;
  if (ALL.test(q) && workspaces.length > 1) return { all: true, question: String(question).replace(/\b(across|in|for|on)?\s*(all|every|each)?\s*(of\s+)?(my\s+)?workspaces?\b/ig, ' ').replace(/\s+/g, ' ').trim() };
  let best = null, bestScore = 0;
  for (const workspace of workspaces) {
    const name = norm(workspace.name);
    if (!name) continue;
    let score = 0;
    if (new RegExp(`\\b${name.replace(/\s+/g, '\\s+')}\\b`).test(q)) score = 100 + name.length;
    else {
      const parts = name.split(' ').filter(part => part.length >= 3 && !['account', 'workspace', 'the', 'my'].includes(part));
      const said = q.split(' ').filter(word => word.length >= 3);
      // Partial names: a word the member typed is the start of a word in the name ("fract" → Fractal Flow).
      const hits = parts.filter(part => said.some(word => part === word || part.startsWith(word)));
      if (hits.length) score = hits.reduce((total, part) => total + part.length, 0);
      // "workspace B": a one-letter or short name right after the word workspace
      const short = q.match(/\bworkspace\s+([a-z0-9]{1,3})\b/);
      if (short && name === short[1]) score = 100;
    }
    if (score > bestScore) { best = workspace; bestScore = score; }
  }
  if (!best || bestScore < 3) return null;
  const strip = new RegExp(`\\b(in|for|on|from)?\\s*(the\\s+)?(workspace\\s+)?${norm(best.name).split(' ').map(part => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s*')}(\\s+workspace)?\\b`, 'i');
  return { workspace: best, question: String(question).replace(strip, ' ').replace(/\s+/g, ' ').trim() || question };
}

// The same context AAI always uses, but for another of the member's workspaces.
export function scopeContext(ctx, workspace) {
  if (!workspace || workspace.id === ctx.currentWorkspaceId) return ctx;
  const id = workspace.id;
  let balance = NaN; try { balance = Number(ctx.balanceOf?.(workspace)); } catch { balance = NaN; }
  return {
    ...ctx,
    account: workspace, accountName: workspace.name, accountBalance: balance,
    trades: workspace.trades || [],
    markups: (ctx.allMarkups || []).filter(item => item.accountId === id),
    reviews: (ctx.allReviews || []).filter(item => !item.accountId || item.accountId === id),
    guardrails: null, otherWorkspace: true,
    get challenges() { try { return ctx.challengesFor?.(workspace) || []; } catch { return []; } },
  };
}

const pnl = trade => Number(trade?.pnl) || 0;
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const weekStart = now => { const d = new Date(now); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d; };

// Totals and comparisons across every workspace on the member's profile.
export function allWorkspacesAnswer(skillId, ctx, { tradesToReview } = {}) {
  const list = (ctx.workspaces || []).filter(Boolean);
  if (list.length < 2) return null;
  const money = value => ctx.fmtMoney ? ctx.fmtMoney(value) : String(value);
  const closed = trades => (trades || []).filter(trade => !ctx.isRunning?.(trade));
  if (skillId === 'week') {
    const from = ymd(weekStart(ctx.now || new Date()));
    const rows = list.map(workspace => {
      const week = closed(workspace.trades).filter(trade => String(trade.closeDate || trade.date || '').slice(0, 10) >= from);
      const net = week.reduce((total, trade) => total + pnl(trade), 0), wins = week.filter(trade => pnl(trade) > 0).length;
      return { name: workspace.name, workspaceId: workspace.id, net, count: week.length, sub: week.length ? `${week.length} ${week.length === 1 ? 'trade' : 'trades'} · ${Math.round(wins / week.length * 100)}% wins` : 'No closed trades yet', value: week.length ? money(net) : '—', tone: net > 0 ? 'profit' : net < 0 ? 'loss' : 'muted', open: { page: 'tradelog', workspaceId: workspace.id } };
    });
    const total = rows.reduce((sum, row) => sum + row.net, 0), count = rows.reduce((sum, row) => sum + row.count, 0);
    return { mood: total >= 0 ? 'win' : 'calm', card: { type: 'compare', title: 'This week', label: 'All workspaces', big: count ? money(total) : '—', bigTone: total > 0 ? 'profit' : total < 0 ? 'loss' : 'muted', caption: `${count} closed ${count === 1 ? 'trade' : 'trades'} across ${list.length} workspaces`, rows }, source: `From Trade Logs · ${list.length} workspaces` };
  }
  if (skillId === 'needs-review') {
    const rows = list.map(workspace => {
      let waiting = 0;
      try { waiting = tradesToReview({ trades: workspace.trades || [], reviews: (ctx.allReviews || []).filter(item => !item.accountId || item.accountId === workspace.id), isRunning: ctx.isRunning || (() => false) }).length; } catch { waiting = 0; }
      return { name: workspace.name, workspaceId: workspace.id, waiting, sub: `${waiting} ${waiting === 1 ? 'trade' : 'trades'}`, value: '', open: { page: 'reviews', workspaceId: workspace.id } };
    }).sort((a, b) => b.waiting - a.waiting);
    const most = rows[0]?.waiting || 0;
    rows.forEach(row => { row.pct = most ? row.waiting / most : 0; });
    const total = rows.reduce((sum, row) => sum + row.waiting, 0);
    return { mood: total ? 'alert' : 'win', card: { type: 'compare', title: 'Waiting for a review', label: 'All workspaces', big: String(total), bigTone: total ? 'warn' : 'profit', caption: total ? `${rows[0].name} has the most to review.` : 'Every trade is reviewed. Nice work.', rows }, source: `From Trade Logs and Reviews · ${list.length} workspaces` };
  }
  if (skillId === 'account') {
    const rows = list.map(workspace => {
      let balance = NaN; try { balance = Number(ctx.balanceOf?.(workspace)); } catch { balance = NaN; }
      const all = closed(workspace.trades), wins = all.filter(trade => pnl(trade) > 0).length;
      return { name: workspace.name, workspaceId: workspace.id, balance, sub: all.length ? `${all.length} trades · ${Math.round(wins / all.length * 100)}% wins` : 'No trades yet', value: Number.isFinite(balance) ? money(balance).replace(/^\+/, '') : '—', open: { page: 'dashboard', workspaceId: workspace.id } };
    });
    const total = rows.reduce((sum, row) => sum + (Number.isFinite(row.balance) ? row.balance : 0), 0);
    return { mood: 'idle', card: { type: 'compare', title: 'Balances', label: 'All workspaces', big: money(total).replace(/^\+/, ''), bigTone: 'accent', caption: `Across ${list.length} workspaces`, rows }, source: `From Finance · ${list.length} workspaces` };
  }
  return null;
}
