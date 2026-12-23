// AAI actions that open the app's own form or view: review the last trade, switch account,
// deposit / withdrawal (fills Finance), and goals (opens Goals). The member always saves.
// Kept light (no network imports) because AAI's main file loads it straight away.
const pnl = trade => Number(trade?.pnl) || 0;
const dateOf = trade => String(trade.closeDate || trade.date || '').slice(0, 10);
const byTime = list => [...list].sort((a, b) => `${dateOf(a)} ${a.closeTime || a.time || ''}`.localeCompare(`${dateOf(b)} ${b.closeTime || b.time || ''}`));
const closed = ctx => (ctx.trades || []).filter(trade => !ctx.isRunning?.(trade));
const tradeName = trade => `${trade.asset || 'Trade'}${trade.direction ? ` ${String(trade.direction).toLowerCase() === 'sell' ? 'Sell' : 'Buy'}` : ''}`;
const money = (ctx, value) => ctx.fmtMoney(value);
const plain = (ctx, value) => String(ctx.fmtMoney(value)).replace(/^\+/, '');

export function parseMoreAction(question, ctx) {
  const q = String(question || '').toLowerCase().replace(/[?!.]+$/, '').trim();
  if (/^(please )?(review|open (the )?review (for|of)) (my )?(last|latest|most recent) trade$/.test(q) || /^review (my )?last trade/.test(q)) return { type: 'review-last' };
  const switched = q.match(/^(?:please )?(?:switch|change|go|move|jump)(?: over)? to (?:my |the )?(.+?)(?: account| balance)?$/);
  if (switched) {
    const name = switched[1].trim();
    const hit = (ctx.balances || []).find(b => b.name.toLowerCase() === name) || (ctx.workspaces || []).find(w => w.name.toLowerCase() === name)
      || (ctx.balances || []).find(b => b.name.toLowerCase().startsWith(name) && name.length >= 2) || (ctx.workspaces || []).find(w => w.name.toLowerCase().startsWith(name) && name.length >= 3);
    if (hit) return { type: 'switch', target: hit, balance: (ctx.balances || []).includes(hit) };
  }
  const cash = q.match(/^(?:please )?(deposit|withdraw|withdrawal|add|take out)\s+\$?\s?(\d+(?:[.,]\d+)?)(?:\s*(?:dollars|usd))?(?:\s+(?:to|into|from|in)\s+(?:my |the )?(.+?)(?: account| balance)?)?$/);
  if (cash) return { type: 'cash', kind: /withdraw|take out/.test(cash[1]) ? 'withdrawal' : 'deposit', amount: Number(cash[2].replace(',', '.')), to: cash[3] || '' };
  if (/^(?:please )?(?:set|add|new|create)? ?(?:a |my )?goals?\b\s*[:,-]?\s*(.+)/.test(q) && /\b(trades?|loss|losses|profit|win|r\b|\$|%|week|month|year)\b/.test(q)) return { type: 'goal', text: String(question).replace(/^\s*(please )?(set|add|new|create)?\s*(a |my )?goals?\s*[:,-]?\s*/i, '').trim() };
  return null;
}

export function runMoreAction(action, ctx, handlers) {
  if (!action) return null;
  if (action.type === 'review-last') {
    const last = byTime(closed(ctx)).pop();
    if (!last) return { mood: 'calm', lead: 'You don’t have a closed trade to review yet.', source: 'Action · Review' };
    const ok = handlers.openReviewFor?.(last.id);
    return ok === false ? { mood: 'calm', lead: 'I couldn’t open Review right now. Try from the Review page.', source: 'Action · Review' }
      : { mood: 'idle', lead: `Opening the review for ${tradeName(last)} (${dateOf(last)}${last.closeTime ? ` ${last.closeTime}` : ''}, ${money(ctx, pnl(last))}).`, source: 'Action · Review' };
  }
  if (action.type === 'switch') {
    const ok = action.balance ? handlers.switchBalance?.(action.target.id) : handlers.switchWorkspace?.(action.target.id);
    if (ok === false) return { mood: 'calm', lead: `You’re already on ${action.target.name}.`, source: 'Action · account' };
    return { mood: 'win', lead: action.balance ? `Switched the Dashboard to ${action.target.name}.` : `Switched to the ${action.target.name} workspace.`, source: 'Action · account', actions: [{ label: 'Open Dashboard', open: 'dashboard' }] };
  }
  if (action.type === 'cash') {
    const balance = action.to ? (ctx.balances || []).find(b => b.name.toLowerCase() === action.to.toLowerCase() || b.name.toLowerCase().startsWith(action.to.toLowerCase())) : null;
    if (action.to && !balance && (ctx.balances || []).length > 1) return { mood: 'calm', lead: `I can’t find an account called “${action.to}”. Your accounts: ${(ctx.balances || []).map(b => b.name).join(', ')}.`, source: 'Action · Finance' };
    const ok = handlers.openFinance?.({ type: action.kind, amount: action.amount, balanceId: balance?.id || null });
    if (ok === false) return { mood: 'calm', lead: 'Finance isn’t available for your account right now.', source: 'Action · Finance' };
    return { mood: 'idle', lead: `I filled in a ${plain(ctx, action.amount)} ${action.kind}${balance ? ` ${action.kind === 'deposit' ? 'to' : 'from'} ${balance.name}` : ''}. Check it in Finance, then save.`, source: 'Nothing is saved until you tap Save' };
  }
  if (action.type === 'goal') {
    handlers.openPage?.('goals');
    return { mood: 'idle', lead: `Opening Goals. Add this as your goal: “${action.text}”.`, note: 'Goals is a step-by-step planner, so I open it for you instead of filling it in.', source: 'Action · Goals' };
  }
  return null;
}
