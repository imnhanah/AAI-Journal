// AAI coach moments: short, calm tips in the small bubble beside the AAI button.
// Read-only: every line comes from the member's own journal. Nothing here changes journal data.
// A moment: { key, label, tone?, steps: [{ text, link?: { label, open } }] }. `key` makes it show once per trigger.
import { tradesToReview } from '../tradeNotices.js';
import { routineDayKey } from '../dailyRoutine.js';
import { getCalendarWeek } from '../forexFactory.js';
import { costliestMistake, mistakeCosts } from '../mistakeCosts.js';

const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const pnl = trade => Number(trade?.pnl) || 0;
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const spell = n => ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][n] || String(n);
const DAY_NAMES = ['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays'];
const dayOf = trade => String(trade?.closeDate || trade?.date || '').slice(0, 10);
const openDay = trade => String(trade?.date || '').slice(0, 10);
const order = list => [...list].sort((a, b) => `${a.date || ''} ${a.time || ''}`.localeCompare(`${b.date || ''} ${b.time || ''}`));
const closedTrades = ctx => (ctx.trades || []).filter(trade => !ctx.isRunning?.(trade));
const win = trade => pnl(trade) > 0;
const rate = list => list.length ? list.filter(win).length / list.length * 100 : 0;
const money = (ctx, value) => ctx.fmtMoney ? ctx.fmtMoney(value) : `${value >= 0 ? '+' : ''}${value.toFixed(2)}`;
const rOf = trade => { const value = Number(trade?.realizedRr); return trade?.realizedRr === '' || trade?.realizedRr == null || !Number.isFinite(value) ? null : value; };
const fmtR = value => `${value > 0 ? '+' : ''}${Math.round(value * 10) / 10}R`;
// The day's result in R when every trade has its R filled in, otherwise in money.
export const resultText = (ctx, list) => {
  const rs = list.map(rOf);
  return rs.length && rs.every(value => value != null) ? fmtR(rs.reduce((a, b) => a + b, 0)) : money(ctx, list.reduce((a, t) => a + pnl(t), 0));
};
const p = text => `<span class="p">${text}</span>`;
const l = text => `<span class="l">${text}</span>`;
const em = text => `<strong>${text}</strong>`;
const signed = (ctx, list) => { const text = resultText(ctx, list); return /^-|^−/.test(text) ? l(text) : p(text); };

// Process, from what the member ticked when logging: every rule ticked and no mistake tags = followed the plan.
export const ruleState = trade => {
  const rules = Array.isArray(trade?.ruleEvaluations) ? trade.ruleEvaluations : [];
  const mistakes = Array.isArray(trade?.mistakes) ? trade.mistakes.filter(Boolean) : [];
  if (!rules.length && !mistakes.length) return 'unknown';
  return mistakes.length || rules.some(rule => !rule.checked) ? 'broke' : 'followed';
};
// The member's own mistake tag about the stop, e.g. "Moved SL early".
export const movedStop = trade => (trade?.mistakes || []).some(tag => /\bstop\b|\bsl\b|stop[- ]?loss/i.test(String(tag)));

function weekStart(now) { const d = new Date(now); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d; }
export const weekKey = now => ymd(weekStart(now));
const partOfDay = now => now.getHours() < 12 ? 'Good morning' : now.getHours() < 17 ? 'Good afternoon' : 'Good evening';

// 1. Daily greeting: hello, then the one thing that matters most next.
export async function greetingMoment(ctx, { evening = false } = {}) {
  const now = ctx.now || new Date();
  const hello = { text: `${partOfDay(now)}${ctx.firstName ? `, ${ctx.firstName}` : ''}` };
  const next = evening && eveningSteps(ctx) ? null : await nextThing(ctx);
  return { key: `greet:${ymd(now)}`, label: 'Daily greeting', steps: next ? [hello, next] : [hello], tone: next?.tone };
}

async function nextThing(ctx) {
  const now = ctx.now || new Date();
  const g = ctx.guardrails;
  if (g?.tradeEntryLocked) return { label: 'Firm stop', tone: 'stop', text: `Your loss limit is hit. Trading is closed until it resets.`, link: { label: 'See your limits', open: 'challenge' } };
  try {
    const week = await getCalendarWeek(0);
    const soon = (week?.events || []).filter(event => event.impact === 'high' && Date.parse(event.isoDate) > now.getTime() && Date.parse(event.isoDate) - now.getTime() <= 2 * 3600000)
      .sort((a, b) => Date.parse(a.isoDate) - Date.parse(b.isoDate))[0];
    if (soon) return { label: 'Next up', text: `High-impact news at ${em(new Date(soon.isoDate).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }))}: ${soon.currency} ${soon.title}. Careful around it.`, link: { label: 'Open News', open: 'news' } };
  } catch { /* news is optional */ }
  try {
    const waiting = tradesToReview({ trades: ctx.trades || [], reviews: ctx.reviews || [], isRunning: ctx.isRunning || (() => false) });
    if (waiting.length) {
      const y = new Date(now); y.setDate(y.getDate() - 1);
      const fromYesterday = waiting.filter(trade => dayOf(trade) === ymd(y)).length;
      return { label: 'Next up', text: fromYesterday === waiting.length ? `You have ${em(plural(fromYesterday, 'trade'))} from yesterday to review.` : `You have ${em(plural(waiting.length, 'trade'))} waiting for a review.`, link: { label: 'Open Reviews', open: 'reviews' } };
    }
  } catch { /* skip */ }
  const day = now.getDay();
  if (day !== 0 && day !== 6 && ctx.routine?.enabled !== false && ctx.routine?.completions && !ctx.routine.completions[routineDayKey(now)]?.completedAt) return { label: 'Next up', text: 'Your Start Day routine is due before you trade.', link: { label: 'Open Dashboard', open: 'dashboard' } };
  const near = nearPass(ctx);
  if (near) return { label: 'Next up', text: near.text, link: { label: 'Open Challenge', open: 'challenge' } };
  if (day !== 0 && day !== 6 && !(ctx.markups || []).some(markup => String(markup.date || '').slice(0, 10) === ymd(now))) return { label: 'Next up', text: 'No markup yet today. Plan before you trade.', link: { label: 'Open Markups', open: 'markups' } };
  return null;
}

function nearPass(ctx) {
  let list = []; try { list = ctx.challenges || []; } catch { list = []; }
  for (const item of list) {
    if (!item?.state || item.complete || item.failed) continue;
    const toGo = item.target - item.balance;
    if (toGo > 0 && item.winTarget > 0 && toGo <= item.winTarget * 0.35) return { item, text: `You’re ${em(money(ctx, toGo).replace(/^\+/, ''))} from passing level ${item.level} on ${item.name}.` };
  }
  return null;
}

// 2. "Can I trade?": a nudge when Log trade opens. It never blocks; the app's own loss limit is the only hard stop.
export function canTradeMoment(ctx) {
  const now = ctx.now || new Date();
  const today = ymd(now);
  const g = ctx.guardrails;
  const key = id => `trade:${today}:${id}`;
  if (g?.tradeEntryLocked) return { key: key('locked'), label: 'Firm stop', tone: 'stop', steps: [{ text: 'You’ve hit your daily loss limit. Trading is closed for today. Come back fresh tomorrow.', link: { label: 'See your limits', open: 'challenge' } }] };
  const todays = order(closedTrades(ctx).filter(trade => dayOf(trade) === today));
  const losses = todays.filter(trade => pnl(trade) < 0);
  if (g?.dailyLossLimitPct && g.dailyLossCap > 0) {
    const left = Math.max(0, g.dailyLossCap + Math.min(0, Number(g.dailyPnl) || 0));
    if (left < g.dailyLossCap * 0.3) return { key: key('cap'), label: 'Before you trade', steps: [{ text: `You can only lose ${em(money(ctx, left).replace(/^\+/, ''))} more today. Only take an ${em('A+ setup')}.`, link: { label: 'See your limits', open: 'challenge' } }] };
  }
  if (todays.length >= 2 && losses.length) return { key: key(`count-${todays.length}`), label: 'Before you trade', steps: [{ text: `You’ve taken ${em(`${spell(todays.length)} trades`)} today and ${losses.length === 1 ? 'one was a loss' : `${losses.length} were losses`}. Reconsider your next trade, and only take an ${em('A+ setup')}.`, link: { label: 'See today’s trades', open: 'tradelog' } }] };
  // Risk above plan: recent losses bigger than the challenge's planned risk for this level.
  let list = []; try { list = ctx.challenges || []; } catch { list = []; }
  const plan = list.find(item => item?.state && !item.complete && !item.failed && item.risk > 0);
  if (plan) {
    const recent = order(closedTrades(ctx)).filter(trade => pnl(trade) < 0).slice(-3);
    const avg = recent.length >= 2 ? recent.reduce((a, t) => a + Math.abs(pnl(t)), 0) / recent.length : 0;
    if (avg > plan.risk * 1.25) return { key: key('risk'), label: 'Before you trade', steps: [{ text: `Your recent losses average ${l(money(ctx, -avg))}, above your plan risk of ${em(money(ctx, plan.risk).replace(/^\+/, ''))}. Cut your size.`, link: { label: 'Open Challenge', open: 'challenge' } }] };
  }
  const last = todays[todays.length - 1];
  if (last && pnl(last) < 0 && last.closeTime) {
    const [h, m] = String(last.closeTime).split(':').map(Number);
    const mins = (now.getHours() * 60 + now.getMinutes()) - (h * 60 + m);
    if (mins >= 0 && mins < 30) return { key: key('cooldown'), label: 'Before you trade', steps: [{ text: `Your last trade was a loss ${plural(mins, 'minute')} ago. Take a breath before the next one.`, link: { label: 'See today’s trades', open: 'tradelog' } }] };
  }
  return null;
}

// 3. After a review: react to the process, not just the result.
export function reviewMoment(ctx, review) {
  const trade = (ctx.trades || []).find(item => item.id === review?.tradeId);
  if (!trade) return null;
  const key = `review:${review.id || trade.id}`;
  const link = { label: 'Open review', open: 'reviews' };
  if (movedStop(trade)) {
    const start = ymd(weekStart(ctx.now || new Date()));
    const count = closedTrades(ctx).filter(item => dayOf(item) >= start && movedStop(item)).length;
    if (count >= 2) return { key, label: 'After your review', steps: [{ text: `You moved your stop again. That’s the ${em(['', 'first', 'second', 'third', 'fourth', 'fifth'][count] || `${count}th`)} time this week.`, link: { label: 'See those trades', open: 'tradelog' } }] };
  }
  const state = ruleState(trade);
  const result = signed(ctx, [trade]);
  const tag = (trade.mistakes || []).find(Boolean);
  if (state === 'followed' && pnl(trade) > 0) return { key, label: 'After your review', steps: [{ text: `Clean trade. You followed your plan, ${result}.`, link }] };
  if (state === 'followed') return { key, label: 'After your review', steps: [{ text: 'Good loss. You kept to your rules, and that’s the job.', link }] };
  if (state === 'broke' && pnl(trade) > 0) return { key, label: 'After your review', steps: [{ text: `A win, but you broke a rule${tag ? ` (${em(tag)})` : ''}. Wins like this build bad habits.`, link }] };
  if (state === 'broke') return { key, label: 'After your review', steps: [{ text: `This loss came with a broken rule${tag ? ` (${em(tag)})` : ''}. Note what you’ll do differently next time.`, link }] };
  // No rule ticks or mistake tags on this trade: AAI can't judge the process yet, so it says how (at most once a week).
  return { key: `review-setup:${weekKey(ctx.now || new Date())}`, label: 'After your review', steps: [{ text: `Review saved, ${result}. Tick your rules when you log a trade, and I’ll tell you if you followed your plan.`, link: { label: 'Open Journal Setup', open: 'management' } }] };
}

// 4. Evening wrap-up: the day in one line, plus anything left to do.
function eveningSteps(ctx) {
  const now = ctx.now || new Date();
  const today = ymd(now);
  const todays = closedTrades(ctx).filter(trade => dayOf(trade) === today);
  if (!todays.length) return null;
  const states = todays.map(ruleState);
  const broke = states.filter(state => state === 'broke').length;
  const plan = states.every(state => state === 'followed') ? ', and you stuck to your plan' : broke ? `, and ${broke === todays.length ? 'every one' : plural(broke, 'trade')} broke a rule` : '';
  const steps = [{ label: 'Evening wrap-up', text: `${plural(todays.length, 'trade').replace(/^\d+/, n => ['', 'One', 'Two', 'Three', 'Four', 'Five'][n] || n)} today, ${signed(ctx, todays)}${plan}.` }];
  try {
    const waiting = tradesToReview({ trades: todays, reviews: ctx.reviews || [], isRunning: ctx.isRunning || (() => false) });
    if (waiting.length) steps.push({ label: 'Still to do', text: waiting.length === todays.length ? 'You haven’t reviewed today’s trades yet.' : `${plural(waiting.length, 'trade')} from today still ${waiting.length === 1 ? 'needs' : 'need'} a review.`, link: { label: 'Open Reviews', open: 'reviews' } });
  } catch { /* skip */ }
  if (steps.length === 1) steps[0].link = { label: 'See today’s trades', open: 'tradelog' };
  return steps;
}
export function eveningMoment(ctx) {
  const now = ctx.now || new Date();
  if (now.getHours() < 17) return null;
  const steps = eveningSteps(ctx);
  return steps ? { key: `evening:${ymd(now)}`, label: 'Evening wrap-up', steps } : null;
}

// 5. Weekly pattern: one insight, only when the numbers back it up.
export const PATTERN_MIN_TRADES = 20, PATTERN_MIN_GROUP = 5, PATTERN_MIN_GAP = 15;
// The mistake tag that cost the most this month. Null when too few trades are tagged.
export function costliestMistakeThisMonth(ctx) {
  const now = ctx.now || new Date();
  const month = ymd(now).slice(0, 7);
  const top = costliestMistake(mistakeCosts(closedTrades(ctx).filter(trade => dayOf(trade).slice(0, 7) === month)));
  return top ? { ...top, text: `Fix: ${em(top.tag.toLowerCase())} cost you ${em(money(ctx, Math.abs(top.pnl)).replace(/^\+/, ''))} this month (${plural(top.count, 'time')}).` } : null;
}
export function weeklyPattern(ctx) {
  const now = ctx.now || new Date();
  // A tagged mistake with a real cost comes first: it's the member's own label on their own trades.
  const mistake = costliestMistakeThisMonth(ctx);
  if (mistake) return { key: `week:${weekKey(now)}`, label: 'This week’s pattern', steps: [{ text: mistake.text, link: { label: 'Open Review', open: 'reviews' } }] };
  const all = order(closedTrades(ctx)).slice(-200);
  if (all.length < PATTERN_MIN_TRADES) return null;
  const found = [];
  const compare = (inside, outside, make) => {
    if (inside.length < PATTERN_MIN_GROUP || outside.length < PATTERN_MIN_GROUP) return;
    const gap = rate(outside) - rate(inside);
    if (Math.abs(gap) >= PATTERN_MIN_GAP) found.push({ gap: Math.abs(gap), ...make(gap, Math.round(rate(inside)), Math.round(rate(outside))) });
  };
  // Weekday that loses most
  for (let d = 1; d <= 5; d++) compare(all.filter(t => new Date(`${openDay(t)}T12:00:00`).getDay() === d), all.filter(t => new Date(`${openDay(t)}T12:00:00`).getDay() !== d), (gap, a, b) => gap > 0
    ? { text: `You lose most on ${em(DAY_NAMES[d])}: they win ${a}% of the time, other days ${b}%.`, link: { label: 'Open Analytics', open: 'analytics' } } : { text: `${em(DAY_NAMES[d])} are your best days: ${a}% wins, other days ${b}%.`, link: { label: 'Open Analytics', open: 'analytics' } });
  // Late trades
  const hour = t => Number(String(t.time || '').slice(0, 2));
  const timed = all.filter(t => /^\d\d:/.test(String(t.time || '')));
  compare(timed.filter(t => hour(t) >= 15), timed.filter(t => hour(t) < 15), (gap, a, b) => gap > 0 ? { text: `Your trades after ${em('3pm')} win less: ${a}% against ${b}% earlier in the day.`, link: { label: 'Open Analytics', open: 'analytics' } } : null);
  // Marked up in advance
  compare(all.filter(t => !t.premarketMarkupId), all.filter(t => t.premarketMarkupId), (gap, a, b) => gap > 0 ? { text: `Trades you marked up in advance win ${em(`${b}%`)} of the time; the rest win ${em(`${a}%`)}.`, link: { label: 'Open Markups', open: 'markups' } } : null);
  // Morning routine
  const completions = ctx.routine?.completions || {};
  if (Object.keys(completions).length >= 5) compare(all.filter(t => !completions[openDay(t)]?.completedAt), all.filter(t => completions[openDay(t)]?.completedAt), (gap, a, b) => gap > 0 ? { text: `When you skip your morning routine you win ${em(`${a}%`)}; with it, ${em(`${b}%`)}.`, link: { label: 'Open Dashboard', open: 'dashboard' } } : null);
  // First vs second trade of the day
  const nth = new Map(); const firsts = [], seconds = [];
  all.forEach(t => { const n = (nth.get(openDay(t)) || 0) + 1; nth.set(openDay(t), n); if (n === 1) firsts.push(t); else if (n === 2) seconds.push(t); });
  compare(seconds, firsts, (gap, a, b) => gap > 0 ? { text: `Your second trade of the day does worse than your first: ${a}% wins against ${b}%.`, link: { label: 'Open Trade Logs', open: 'tradelog' } } : null);
  // After a big win
  const wins = all.filter(win); const avgWin = wins.length ? wins.reduce((a, t) => a + pnl(t), 0) / wins.length : 0;
  const afterBig = all.filter((t, i) => i > 0 && avgWin > 0 && pnl(all[i - 1]) >= avgWin * 1.5);
  if (afterBig.length >= PATTERN_MIN_GROUP && rate(afterBig) <= 40 && rate(all) - rate(afterBig) >= PATTERN_MIN_GAP) found.push({ gap: rate(all) - rate(afterBig), text: `After a big win, your next trade is usually a loss (${em(`${afterBig.filter(t => !win(t)).length} of ${afterBig.length}`)} times). Slow down after a win.`, link: { label: 'Open Analytics', open: 'analytics' } });
  // Moving the stop on losers
  const losers = all.filter(t => pnl(t) < 0); const moved = losers.filter(movedStop);
  if (losers.length >= PATTERN_MIN_GROUP && moved.length >= 3 && moved.length / losers.length >= 0.5) found.push({ gap: moved.length / losers.length * 100, text: `You move your stop on most losing trades (${em(`${moved.length} of ${losers.length}`)}).`, link: { label: 'Open Psychology', open: 'psychology' } });
  const best = found.filter(item => item.text).sort((a, b) => b.gap - a.gap)[0];
  return best ? { key: `week:${weekKey(now)}`, label: 'This week’s pattern', steps: [{ text: best.text, link: best.link }] } : null;
}

// 6. Challenge coaching: when a challenge changes (a level passed, failed, or close to passing).
export const challengeSig = item => `${item.level}|${item.passed}|${item.failed ? 1 : 0}|${item.complete ? 1 : 0}`;
export function challengeMoment(ctx, item, before) {
  if (!item?.state) return null;
  const sig = challengeSig(item);
  const link = { label: 'Open Challenge', open: 'challenge' };
  const base = `challenge:${item.name}:${sig}`;
  if (before && before !== sig) {
    const [lvl, passed, failed] = before.split('|').map(Number);
    if (item.complete) return { key: base, label: 'Challenge', steps: [{ text: `You finished the ${em(item.name)} challenge. Every level passed.`, link }] };
    if (item.failed && !failed) return { key: base, label: 'Challenge', steps: [{ text: `${em(item.name)} stopped on level ${item.level}. Reset, and bring your risk back to plan.`, link }] };
    if (item.passed > passed || item.level > lvl) {
      const left = item.levels - item.passed;
      return { key: base, label: 'Challenge', steps: [{ text: `You passed level ${item.passed} on ${em(item.name)}. ${item.winTarget ? `Level ${item.level} next: one win of ${p(money(ctx, item.winTarget))} passes it.` : `${plural(left, 'level')} to go.`}`, link }] };
    }
  }
  const toGo = item.target - item.balance;
  if (!item.complete && !item.failed && toGo > 0 && item.winTarget > 0 && toGo <= item.winTarget * 0.35) return { key: `challenge-near:${item.name}:${item.level}`, label: 'Challenge', steps: [{ text: `You’re ${em(money(ctx, toGo).replace(/^\+/, ''))} from passing level ${item.level} on ${item.name}.`, link }] };
  return null;
}

// The journal tells AAI about a moment: Log trade opened, or a review saved.
export const MOMENT_EVENT = 'tj:aai-moment';
export const signalMoment = (kind, detail = {}) => { try { window.dispatchEvent(new CustomEvent(MOMENT_EVENT, { detail: { kind, ...detail } })); } catch { /* none */ } };
