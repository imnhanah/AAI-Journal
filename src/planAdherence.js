// What following your own rules is worth: trades whose rule checklist was fully ticked
// versus trades where at least one rule was missed. Trades with no checklist are left out
// of the comparison and only counted as "unchecked".
export const MIN_SIDE = 5;

export function planAdherence(trades = []) {
  const blank = () => ({n: 0, pnl: 0, wins: 0});
  const followed = blank(), missed = blank(), missCount = {};
  const recent = [];
  (trades || []).forEach((trade) => {
    const rules = trade?.ruleEvaluations || [];
    if (!rules.length) { recent.push('u'); return; }
    const pnl = Number(trade.pnl) || 0;
    const ok = rules.every((rule) => rule.checked);
    const side = ok ? followed : missed;
    side.n += 1; side.pnl += pnl; if (pnl > 0) side.wins += 1;
    recent.push(ok ? 'f' : 'm');
    if (!ok) rules.filter((rule) => !rule.checked).forEach((rule) => {
      const name = rule.name || 'Unnamed rule';
      missCount[name] = (missCount[name] || 0) + 1;
    });
  });
  const finish = (side) => ({...side, pnl: Math.round(side.pnl * 100) / 100, winRate: side.n ? Math.round(side.wins / side.n * 100) : 0});
  const top = Object.entries(missCount).sort((a, b) => b[1] - a[1])[0];
  const checked = followed.n + missed.n;
  const result = {
    total: (trades || []).length,
    checked,
    unchecked: (trades || []).length - checked,
    followed: finish(followed),
    missed: finish(missed),
    enough: followed.n >= MIN_SIDE && missed.n >= MIN_SIDE,
    topMissed: top ? {name: top[0], count: top[1]} : null,
    recent: recent.slice(-12),
  };
  result.title = !checked ? 'No rule checks yet'
    : !result.enough ? 'Too early to compare'
    : result.followed.pnl > result.missed.pnl ? 'Following your rules pays'
    : 'Rules are not separating your results yet';
  return result;
}
