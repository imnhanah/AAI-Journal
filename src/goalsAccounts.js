// Turns journal workspaces into the trading accounts Goals works with. Read only.
// A standard workspace is one trading account and keeps its own id.
// A multi-balance workspace becomes one trading account per active balance, id "workspaceId::balanceId".
import {activeBalances, isMultiBalanceWorkspace} from './balanceModel.js';
import {currentBalance, startingBalance} from './goalsModel.js';
import {balanceResultNetPnl} from './balanceResultPnl.js';

const num = v => Number.isFinite(Number(v)) ? Number(v) : 0;
export const accountLabel = a => !a ? '' : a.solo || !a.workspaceName ? a.name : `${a.workspaceName} › ${a.name}`;

export function collectTradingAccounts(workspaces, accountFigures) {
  const live = (workspace, balanceId) => {
    if (!accountFigures) return {};
    try { const n = accountFigures(workspace, balanceId || null)?.tradingBalance; return typeof n === 'number' && Number.isFinite(n) ? {goalsLiveBalance:n} : {}; } catch { return {}; }
  };
  const out = [];
  (workspaces || []).forEach(ws => {
    try {
      if (!ws?.id) return;
      const balances = isMultiBalanceWorkspace(ws) ? (activeBalances(ws) || []) : [];
      if (balances.length < 1) { out.push({...ws, ...live(ws), workspaceId: ws.id, workspaceName: ws.name, solo: true}); return; }
      balances.forEach((b, i) => {
        const trades = (ws.trades || []).flatMap(t => {
          const r = (t.balanceResults || []).find(x => x.balanceId === b.id);
          if (!r && (t.balanceResults?.length || i > 0)) return [];
          const pnl = r ? balanceResultNetPnl(r) : num(t.pnl);
          return [{...t, pnl}];
        });
        const g = b.goals || {};
        out.push({
          ...live(ws, b.id), id: `${ws.id}::${b.id}`, name: String(b.name || `Account ${i + 1}`), workspaceId: ws.id, workspaceName: ws.name, balanceId: b.id, solo: false,
          baseCurrency: b.baseCurrency || ws.baseCurrency || 'USD', balance: num(b.startingBalance), trades,
          yearlyGoalPct: g.yearlyGoalPct, monthlyGoalPct: g.monthlyGoalPct,
          yearlyGoalAmount: g.yearlyGoalAmount, monthlyGoalAmount: g.monthlyGoalAmount,
          yearlyGoalSource: g.yearlyGoalSource, monthlyGoalSource: g.monthlyGoalSource,
        });
      });
    } catch { /* a damaged workspace is skipped, never breaks the page */ }
  });
  return out;
}

// What to write to Account Settings so its goal matches an amount set in Goals.
// Settings keeps percent of the live balance; a standard workspace also keeps the amount itself.
export function goalsPatch(account, {yearly, monthly}) {
  const live = currentBalance(account), base = live > 0 ? live : startingBalance(account);
  const one = (name, amount) => {
    if (amount == null || !Number.isFinite(Number(amount)) || !(Number(amount) > 0)) return {};
    const pct = base > 0 ? +(Number(amount) / base * 100).toFixed(4) : 0;
    return account.balanceId ? {[`${name}GoalPct`]: pct} : {[`${name}GoalPct`]: pct, [`${name}GoalAmount`]: +Number(amount).toFixed(2), [`${name}GoalSource`]: 'amount'};
  };
  return {...one('yearly', yearly), ...one('monthly', monthly)};
}

// What to write to Account Settings to clear its yearly and/or monthly goal.
export function goalsClearPatch(account, {yearly, monthly}) {
  const one = name => account.balanceId ? {[`${name}GoalPct`]: 0} : {[`${name}GoalPct`]: 0, [`${name}GoalAmount`]: 0, [`${name}GoalSource`]: 'pct'};
  return {...(yearly ? one('yearly') : {}), ...(monthly ? one('monthly') : {})};
}
