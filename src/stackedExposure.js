// Stacked exposure: days where several trades were taken the same way, compared with
// single-trade days, plus a net-by-currency view that only matters once 2+ pairs are traded.
const side = (direction) => /sell|short/i.test(String(direction || '')) ? 'S' : 'B';
const finish = (bucket) => ({
  days: bucket.days,
  trades: bucket.trades,
  pnl: Math.round(bucket.pnl * 100) / 100,
  avg: bucket.trades ? Math.round(bucket.pnl / bucket.trades * 100) / 100 : 0,
});

export function stackedExposure(trades = []) {
  const byDay = new Map();
  (trades || []).forEach((trade) => {
    if (!trade?.date) return;
    if (!byDay.has(trade.date)) byDay.set(trade.date, []);
    byDay.get(trade.date).push(trade);
  });
  const blank = () => ({days: 0, trades: 0, pnl: 0});
  const singles = blank(), stacked = blank(), mixed = blank();
  const stackedList = [];
  [...byDay.entries()].sort(([a], [b]) => a.localeCompare(b)).forEach(([date, list]) => {
    const pnl = list.reduce((sum, trade) => sum + (Number(trade.pnl) || 0), 0);
    const dirs = list.map((trade) => side(trade.direction)).join('');
    const bucket = list.length === 1 ? singles : /^(B+|S+)$/.test(dirs) ? stacked : mixed;
    bucket.days += 1; bucket.trades += list.length; bucket.pnl += pnl;
    if (bucket === stacked) stackedList.push({date, dirs, pnl: Math.round(pnl * 100) / 100});
  });
  const result = {singles: finish(singles), stacked: finish(stacked), mixed: finish(mixed), recent: stackedList.slice(-8)};
  const worst = stackedList.filter((day) => day.pnl < 0).sort((a, b) => a.pnl - b.pnl)[0] || null;
  result.worst = worst;
  result.enough = singles.days >= 3 && stacked.days >= 3;
  result.title = !stacked.days ? 'No stacked days'
    : !result.enough ? 'Not enough days to compare yet'
    : result.singles.avg > result.stacked.avg ? 'Your single-trade days made more per trade'
    : 'Your stacked days are holding up';
  return result;
}

const symbolParts = (asset) => {
  const letters = String(asset || '').toUpperCase().replace(/[^A-Z]/g, '');
  return letters.length >= 6 ? [letters.slice(0, 3), letters.slice(3, 6)] : null;
};

// Net long/short per currency for open trades, or the latest trading day when none are open.
export function currencyExposure(trades = [], isRunning = () => false) {
  const list = (trades || []).filter((trade) => symbolParts(trade?.asset));
  const pairs = new Set(list.map((trade) => symbolParts(trade.asset).join('')));
  const result = {show: pairs.size >= 2, pairs: [...pairs], basis: 'open', rows: [], alert: null};
  if (!result.show) return result;
  let window = list.filter((trade) => isRunning(trade));
  if (!window.length) {
    const last = list.map((trade) => trade.date || '').sort().pop();
    window = list.filter((trade) => (trade.date || '') === last);
    result.basis = 'last day';
  }
  const net = {}, from = {};
  window.forEach((trade) => {
    const [base, quote] = symbolParts(trade.asset);
    const sign = side(trade.direction) === 'S' ? -1 : 1;
    const pair = `${base}/${quote}`;
    [[base, sign], [quote, -sign]].forEach(([code, value]) => {
      net[code] = (net[code] || 0) + value;
      (from[code] ||= new Set()).add(pair);
    });
  });
  result.rows = Object.entries(net).map(([code, value]) => ({code, net: value})).sort((a, b) => Math.abs(b.net) - Math.abs(a.net) || a.code.localeCompare(b.code));
  const overlap = result.rows.find((row) => Math.abs(row.net) >= 2 && from[row.code].size >= 2);
  if (overlap) result.alert = {code: overlap.code, side: overlap.net > 0 ? 'long' : 'short', pairs: [...from[overlap.code]]};
  return result;
}
