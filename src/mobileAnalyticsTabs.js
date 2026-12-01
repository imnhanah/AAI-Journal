// Pure helpers for the phone Analytics tabs (Edge, Rhythm, Risk). AnalyticsPage owns trade scope;
// these only group the trades it hands over.
const dateOf = trade => String(trade.closeDate || trade.date || '');
const pnlOf = trade => Number(trade.pnl) || 0;
const byTime = (a, b) => `${dateOf(a)}${a.time || ''}`.localeCompare(`${dateOf(b)}${b.time || ''}`);
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function weekdayEdge(trades = []) {
  const rows = DAYS.map(label => ({label, pnl:0, count:0}));
  trades.forEach(trade => {
    const date = new Date(`${dateOf(trade).slice(0, 10)}T00:00:00`);
    if (Number.isNaN(date.getTime())) return;
    const row = rows[(date.getDay() + 6) % 7];
    row.pnl += pnlOf(trade); row.count += 1;
  });
  return rows.filter((row, index) => index < 5 || row.count > 0);
}

export function entryHours(trades = []) {
  const hours = Array.from({length:24}, (_, hour) => ({hour, pnl:0, count:0}));
  trades.forEach(trade => {
    const hour = Number(String(trade.time || '').slice(0, 2));
    if (!Number.isInteger(hour) || hour < 0 || hour > 23 || !/^\d{1,2}:\d{2}/.test(String(trade.time || ''))) return;
    hours[hour].pnl += pnlOf(trade); hours[hour].count += 1;
  });
  const used = hours.filter(row => row.count > 0);
  if (!used.length) return [];
  return hours.slice(used[0].hour, used.at(-1).hour + 1);
}

export function currentRun(trades = []) {
  const sorted = [...trades].sort(byTime);
  let kind = null, count = 0;
  for (let index = sorted.length - 1; index >= 0; index -= 1) {
    const value = pnlOf(sorted[index]);
    const next = value > 0 ? 'win' : value < 0 ? 'loss' : null;
    if (!next) break;
    if (!kind) kind = next;
    if (next !== kind) break;
    count += 1;
  }
  return {kind, count};
}

export function weeklyPnl(trades = [], limit = 8) {
  const weeks = {};
  trades.forEach(trade => {
    const date = new Date(`${dateOf(trade).slice(0, 10)}T00:00:00`);
    if (Number.isNaN(date.getTime())) return;
    date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    weeks[key] ||= {key, pnl:0, count:0, label:date.toLocaleDateString(undefined, {month:'short', day:'numeric'})};
    weeks[key].pnl += pnlOf(trade); weeks[key].count += 1;
  });
  return Object.values(weeks).sort((a, b) => a.key.localeCompare(b.key)).slice(-limit);
}

const clamp = value => Math.max(0, Math.min(100, value));
// Same blend the desktop discipline score uses: plans linked to trades and rules ticked.
export function executionScore(trades = [], stats = {}) {
  const linked = trades.length ? trades.filter(trade => trade.premarketMarkupId).length / trades.length * 100 : 0;
  const entries = trades.flatMap(trade => trade.ruleEvaluations || []);
  const rules = entries.length ? entries.filter(entry => entry.checked).length / entries.length * 100 : 0;
  const factors = [
    {label:'Rules followed', value:Math.round(rules)},
    {label:'Plan linked', value:Math.round(linked)},
    {label:'Recovery', value:Math.round(clamp(Number(stats.recovery) || 0))},
    {label:'Consistency', value:Math.round(clamp(Number(stats.consistency) || 0))},
  ];
  return {score:Math.round(clamp(linked * .45 + rules * .55)), factors};
}
