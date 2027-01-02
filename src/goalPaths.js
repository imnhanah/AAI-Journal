// Balance against the goals path, month by month: the path starts at the year's opening balance and
// steps up by each month's goal (a challenge's level pace, or a normal account's monthly goal amount).
import {accountLinks, goalTargets, pnlBetween, yearStartBalance} from './goalsModel.js';

export function accountGrowth(account, goals, year, now = new Date()) {
  const links = accountLinks(goals, account, year);
  const t = links.any ? goalTargets(account, year, links) : null;
  const start = yearStartBalance(account, year);
  const lastMonth = year < now.getFullYear() ? 11 : year > now.getFullYear() ? -1 : now.getMonth();
  const real = [start], goal = [start];
  let balance = start, path = start;
  for (let m = 0; m < 12; m++) {
    if (m <= lastMonth) { balance += pnlBetween(account, new Date(year, m, 1), new Date(year, m + 1, 1)); real.push(balance); }
    path += t ? t.month(m) : 0; goal.push(path);
  }
  const labels = Array.from({length: 12}, (_, m) => links.M[m]?.title || (t && t.month(m) > 0 ? `+${Math.round(t.month(m))}` : ''));
  return {id: account.id, name: account.name, currency: String(account.baseCurrency || 'USD'), start, real, goal, hasGoals: !!t && t.yearly > 0, labels, challenge: (links.M || []).some(g => String(g?.id || '').startsWith('auto:'))};
}

// Several accounts in one currency add up; an account's share of the path is its own goals.
export function combinedGrowth(list) {
  if (!list.length) return null;
  const n = Math.max(...list.map(a => a.real.length));
  const add = key => Array.from({length: key === 'real' ? n : 13}, (_, i) => list.reduce((sum, a) => sum + (a[key][i] ?? a[key][a[key].length - 1]), 0));
  return {id: 'all', name: 'All accounts', currency: list[0].currency, start: add('real')[0], real: add('real'), goal: add('goal'), hasGoals: list.some(a => a.hasGoals), labels: Array(12).fill(''), challenge: false};
}

export const asGrowthPct = a => ({...a, real: a.real.map(v => a.start > 0 ? (v / a.start - 1) * 100 : 0), goal: a.goal.map(v => a.start > 0 ? (v / a.start - 1) * 100 : 0)});
