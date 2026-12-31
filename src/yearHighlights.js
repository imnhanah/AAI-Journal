// Highlights for an annual review, worked out from the trader's own closed trades.
// Everything here describes what happened; nothing is a rule or advice.

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MIN_TRADES = 5;

const classify = (pnl, cap) => Math.abs(pnl) <= cap ? 'be' : pnl > 0 ? 'win' : 'loss';
const label = (value, fallback) => String(value || '').trim() || fallback;
const parseDay = (date) => new Date(`${date}T00:00:00`);

export function formatHighlightDate(date) {
  const day = parseDay(date);
  if (Number.isNaN(day.getTime())) return '';
  return `${DAY_NAMES[day.getDay()].slice(0, 3)} ${day.getDate()} ${MONTH_SHORT[day.getMonth()]}`;
}

function group(list, keyOf, cap) {
  const all = new Map();
  for (const trade of list) {
    const name = keyOf(trade);
    const item = all.get(name) || {name, trades: 0, wins: 0, pnl: 0};
    item.trades += 1;
    item.pnl += trade.pnl;
    if (classify(trade.pnl, cap) === 'win') item.wins += 1;
    all.set(name, item);
  }
  return [...all.values()]
    .map((item) => ({...item, winRate: item.trades ? item.wins / item.trades * 100 : 0}))
    .sort((a, b) => b.pnl - a.pnl || b.trades - a.trades || a.name.localeCompare(b.name));
}

const fallbackMoney = (value) => `${value < 0 ? '−' : '+'}$${Math.abs(Math.round(value)).toLocaleString('en-US')}`;

export function yearHighlights(trades, {cap = 0, money = fallbackMoney} = {}) {
  const list = (Array.isArray(trades) ? trades : [])
    .filter((trade) => trade && trade.date && Number.isFinite(Number(trade.pnl)) && trade.pnl !== '' && trade.pnl !== null)
    .map((trade) => ({...trade, pnl: Number(trade.pnl)}))
    .sort((a, b) => `${a.date} ${a.time || ''}`.localeCompare(`${b.date} ${b.time || ''}`));
  if (!list.length) return null;

  const byDay = new Map();
  for (const trade of list) byDay.set(trade.date, (byDay.get(trade.date) || 0) + trade.pnl);
  const days = [...byDay.entries()].map(([date, pnl]) => ({date, pnl}));
  const best = days.reduce((top, day) => (day.pnl > top.pnl ? day : top), days[0]);
  const worst = days.reduce((low, day) => (day.pnl < low.pnl ? day : low), days[0]);

  let bestRun = 0, run = 0;
  for (const trade of list) {
    run = classify(trade.pnl, cap) === 'win' ? run + 1 : 0;
    bestRun = Math.max(bestRun, run);
  }

  const pairs = group(list, (trade) => label(trade.asset, 'No instrument'), cap);
  const sessions = group(list.filter((trade) => label(trade.entrySession || trade.session, '')), (trade) => label(trade.entrySession || trade.session, ''), cap);
  const weekdays = group(list, (trade) => DAY_NAMES[parseDay(trade.date).getDay()], cap);
  const net = list.reduce((sum, trade) => sum + trade.pnl, 0);

  const insights = [];
  const topSession = sessions[0];
  if (topSession && topSession.trades >= MIN_TRADES && topSession.pnl > 0) {
    const share = net > 0 && topSession.pnl <= net ? Math.round(topSession.pnl / net * 100) : null;
    insights.push({tone: 'good', text: `${topSession.name} was your strongest session: ${topSession.wins} of ${topSession.trades} won${share ? ` and ${share}% of your profit` : ''}.`});
  }
  const topPair = pairs[0];
  if (topPair && topPair.pnl > 0 && topPair.trades >= MIN_TRADES) {
    const rest = pairs.slice(1);
    const restPnl = rest.reduce((sum, item) => sum + item.pnl, 0);
    insights.push({tone: 'good', text: rest.length && restPnl < 0
      ? `${topPair.name} carried the year. Every other instrument together was ${money(restPnl, true)}.`
      : `${topPair.name} was your best instrument: ${topPair.wins} of ${topPair.trades} won.`});
  }
  const weakSession = [...sessions].filter((item) => item !== topSession && item.trades >= MIN_TRADES && item.winRate < 40).sort((a, b) => a.winRate - b.winRate)[0];
  if (weakSession) insights.push({tone: 'watch', text: `${weakSession.name} won ${weakSession.wins} of ${weakSession.trades}. Worth a closer look in your reflection.`});
  const losingDays = weekdays.filter((item) => item.pnl < 0 && item.trades >= 3);
  if (losingDays.length === 1) insights.push({tone: 'watch', text: `${losingDays[0].name}s lost overall (${money(losingDays[0].pnl, true)} over ${losingDays[0].trades} trades).`});
  else if (losingDays.length > 1) insights.push({tone: 'watch', text: `${losingDays.map((item) => `${item.name}s`).join(' and ')} lost overall.`});

  return {
    bestDay: best.pnl > 0 ? best : null,
    worstDay: worst.pnl < 0 ? worst : null,
    bestRun,
    firstDate: list[0].date,
    daysTraded: days.length,
    pairs: pairs.slice(0, 3),
    sessions: sessions.slice(0, 3),
    weekdays: weekdays.slice(0, 2).concat(weekdays.length > 2 && weekdays.at(-1).pnl < 0 ? [weekdays.at(-1)] : weekdays.slice(2, 3)),
    insights: insights.slice(0, 4),
  };
}
