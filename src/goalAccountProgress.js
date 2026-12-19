import {goalAuto, periodRange, pnlBetween, yearStartBalance, ymd, addDays} from './goalsModel.js';

const cents = value => Math.round((value + Number.EPSILON) * 100) / 100;
const finite = value => value !== null && value !== '' && Number.isFinite(Number(value)) ? Number(value) : null;
const sumKnown = values => values.every(value => value !== null) ? cents(values.reduce((sum, value) => sum + value, 0)) : null;
const numberPct = (actual, target) => target > 0 ? Math.round(actual / target * 1000) / 10 : null;
const dateOf = item => String(item?.date || item?.createdAt || '').slice(0, 10);
const before = (workspace, date) => ({...workspace,
  trades: (workspace.trades || []).filter(trade => dateOf(trade) && dateOf(trade) < date),
  financeMovements: (workspace.financeMovements || []).filter(item => dateOf(item) && dateOf(item) < date),
});

// Read the same figures as Finance. Never write, persist snapshots, or invent a balance.
function figures(workspace, balanceId, accountFigures) {
  if (!workspace || typeof accountFigures !== 'function') return {balance:null, cash:null};
  try {
    const value = accountFigures(workspace, balanceId || null);
    return {balance:finite(value?.tradingBalance), cash:finite(value?.movementTotal)};
  } catch { return {balance:null, cash:null}; }
}

export function goalFinancialProgress(goal, {accounts = [], workspaces = [], accountFigures, goals = [], now = new Date(), targetFor = null} = {}) {
  if (goal?.type !== 'Number' || !goal.accs?.length || goal.sav) return null;
  const [from, to] = periodRange(goal), start = ymd(from), end = ymd(to);
  const today = ymd(now), future = start > today, finished = end <= today;
  const linked = accounts.filter(account => goal.accs.includes(account.id) || goal.accs.includes(account.workspaceId));
  const missingLinks = goal.accs.filter(id => !linked.some(account => account.id === id || account.workspaceId === id));
  const mixed = new Set(linked.map(account => String(account.baseCurrency || 'USD').toUpperCase())).size > 1;
  const auto = goalAuto(goal, accounts, [], {goals, now, targetFor});
  const rows = linked.map(account => {
    const workspace = workspaces.find(item => item.id === account.workspaceId);
    const current = figures(workspace, account.balanceId, accountFigures);
    const opening = future ? current : figures(workspace && before(workspace, start), account.balanceId, accountFigures);
    const close = future ? current : figures(workspace && before(workspace, end), account.balanceId, accountFigures);
    const cash = future ? 0 : opening.cash === null || close.cash === null ? null : cents(close.cash - opening.cash);
    const actual = cents(pnlBetween(account, from, to));
    const part = auto?.summed ? auto.parts.find(item => item.id === account.id) : null;
    const target = part ? finite(part.target) : goal.tg === 'Amount' ? (linked.length === 1 && !missingLinks.length ? finite(auto?.target) : null)
      : cents(yearStartBalance(account, goal.y) * Number(String(goal.tgv || '').replace(/[^0-9.\-]/g, '')) / 100);
    return {id:account.id, name:account.name, workspaceName:account.workspaceName, solo:account.solo,
      currency:String(account.baseCurrency || 'USD').toUpperCase(), currentBalance:current.balance,
      openingBalance:opening.balance, cash, actual, target,
      percentage:numberPct(actual, target),
      goalBalance:opening.balance !== null && cash !== null && target > 0 ? cents(opening.balance + cash + target) : null};
  });
  const complete = rows.length > 0 && missingLinks.length === 0;
  // Amounts in different currencies are never summed or assigned an arbitrary share.
  const target = complete && !mixed && auto?.target > 0 ? cents(auto.target) : null;
  const actual = complete && !mixed ? cents(rows.reduce((sum, row) => sum + row.actual, 0)) : null;
  const openingBalance = complete && !mixed ? sumKnown(rows.map(row => row.openingBalance)) : null;
  const cash = complete && !mixed ? sumKnown(rows.map(row => row.cash)) : null;
  const currentBalance = complete && !mixed ? sumKnown(rows.map(row => row.currentBalance)) : null;
  const remaining = target !== null ? cents(Math.max(0, target - actual)) : null;
  const surplus = target !== null ? cents(Math.max(0, actual - target)) : null;
  const percentage = target !== null ? numberPct(actual, target) : null;
  return {rows, missingLinks, mixed, complete, future, finished, start, end:ymd(addDays(to, -1)),
    target, actual, currentBalance, openingBalance, cash, remaining, surplus, percentage,
    currency:rows[0]?.currency || 'USD',
    goalBalance:target !== null && openingBalance !== null && cash !== null ? cents(openingBalance + cash + target) : null,
    remainingPct:remaining !== null && openingBalance > 0 ? Math.round(remaining / openingBalance * 10000) / 100 : null,
    carried:cents(auto?.carried || 0),
    state:!complete ? 'unavailable' : mixed ? 'separate-currencies' : target === null ? 'no-target' : surplus > 0 ? 'exceeded' : remaining === 0 ? 'achieved' : 'in-progress'};
}

// Keep completion/parent roll-ups bounded; only the direct trading-profit label shows overachievement.
export function goalDisplayPercent(goal, ctx) {
  const completion = ctx.pct(goal);
  if (ctx.index.kids.get(goal.id)?.length) return completion;
  const auto = ctx.autoOf(goal);
  return auto && !auto.savings && auto.target > 0 ? numberPct(auto.actual, auto.target) : completion;
}
