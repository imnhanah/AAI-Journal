// Shapes accountGuardrails() output into what the guardrails cards show.
// Pure: no React, no dates read here except `now`, which the caller passes in.

export const CAUTION_AT = 0.6;
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const SHORT = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

const n = value => Number(value) || 0;
const clamp01 = value => Math.min(1, Math.max(0, value));
const daysIn = (year, month) => new Date(year, month + 1, 0).getDate();
const isLeap = year => new Date(year, 1, 29).getDate() === 29;

export function limitState(pct, hit) {
  if (hit || pct >= 1) return 'stop';
  if (pct >= CAUTION_AT) return 'warn';
  return 'ok';
}

// value/target against how far through the period we are.
export function paceState(value, target, elapsed) {
  if (!(target > 0)) return 'on';
  if (value >= target) return 'done';
  const pace = target * elapsed;
  if (value > 0 && value >= pace * 1.1) return 'ahead';
  if (value >= pace * 0.9) return 'on';
  return 'behind';
}

export const PACE_LABEL = {done:'Goal reached', ahead:'Ahead of pace', on:'On pace', behind:'Behind pace'};

export function guardrailsView(g, {trades = [], now = new Date(), todayKey} = {}) {
  if (!g?.enabled) return null;
  const year = now.getFullYear(), month = now.getMonth();
  const monthKey = `${year}-${String(month + 1).padStart(2, '0')}`, yearKey = String(year);
  const dayKey = todayKey || `${monthKey}-${String(now.getDate()).padStart(2, '0')}`;
  const count = test => trades.filter(trade => test(String(trade?.date || ''))).length;
  const nextMonth = new Date(year, month + 1, 1);
  const resetMonth = `Resets 1 ${SHORT[nextMonth.getMonth()]}`;

  const limits = [];
  if (n(g.dailyLossLimitPct) > 0) {
    const cap = n(g.dailyLossCap), used = Math.max(0, -n(g.dailyPnl)), pct = cap > 0 ? used / cap : (g.dailyLossHit ? 1 : 0);
    limits.push({key:'day', title:'Today', cap, used, left:Math.max(0, cap - used), pct:clamp01(pct), state:limitState(pct, g.dailyLossHit), trades:count(date => date === dayKey), reset:'Resets next trading day'});
  }
  if (n(g.monthlyLossLimitPct) > 0) {
    const cap = n(g.monthlyLossCap), used = Math.max(0, -n(g.monthlyPnl)), pct = cap > 0 ? used / cap : (g.monthlyLossHit ? 1 : 0);
    limits.push({key:'month', title:'This month', cap, used, left:Math.max(0, cap - used), pct:clamp01(pct), state:limitState(pct, g.monthlyLossHit), trades:count(date => date.slice(0, 7) === monthKey), reset:resetMonth});
  }

  const goals = [];
  const monthElapsed = now.getDate() / daysIn(year, month);
  const dayOfYear = Math.floor((new Date(year, month, now.getDate()) - new Date(year, 0, 1)) / 86400000) + 1;
  const yearElapsed = dayOfYear / (isLeap(year) ? 366 : 365);
  if (n(g.monthlyGoalPct) > 0 && n(g.monthlyGoal) > 0) {
    const target = n(g.monthlyGoal), value = n(g.monthlyPnl);
    goals.push({key:'month', title:`${MONTHS[month]} ${year}`, short:MONTHS[month], tone:'profit', value, target, toGo:Math.max(0, target - value), over:Math.max(0, value - target), pct:clamp01(value / target), pacePct:clamp01(monthElapsed), pace:paceState(value, target, monthElapsed), trades:count(date => date.slice(0, 7) === monthKey)});
  }
  if (n(g.yearlyGoalPct) > 0 && n(g.yearlyGoal) > 0) {
    const target = n(g.yearlyGoal), value = n(g.yearlyPnl);
    goals.push({key:'year', title:yearKey, short:yearKey, tone:'blue', value, target, toGo:Math.max(0, target - value), over:Math.max(0, value - target), pct:clamp01(value / target), pacePct:clamp01(yearElapsed), pace:paceState(value, target, yearElapsed), trades:count(date => date.slice(0, 4) === yearKey)});
  }
  if (!limits.length && !goals.length) return null;

  const view = {risk:limits.length > 0, goals, limits, balance:n(g.guardrailBalance)};
  if (limits.length) {
    const hit = limits.find(limit => limit.state === 'stop');
    const state = hit ? 'stop' : limits.some(limit => limit.state === 'warn') ? 'warn' : 'ok';
    const closest = limits.reduce((best, limit) => limit.left < best.left ? limit : best);
    view.state = state;
    view.title = state === 'stop' ? 'Trade paused' : state === 'warn' ? 'Trade with care' : 'Clear to trade';
    view.roomValue = hit ? 0 : closest.left;
    view.roomLabel = hit ? (hit.key === 'day' ? 'Logging resumes next trading day' : `Logging resumes on 1 ${SHORT[nextMonth.getMonth()]}`) : 'Room before logging pauses';
    view.note = hit ? `${hit.key === 'day' ? "Today's" : "This month's"} loss limit is reached. Trade plans stay open for planning and review.` : limits.length > 1 ? `${closest.key === 'day' ? "Today's" : "This month's"} limit is the closest one.` : `${closest.key === 'day' ? 'Today' : 'This month'} is your only loss limit.`;
    view.ringPct = hit ? 1 : Math.max(...limits.map(limit => limit.pct));
  } else {
    const lead = goals[0];
    view.state = 'goals';
    view.title = PACE_LABEL[lead.pace];
    view.roomValue = lead.pace === 'done' ? lead.over : lead.toGo;
    view.roomLabel = lead.pace === 'done' ? `Above ${lead.key === 'month' ? `${lead.short}'s` : `the ${lead.short}`} goal` : `To reach ${lead.key === 'month' ? `${lead.short}'s` : `the ${lead.short}`} goal`;
    view.note = 'No loss limits are on, so trade logging never pauses.';
    view.ringPct = lead.pct;
    view.ringLabel = `${Math.round(lead.pct * 100)}%`;
  }
  return view;
}
