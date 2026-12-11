// Display only. Plan growth and trading returns use the captured start.
// Risk and reward are per trade, relative to the level or live Adaptive balance.
const decimals = new Intl.NumberFormat(undefined,{minimumFractionDigits:2,maximumFractionDigits:2});
export function rate(value,base=100,signed=false) {
  if (!Number.isFinite(value) || !Number.isFinite(base) || base<=0) return '—';
  const percent=value/base*100;
  if (!Number.isFinite(percent)) return '—';
  return (signed && percent>0 ? '+' : '') + decimals.format(percent) + '%';
}

export function challengeDisplay(percent,startingBalance,fmt) {
  return {
    percent,
    balance:value=>percent ? rate(value-startingBalance,startingBalance,true) : fmt(value),
    risk:(row,amount=row.risk)=>percent ? rate(row.riskPct) : fmt(amount),
    profit:(row,amount=row.profit)=>percent ? rate(row.profitPct) : fmt(amount),
    growth:net=>rate(net,startingBalance,true),
    count:(value,total)=>percent ? rate(value,total) : value,
  };
}

// How far the projected Adaptive finish sits from the fixed goal, for the
// "Projected finish" line under the challenge target.
export function projectedFinishGap(goal, projected) {
  const g = Number(goal), p = Number(projected);
  if (!(g > 0) || !Number.isFinite(p)) return null;
  const pct = Math.round(Math.abs(p - g) / g * 1000) / 10;
  const tone = pct === 0 ? 'on' : p > g ? 'ahead' : 'behind';
  return {tone, label: tone === 'on' ? 'on plan' : tone === 'ahead' ? `${pct}% ahead of plan` : `${pct}% behind plan`};
}

