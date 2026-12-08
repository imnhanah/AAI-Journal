// Reads the Finance page's savings accounts for the Goals page. Read only: nothing here writes to Finance.
import {savingsOwner, savingsBalance} from './financeScope.js';
import {activeBalances, isMultiBalanceWorkspace} from './balanceModel.js';

const num = v => Number.isFinite(Number(v)) ? Number(v) : 0;
const day = d => String(d || '').slice(0, 10);

export function collectSavings(accounts) {
  const out = [];
  (accounts || []).forEach(account => {
    const list = Array.isArray(account?.savingsAccounts) ? account.savingsAccounts : [];
    list.forEach(saving => {
      try {
        if (!saving?.id) return;
        const owner = savingsOwner(account, saving);
        const balances = activeBalances(account) || [];
        const scoped = isMultiBalanceWorkspace(account);
        const first = balances[0]?.id;
        const ownerBalance = balances.find(b => b.id === owner);
        const balance = savingsBalance(account, saving.id);
        const profits = [];
        (account.trades || []).forEach(trade => {
          if (!trade.closeDate || trade.status === 'open') return;
          const result = (trade.balanceResults || []).find(item => item.balanceId === owner);
          if (scoped && !result && (trade.balanceResults?.length || owner !== first)) return;
          const amount = scoped && result ? num(result.netPnl ?? (num(result.grossPnl) - num(result.commission) - num(result.swap))) : num(trade.pnl);
          profits.push({date: day(trade.closeDate || trade.date), amount});
        });
        const transfers = (account.financeMovements || [])
          .filter(m => m.type === 'transfer' && m.savingsAccountId === saving.id)
          .map(m => ({date: day(m.date), amount: num(m.amount)}));
        out.push({
          id: saving.id, name: String(saving.name || 'Savings'), workspaceId: account.id, workspaceName: account.name, accountName: scoped ? String(ownerBalance?.name || '') : '',
          currency: String(ownerBalance?.baseCurrency || account.baseCurrency || 'USD'),
          saved: typeof balance === 'number' && Number.isFinite(balance) ? balance : null,
          target: Math.max(0, num(saving.target)), rate: Math.max(0, Math.min(100, num(saving.allocationPct))),
          profits, transfers,
        });
      } catch { /* a damaged savings record is skipped, never breaks the page */ }
    });
  });
  return out;
}
