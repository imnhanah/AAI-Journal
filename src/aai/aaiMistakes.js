// AAI's mistake answers: what each tagged mistake cost. Read-only and rule-based; only the member's own trades.
// Kept apart from aaiSkills.js so it has no database imports.
import { MIN_TAGGED_TRADES, allMistakeTagNames, costliestMistake, findTagInText, formatR, mistakeCosts, tagKey, tradeTags } from '../mistakeCosts.js';

const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const tone = value => value > 0 ? 'profit' : value < 0 ? 'loss' : 'muted';
const closed = ctx => (ctx.trades || []).filter(trade => !ctx.isRunning?.(trade));
// Mistake tags: what each one cost. "What's my most costly mistake?" / "How much has moving my stop cost me?"
// This month first; if too few trades are tagged this month, the last 90 days. Never guesses past that.
function mistakeWindows(ctx) {
  const now = ctx.now || new Date();
  const monthFrom = ymd(new Date(now.getFullYear(), now.getMonth(), 1));
  const since = new Date(now); since.setDate(since.getDate() - 90);
  const list = closed(ctx);
  return [
    { name: now.toLocaleDateString(undefined, { month: 'long' }), phrase: 'this month', trades: list.filter(trade => String(trade.date || '').slice(0, 10) >= monthFrom) },
    { name: 'Last 90 days', phrase: 'in the last 90 days', trades: list.filter(trade => String(trade.date || '').slice(0, 10) >= ymd(since)) },
  ].map(window => ({ ...window, costs: mistakeCosts(window.trades) }));
}
const winText = value => value === null || value === undefined ? '—' : `${Math.round(value * 100)}%`;
function mistakeCard(ctx, window, row, title) {
  const others = window.costs.rows.filter(item => item.key !== row.key).slice(0, 3);
  const max = Math.max(1, Math.abs(row.pnl), ...others.map(item => Math.abs(item.pnl)));
  return { type: 'mistake', title, period: window.name, tag: row.tag, big: ctx.fmtMoney(row.pnl), bigTone: tone(row.pnl),
    caption: `${plural(row.count, 'time')}${row.r !== null ? ` · ${formatR(row.r)}` : ''}`,
    withRate: winText(row.winRate), withoutRate: winText(row.winRateWithout),
    rows: others.map(item => ({ name: item.tag, sub: `${plural(item.count, 'time')}${item.r !== null ? ` · ${formatR(item.r)}` : ''}`, value: ctx.fmtMoney(item.pnl), tone: tone(item.pnl), pct: Math.abs(item.pnl) / max })),
    note: window.costs.enough ? '' : `Only ${plural(window.costs.tagged, 'trade')} tagged ${window.phrase}, so read this as a hint, not a pattern.` };
}
export function mistakeAnswer(ctx) {
  const windows = mistakeWindows(ctx);
  const source = 'From your mistake tags · Trade Logs';
  const actions = [{ label: 'Open Review', open: 'reviews' }];
  const asked = findTagInText(ctx.question || '', [...allMistakeTagNames(ctx.account?.mistakeTags), ...closed(ctx).flatMap(tradeTags)]);
  if (asked) {
    const window = windows.find(item => item.costs.rows.some(row => row.key === tagKey(asked)));
    const row = window?.costs.rows.find(item => item.key === tagKey(asked));
    if (!row) return { mood: 'calm', lead: `None of your trades in the last 90 days are tagged “${asked}”, so there’s nothing to add up yet.`, source, actions };
    const lead = row.pnl < 0 ? `${row.tag} cost you ${ctx.fmtMoney(Math.abs(row.pnl)).replace(/^\+/, '')} ${window.phrase}, over ${plural(row.count, 'trade')}.` : `${row.tag} didn’t cost you money ${window.phrase}: ${plural(row.count, 'trade')}, ${ctx.fmtMoney(row.pnl)} in total.`;
    return { mood: row.pnl < 0 ? 'calm' : 'win', lead, card: mistakeCard(ctx, window, row, row.tag), source, actions };
  }
  const window = windows.find(item => costliestMistake(item.costs));
  if (!window) {
    const anyTags = windows[1].costs.tagged;
    if (!anyTags) return { mood: 'calm', lead: 'You haven’t tagged any mistakes in the last 90 days. Tap them in Trade review and I’ll show you what each one costs.', source, actions };
    if (windows[1].costs.tagged < MIN_TAGGED_TRADES) return { mood: 'calm', lead: `Only ${plural(windows[1].costs.tagged, 'trade')} ${windows[1].costs.tagged === 1 ? 'has' : 'have'} a mistake tag in the last 90 days. Tag at least ${MIN_TAGGED_TRADES} and I’ll tell you which mistake costs the most.`, source, actions };
    return { mood: 'win', lead: 'None of your tagged mistakes lost money in the last 90 days.', source, actions };
  }
  const top = costliestMistake(window.costs);
  return { mood: 'calm', lead: `Your most costly mistake ${window.phrase} is “${top.tag}”: ${ctx.fmtMoney(Math.abs(top.pnl)).replace(/^\+/, '')} over ${plural(top.count, 'trade')}.`, card: mistakeCard(ctx, window, top, 'Most costly mistake'), source, actions };
}

