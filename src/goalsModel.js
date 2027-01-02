// Goals: one plan from the year down to the day, across any number of life pillars.
// Pure functions only. Storage is at the bottom so the page can be tested without a browser.

export const LEVELS = ['Y', 'Q', 'M', 'W', 'D'];
export const LEVEL_NAMES = {Y: 'Annual', Q: 'Quarterly', M: 'Monthly', W: 'Weekly', D: 'Daily'};
export const LEVEL_SHORT = {Y: 'Year', Q: 'Quarter', M: 'Month', W: 'Week', D: 'Today'};
export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// Starter pillars follow the journal theme. Custom pillars carry their own colour and symbol.
export const STARTER_PILLARS = [
  {id: 'trading', name: 'Trading', tone: 'var(--tj-green)'},
  {id: 'business', name: 'Business', tone: 'var(--tj-amber)'},
  {id: 'health', name: 'Health', tone: 'var(--tj-red)'},
  {id: 'money', name: 'Money', tone: 'var(--tj-blue)'},
  {id: 'personal', name: 'Personal', tone: 'var(--tj-purple)'},
];
export const PILLAR_COLOURS = ['#e5739b', '#34c3c7', '#8fb339', '#f08a4b', '#6c8cff', '#d1a23b', '#b06ce0', '#4fb88b'];
export const PILLAR_SYMBOLS = ['★', '♥', '✦', '◆', '☀', '✚', '⚑', '✎'];
export const CURRENCIES = [{code: 'GHS', symbol: '₵'}, {code: 'USD', symbol: '$'}, {code: 'EUR', symbol: '€'}, {code: 'GBP', symbol: '£'}];
export const currencySymbol = code => ({USD: '$', EUR: '€', GBP: '£', GHS: '₵'})[String(code || '').toUpperCase()] || (code ? String(code) : '$');

export const TEMPLATES = [
  {name: 'Performance', pillar: 'trading', level: 'Y', title: 'Grow my accounts with controlled risk'},
  {name: 'Risk discipline', pillar: 'trading', level: 'M', title: 'Keep every loss inside the daily cap'},
  {name: 'Daily execution', pillar: 'trading', level: 'D', title: 'Complete the pre-trade checklist'},
  {name: 'Business growth', pillar: 'business', level: 'Q', title: 'Add a new product line'},
  {name: 'Health habit', pillar: 'health', level: 'M', title: '12 workouts this month'},
  {name: 'Savings', pillar: 'money', level: 'M', title: 'Save a fixed amount this month'},
  {name: 'Faith', pillar: 'personal', level: 'M', title: 'Pray and read every day this month'},
  {name: 'Family time', pillar: 'personal', level: 'W', title: 'One planned evening with family'},
];
export const SUGGESTIONS = {
  trading: {ann: 'Pass the funded-account challenge', q: ['Plan the challenge', 'Hit phase 1', 'Hit phase 2', 'Take the first payout'], m: 'Risk 0.5% per trade', w: 'Take only A+ setups', d: 'Review the daily bias before the open'},
  business: {ann: 'Open a second sales point', q: ['Find a location', 'Negotiate and sign', 'Stock and fit out', 'Open and promote'], m: 'Visit 3 possible locations', w: 'Shortlist and compare costs', d: 'Call one landlord'},
  health: {ann: 'Run a half marathon', q: ['Build a base', 'Add distance', 'Race-pace weeks', 'Race and recover'], m: 'Run 3 times a week', w: 'One long run on Saturday', d: 'Easy 20 minute run'},
  money: {ann: 'Build a business fund', q: ['Save the first quarter', 'Save the second quarter', 'Save the third quarter', 'Save the last quarter'], m: 'Move the monthly amount to the fund', w: 'Review spending on Friday', d: 'Log expenses before bed'},
  personal: {ann: 'Learn a new skill', q: ['Learn the basics', 'Practise daily', 'Build a portfolio', 'Share it'], m: 'Finish one course module', w: 'Complete 3 practice sessions', d: 'Practise for 30 minutes'},
};
export const genericSuggestion = () => ({ann: '', q: ['', '', '', ''], m: '', w: '', d: ''});

/* ---------- dates ---------- */
const pad = n => String(n).padStart(2, '0');
export const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseYmd = s => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || '')); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
export const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export function isoWeekStart(year, week) {
  const jan4 = new Date(year, 0, 4), dow = (jan4.getDay() + 6) % 7;
  return addDays(jan4, -dow + (week - 1) * 7);
}
export function isoWeekOf(date) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const dow = (d.getDay() + 6) % 7;
  const thursday = addDays(d, 3 - dow);
  const year = thursday.getFullYear();
  const week = 1 + Math.round((thursday - new Date(year, 0, 4)) / 604800000 + ((new Date(year, 0, 4).getDay() + 6) % 7 - 3) / 7);
  return {year, week};
}
export const weeksInYear = year => isoWeekOf(new Date(year, 11, 28)).week;
export const monthWeeks = (year, month) => { const out = []; for (let w = 1; w <= weeksInYear(year); w++) { const t = addDays(isoWeekStart(year, w), 3); if (t.getFullYear() === year && t.getMonth() === month) out.push(w); } return out.length ? out : [1]; };

// Range is [start, end) as Date objects.
export function periodRange(goal) {
  const y = goal.y;
  if (goal.L === 'Y') return [new Date(y, 0, 1), new Date(y + 1, 0, 1)];
  if (goal.L === 'Q') return [new Date(y, goal.p * 3, 1), new Date(y, goal.p * 3 + 3, 1)];
  if (goal.L === 'M') return [new Date(y, goal.p, 1), new Date(y, goal.p + 1, 1)];
  if (goal.L === 'W') { const s = isoWeekStart(y, goal.p); return [s, addDays(s, 7)]; }
  const d = parseYmd(goal.date) || new Date(y, 0, 1);
  return [d, addDays(d, 1)];
}
export const dueOf = goal => addDays(periodRange(goal)[1], -1);
export function labelOf(goal, today = new Date()) {
  if (goal.L === 'Y') return String(goal.y);
  if (goal.L === 'Q') return `Q${goal.p + 1}`;
  if (goal.L === 'M') return MONTHS[goal.p];
  if (goal.L === 'W') return `W${goal.p}`;
  return goal.date === ymd(today) ? 'Today' : (parseYmd(goal.date) ? `${MONTHS[parseYmd(goal.date).getMonth()]} ${parseYmd(goal.date).getDate()}` : 'Day');
}
export const shortDate = d => `${MONTHS[d.getMonth()]} ${d.getDate()}`;

/* ---------- goal tree ---------- */
let counter = 0;
export const newId = () => `g${Date.now().toString(36)}${(counter++).toString(36)}${Math.random().toString(36).slice(2, 5)}`;
export const makeIndex = goals => {
  const byId = new Map(), kids = new Map();
  goals.forEach(g => { byId.set(g.id, g); });
  goals.forEach(g => { if (g.par && byId.has(g.par)) { if (!kids.has(g.par)) kids.set(g.par, []); kids.get(g.par).push(g); } });
  const order = {Y: 0, Q: 1, M: 2, W: 3, D: 4};
  kids.forEach(list => list.sort((a, b) => (order[a.L] - order[b.L]) || ((a.p ?? 0) - (b.p ?? 0)) || String(a.date || '').localeCompare(String(b.date || ''))));
  return {byId, kids, goals};
};
export const kidsOf = (index, goal) => index.kids.get(goal.id) || [];
export function descendants(index, goal) {
  const out = [];
  (function walk(g) { kidsOf(index, g).forEach(k => { out.push(k); walk(k); }); })(goal);
  return out;
}
export const avg = list => list.length ? Math.round(list.reduce((s, x) => s + x, 0) / list.length) : 0;
const clamp = (v, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v));
export const parseTarget = text => { const n = Number(String(text ?? '').replace(/[^0-9.\-]/g, '')); return Number.isFinite(n) ? n : 0; };

/* ---------- trading accounts ---------- */
export const startingBalance = account => {
  const balances = Array.isArray(account?.balances) ? account.balances : [];
  return balances.length ? balances.reduce((s, b) => s + (Number(b.startingBalance) || 0), 0) : (Number(account?.balance) || 0);
};
export const tradeDate = t => String(t?.date || '').slice(0, 10);
export function pnlBetween(account, from, to) {
  const a = ymd(from), b = ymd(to);
  let sum = 0;
  for (const t of account?.trades || []) {
    const d = tradeDate(t);
    if (d >= a && d < b) sum += Number(t.pnl) || 0;
  }
  return sum;
}
export const yearStartBalance = (account, year) => startingBalance(account) + pnlBetween(account, new Date(1970, 0, 1), new Date(year, 0, 1));
export const currentBalance = account => Number.isFinite(account?.goalsLiveBalance) ? account.goalsLiveBalance : startingBalance(account) + (account?.trades || []).reduce((s, t) => s + (Number(t.pnl) || 0), 0);

const within = (events, from, to) => (events || []).reduce((sum, e) => { const d = parseYmd(e.date); return d && d >= from && d < to ? sum + e.amount : sum; }, 0);
// A goal linked to a savings account either follows the saved balance, or the share of profit moved in its own period.
export function savingsAuto(goal, savings) {
  if (!goal.sav) return null;
  const s = (savings || []).find(x => x.id === goal.sav);
  if (!s) return null;
  if (goal.sm === 'share') {
    const [from, to] = periodRange(goal);
    const profit = Math.max(0, within(s.profits, from, to));
    const target = Math.round(profit * s.rate) / 100;
    const actual = within(s.transfers, from, to);
    return {savings: true, share: true, name: s.name, currency: s.currency, rate: s.rate, profit, actual, target, short: Math.max(0, Math.round((target - actual) * 100) / 100), pct: target > 0 ? Math.round(clamp(actual / target * 100)) : 0};
  }
  if (!(s.target > 0) || s.saved == null) return null;
  return {savings: true, share: false, name: s.name, currency: s.currency, actual: s.saved, target: s.target, pct: Math.round(clamp(s.saved / s.target * 100))};
}
// Number goals tied to accounts fill themselves from closed trades in the goal's own period.
const accKey = g => (g.accs || []).slice().sort().join('|');
function prevOf(goal, goals) {
  let y = goal.y, p = goal.p;
  if (goal.L === 'Y') y -= 1;
  else if (goal.L === 'Q') { p -= 1; if (p < 0) { y -= 1; p = 3; } }
  else if (goal.L === 'M') { p -= 1; if (p < 0) { y -= 1; p = 11; } }
  else if (goal.L === 'W') { p -= 1; if (p < 1) { y -= 1; p = weeksInYear(y); } }
  else return null;
  return goals.find(x => x.y === y && x.L === goal.L && x.p === (goal.L === 'Y' ? 0 : p) && x.pillar === goal.pillar && x.type === 'Number' && accKey(x) === accKey(goal) && x.id !== goal.id) || null;
}
// The unfinished part of an earlier period that moves into this one (Amount goals only).
export function carryIn(goal, goals, accounts, now = new Date(), depth = 0) {
  if (!goals || depth > 60 || goal.type !== 'Number' || !goal.accs?.length) return null;
  const prev = prevOf(goal, goals);
  if (!prev || !prev.cf || prev.tg !== 'Amount') return null;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (dueOf(prev) >= today && prev.cfd !== 'carried') return null;
  if (!(prev.cf === 'auto' || prev.cfd === 'carried')) return null;
  const linked = accounts.filter(a => prev.accs.includes(a.id) || prev.accs.includes(a.workspaceId));
  const tgv = parseTarget(prev.tgv);
  if (!linked.length || !tgv) return null;
  const [from, to] = periodRange(prev);
  const actual = linked.reduce((s, a) => s + pnlBetween(a, from, to), 0);
  const inn = carryIn(prev, goals, accounts, now, depth + 1);
  const target = tgv + (inn ? inn.amt : 0);
  const amt = Math.round(Math.max(0, target - actual) * 100) / 100;
  return amt > 0 ? {amt, from: prev} : null;
}
// A finished period with a "carry shortfall" goal that fell short and is still waiting for an answer.
export function pendingCarry(goals, accounts, now = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()), out = [];
  goals.forEach(g => {
    if (g.cf !== 'ask' || g.cfd || g.type !== 'Number' || g.tg !== 'Amount' || !g.accs?.length) return;
    const left = dueOf(g) - today, early = left >= 0;
    if (early && (g.cfw || left > 6 * 86400000)) return;
    if (!early && -left > 45 * 86400000) return;
    const linked = accounts.filter(a => g.accs.includes(a.id) || g.accs.includes(a.workspaceId));
    const tgv = parseTarget(g.tgv); if (!linked.length || !tgv) return;
    const [from, to] = periodRange(g);
    const actual = linked.reduce((s, a) => s + pnlBetween(a, from, to), 0);
    const inn = carryIn(g, goals, accounts, now);
    const amt = Math.round(Math.max(0, tgv + (inn ? inn.amt : 0) - actual) * 100) / 100;
    const next = goals.find(x => x.type === 'Number' && x.L === g.L && x.pillar === g.pillar && accKey(x) === accKey(g) && prevOf(x, goals)?.id === g.id);
    if (amt > 0 && next) out.push({goal: g, next, amt, actual, target: tgv + (inn ? inn.amt : 0), early, days: Math.round(left / 86400000)});
  });
  return out;
}
export function goalAuto(goal, accounts, savings = [], carry = null) {
  const sv = savingsAuto(goal, savings);
  if (sv) return sv;
  if (goal.type !== 'Number' || !goal.accs?.length) return null;
  // an older link to a whole workspace still counts every trading account inside it
  const linked = accounts.filter(a => goal.accs.includes(a.id) || goal.accs.includes(a.workspaceId));
  // A goal linked to several accounts has no number of its own: it adds up each account's own target for the period.
  if (linked.length > 1 && typeof carry?.targetFor === 'function' && ['Y', 'Q', 'M', 'W'].includes(goal.L)) {
    const [from, to] = periodRange(goal);
    const parts = linked.map(a => ({id: a.id, name: a.name, currency: String(a.baseCurrency || 'USD'), target: carry.targetFor(a, goal), actual: pnlBetween(a, from, to)}));
    if (parts.every(part => part.target != null && part.target > 0)) {
      if (new Set(parts.map(part => part.currency)).size > 1) return null;
      const target = Math.round(parts.reduce((sum, part) => sum + part.target, 0) * 100) / 100;
      const actual = parts.reduce((sum, part) => sum + part.actual, 0);
      return {actual, target, pct: Math.round(clamp(actual / target * 100)), amount: true, currency: linked[0].baseCurrency, carried: 0, carriedFrom: null, summed: true, parts};
    }
  }
  const baseTgv = parseTarget(goal.tgv);
  const cin = carry && goal.tg === 'Amount' ? carryIn(goal, carry.goals, accounts, carry.now) : null;
  const tgv = baseTgv ? baseTgv + (cin ? cin.amt : 0) : baseTgv;
  if (!linked.length || !tgv) return null;
  const [from, to] = periodRange(goal);
  const actual = linked.reduce((s, a) => s + pnlBetween(a, from, to), 0);
  const mixed = new Set(linked.map(a => String(a.baseCurrency || 'USD'))).size > 1;
  if (goal.tg === 'Amount') {
    if (mixed) return null;
    return {actual, target: tgv, pct: Math.round(clamp(actual / tgv * 100)), amount: true, currency: linked[0].baseCurrency, carried: cin ? cin.amt : 0, carriedFrom: cin ? cin.from : null};
  }
  const base = linked.reduce((s, a) => s + yearStartBalance(a, goal.y), 0);
  const target = base * tgv / 100;
  if (target <= 0) return null;
  return {actual, target, pct: Math.round(clamp(actual / target * 100)), amount: false};
}
export function makePct(index, accounts, savings = [], carry = null) {
  const memo = new Map();
  const pct = g => {
    if (memo.has(g.id)) return memo.get(g.id);
    const k = kidsOf(index, g);
    let v;
    const linked = g.sav ? savingsAuto(g, savings) : null;
    if (linked) v = linked.pct;
    else if (k.length) v = avg(k.map(pct));
    else { const auto = goalAuto(g, accounts, savings, carry); v = auto ? auto.pct : clamp(Math.round(Number(g.own) || 0)); }
    memo.set(g.id, v);
    return v;
  };
  return pct;
}

/* ---------- plan building ---------- */
export function planGoals({pillar, year, today, ann, q, m, w, d}) {
  const month = today.getMonth(), week = isoWeekOf(today).week;
  const y = {id: newId(), y: year, pillar, L: 'Y', p: 0, title: ann, note: '', own: 0, type: 'Task'};
  const qs = q.map((title, i) => ({id: newId(), y: year, pillar, L: 'Q', p: i, title: title || `Quarter ${i + 1}`, note: '', own: 0, par: y.id, type: 'Task'}));
  const mo = {id: newId(), y: year, pillar, L: 'M', p: month, title: m, note: '', own: 0, par: qs[Math.floor(month / 3)].id, type: 'Task'};
  const wk = {id: newId(), y: year, pillar, L: 'W', p: week, title: w, note: '', own: 0, par: mo.id, type: 'Task'};
  const dy = {id: newId(), y: year, pillar, L: 'D', p: 0, date: ymd(today), title: d, note: '', own: 0, par: wk.id, type: 'Task'};
  return [y, ...qs, mo, wk, dy];
}
// "Add next year" copies the structure, not the progress.
export function copyYear(goals, from, to) {
  const map = new Map();
  const pick = goals.filter(g => g.y === from && (g.L === 'Y' || g.L === 'Q' || g.L === 'M'));
  const copies = pick.map(g => { const id = newId(); map.set(g.id, id); return {...g, id, y: to, own: 0, accs: g.accs ? [...g.accs] : undefined}; });
  copies.forEach(c => { c.par = c.par ? map.get(c.par) : undefined; });
  return copies;
}

/* ---------- account plans ---------- */
// The goals already set in Account Settings, as a percent and an amount of the balance the year started with.
const goalFrom = (pct, amount, source, base) => {
  const p = Math.max(0, Number(pct) || 0), a = Math.max(0, Number(amount) || 0);
  if (source === 'amount' && a > 0) return {mode: 'Amount', target: a, amount: a, pct: base > 0 ? a / base * 100 : null};
  if (p > 0) return {mode: 'Percent', target: p, pct: p, amount: base > 0 ? base * p / 100 : null};
  return null;
};
// Account Settings turns a percent into money on the live balance, so Goals does the same and the two always agree.
export function accountGoals(account, year) {
  const base = year == null ? startingBalance(account) : yearStartBalance(account, year);
  const live = currentBalance(account), gb = live > 0 ? live : base;
  return {
    base,
    yearly: goalFrom(account?.yearlyGoalPct, account?.yearlyGoalAmount, account?.yearlyGoalSource, gb),
    monthly: goalFrom(account?.monthlyGoalPct, account?.monthlyGoalAmount, account?.monthlyGoalSource, gb),
  };
}
export const monthKey = (year, m) => `${year}-${String(m + 1).padStart(2, '0')}`;
export const defaultAccountPlan = (account, year) => {
  const plan = {mode: 'Percent', target: 10, qp: 25, mp: 8, wp: 2, replan: null, rebase: null};
  const g = account ? accountGoals(account, year).yearly : null;
  return g ? {...plan, mode: g.amount != null ? 'Amount' : g.mode, target: g.amount != null ? +g.amount.toFixed(2) : g.target, fromSettings: true} : plan;
};
function basePlanTargets(plan, account, year) {
  const start = yearStartBalance(account, year);
  const yearly = plan.mode === 'Percent' ? start * (Number(plan.target) || 0) / 100 : Number(plan.target) || 0;
  const monthly = m => {
    const own = plan.mt?.[monthKey(year, m)];
    if (own != null && Number.isFinite(Number(own))) return Number(own);
    if (plan.replan && m >= plan.replan.month) return plan.replan.value;
    if (plan.rebase && m >= plan.rebase.month) {
      const y2 = plan.mode === 'Percent' ? plan.rebase.balance * (Number(plan.target) || 0) / 100 : Number(plan.target) || 0;
      return y2 * (Number(plan.mp) || 0) / 100;
    }
    return yearly * (Number(plan.mp) || 0) / 100;
  };
  return {start, yearly, quarter: yearly * (Number(plan.qp) || 0) / 100, month: monthly, week: yearly * (Number(plan.wp) || 0) / 100};
}
/* ---------- plan goals linked to one account set that account's targets ---------- */
// A Number goal linked to exactly this account (Year, Quarter, Month or Week) sets the account's target for its period.
// Goals linked to several accounts never set a number; they add up the accounts' own targets (see goalAuto).
const LINK_LEVELS = ['Y', 'Q', 'M', 'W'];
const linksAccount = (id, account) => id === account?.id || (account?.solo && id === account?.workspaceId);
export const soloLinked = (goal, account) => !!goal && goal.type === 'Number' && !goal.sav && LINK_LEVELS.includes(goal.L) && Array.isArray(goal.accs) && goal.accs.length === 1 && linksAccount(goal.accs[0], account) && parseTarget(goal.tgv) > 0;
export function goalAmountFor(goal, account) {
  const value = parseTarget(goal?.tgv);
  if (!(value > 0)) return null;
  return goal.tg === 'Amount' ? value : yearStartBalance(account, goal.y) * value / 100;
}
export function accountLinks(goals, account, year, excludeId = null) {
  const list = (goals || []).filter(g => g.y === year && g.id !== excludeId && soloLinked(g, account));
  const first = (L, p) => list.find(g => g.L === L && (L === 'Y' || g.p === p)) || null;
  const weeks = new Map();
  list.filter(g => g.L === 'W').forEach(g => { if (!weeks.has(g.p)) weeks.set(g.p, g); });
  const used = (goals || []).filter(g => g.y === year && g.type === 'Number' && !g.sav && (g.accs || []).some(id => linksAccount(id, account)));
  return {Y: first('Y'), Q: [0, 1, 2, 3].map(q => first('Q', q)), M: Array.from({length: 12}, (_, m) => first('M', m)), W: weeks, any: list.length > 0, used};
}
const NO_LINKS = {Y: null, Q: [null, null, null, null], M: Array(12).fill(null), W: new Map(), any: false, used: []};
// Goals are the only source of an account's targets. A period with its own goal uses it; a period without one
// adds up the goals inside it, or shares what the goal above it has left. Nothing comes from Account Settings.
export function goalTargets(account, year, links = NO_LINKS) {
  const amount = g => g ? goalAmountFor(g, account) : null;
  const yG = amount(links.Y), qG = links.Q.map(amount), mG = links.M.map(amount);
  const monthsOf = q => [q * 3, q * 3 + 1, q * 3 + 2];
  const fromMonths = q => monthsOf(q).some(m => mG[m] != null) ? monthsOf(q).reduce((sum, m) => sum + (mG[m] || 0), 0) : null;
  const quarterOwn = q => qG[q] != null ? qG[q] : fromMonths(q);
  const own = [0, 1, 2, 3].map(quarterOwn), ownSet = own.filter(v => v != null);
  const yearly = yG != null ? yG : ownSet.reduce((sum, v) => sum + v, 0);
  const qLeft = Math.max(0, yearly - ownSet.reduce((sum, v) => sum + v, 0));
  const quarterOf = q => own[q] != null ? own[q] : yG != null && ownSet.length < 4 ? qLeft / (4 - ownSet.length) : 0;
  const month = m => {
    if (mG[m] != null) return mG[m];
    const set = monthsOf(Math.floor(m / 3)).filter(i => mG[i] != null);
    if (set.length >= 3) return 0;
    return Math.max(0, quarterOf(Math.floor(m / 3)) - set.reduce((sum, i) => sum + mG[i], 0)) / (3 - set.length);
  };
  const weekOf = n => { const g = links.W.get(n); if (g) return amount(g) || 0; const m = addDays(isoWeekStart(year, n), 3).getMonth(); return month(m) / monthWeeks(year, m).length; };
  const src = {
    Y: links.Y,
    Q: [0, 1, 2, 3].map(q => links.Q[q] ? 'goal' : 'share'),
    M: Array.from({length: 12}, (_, m) => links.M[m] ? 'goal' : 'share'),
    goalQ: links.Q, goalM: links.M, goalW: links.W,
  };
  return {start: yearStartBalance(account, year), yearly, quarter: quarterOf(0), quarterOf, month, week: 0, weekOf, src};
}
export function planTargets(plan, account, year, links = null) {
  if (!plan) return goalTargets(account, year, links || NO_LINKS);
  if (!links?.any) { const t = basePlanTargets(plan, account, year); return {...t, quarterOf: () => t.quarter, weekOf: () => t.week, src: null}; }
  const amount = g => g ? goalAmountFor(g, account) : null;
  const yGoal = amount(links.Y);
  const base = basePlanTargets(yGoal != null ? {...plan, mode: 'Amount', target: yGoal} : plan, account, year);
  const yearly = base.yearly;
  const qGoals = links.Q.map(amount), qSet = qGoals.filter(v => v != null).length;
  const qLeft = Math.max(0, yearly - qGoals.reduce((sum, v) => sum + (v || 0), 0));
  // A quarter without its own goal shares what the year has left, so the quarters always add up to the year.
  const quarterOf = q => qGoals[q] != null ? qGoals[q] : qSet ? qLeft / (4 - qSet) : base.quarter;
  const mGoals = links.M.map(amount);
  const monthsOf = q => [q * 3, q * 3 + 1, q * 3 + 2];
  const sharedMonths = q => qSet > 0 || monthsOf(q).some(m => mGoals[m] != null);
  const month = m => {
    if (mGoals[m] != null) return mGoals[m];
    const q = Math.floor(m / 3);
    if (!sharedMonths(q)) return base.month(m);
    const set = monthsOf(q).filter(i => mGoals[i] != null);
    const left = Math.max(0, quarterOf(q) - set.reduce((sum, i) => sum + mGoals[i], 0));
    return left / (3 - set.length);
  };
  const weekOf = n => { const g = links.W.get(n); return g ? amount(g) : base.week; };
  const src = {
    Y: links.Y,
    Q: [0, 1, 2, 3].map(q => links.Q[q] ? 'goal' : qSet ? 'share' : 'plan'),
    M: Array.from({length: 12}, (_, m) => links.M[m] ? 'goal' : sharedMonths(Math.floor(m / 3)) ? 'share' : 'plan'),
    goalQ: links.Q, goalM: links.M, goalW: links.W,
  };
  return {start: base.start, yearly, quarter: base.quarter, quarterOf, month, week: base.week, weekOf, src};
}
// The target an account has for a goal's period, from its plan and its own linked goals.
export function accountPeriodTarget(plan, account, goal, goals, excludeId = null) {
  if (!LINK_LEVELS.includes(goal?.L)) return null;
  const links = accountLinks(goals, account, goal.y, excludeId);
  if (!plan && !links.any) return null;
  const t = planTargets(plan || null, account, goal.y, links);
  const value = goal.L === 'Y' ? t.yearly : goal.L === 'Q' ? t.quarterOf(goal.p) : goal.L === 'M' ? t.month(goal.p) : t.weekOf(goal.p);
  return Number.isFinite(value) ? Math.round(value * 100) / 100 : null;
}
export function pace(actual, target, elapsed) {
  if (target > 0 && actual >= target) return {label: 'Target met', tone: 'ok'};
  if (target <= 0) return {label: 'No target', tone: 'mid'};
  const ratio = actual / (target * Math.max(elapsed, 0.02));
  if (ratio >= 1.05) return {label: 'Ahead', tone: 'ok'};
  if (ratio >= 0.9) return {label: 'On pace', tone: 'mid'};
  return {label: 'Behind', tone: 'low'};
}
const dayMs = 86400000;
const fraction = (from, to, now) => clamp((now - from) / (to - from), 0, 1) / 100 * 100;
export function accountStats(plan, account, year, now = new Date(), links = null) {
  const t = planTargets(plan, account, year, links);
  const cm = now.getFullYear() === year ? now.getMonth() : (year < now.getFullYear() ? 11 : -1);
  const monthsData = Array.from({length: 12}, (_, m) => {
    const actual = pnlBetween(account, new Date(year, m, 1), new Date(year, m + 1, 1));
    const target = t.month(m);
    const state = m > cm ? 'future' : m === cm && now.getFullYear() === year ? 'current' : actual >= target && target > 0 ? 'met' : 'below';
    return {m, actual, target, state};
  });
  const quarters = [0, 1, 2, 3].map(q => {
    const actual = pnlBetween(account, new Date(year, q * 3, 1), new Date(year, q * 3 + 3, 1));
    const closed = now.getFullYear() > year || (now.getFullYear() === year && now.getMonth() >= q * 3 + 3);
    const future = now.getFullYear() < year || (now.getFullYear() === year && now.getMonth() < q * 3);
    const target = t.quarterOf(q);
    return {q, actual, target, closed, future, diff: actual - target};
  });
  const qNow = Math.floor(Math.max(0, cm) / 3);
  const wk = isoWeekOf(now);
  const wStart = isoWeekStart(wk.year, wk.week);
  const ranges = {
    Y: [new Date(year, 0, 1), new Date(year + 1, 0, 1)],
    Q: [new Date(year, qNow * 3, 1), new Date(year, qNow * 3 + 3, 1)],
    M: [new Date(year, Math.max(0, cm), 1), new Date(year, Math.max(0, cm) + 1, 1)],
    W: [wStart, addDays(wStart, 7)],
  };
  const targets = {Y: t.yearly, Q: t.quarterOf(qNow), M: t.month(Math.max(0, cm)), W: wk.year === year ? t.weekOf(wk.week) : t.week};
  const ladder = ['Y', 'Q', 'M', 'W'].map(L => {
    const [from, to] = ranges[L];
    const actual = pnlBetween(account, from, to);
    const elapsed = clamp((now - from) / (to - from), 0, 1);
    const left = Math.max(1, Math.ceil((to - now) / dayMs));
    const remaining = Math.max(0, targets[L] - actual);
    return {L, actual, target: targets[L], pct: targets[L] > 0 ? Math.round(actual / targets[L] * 100) : 0, pace: pace(actual, targets[L], elapsed), remaining, daysLeft: left, perWeek: remaining / Math.max(1, left / 7), perDay: remaining / left, from, to, week: wk.week, quarter: qNow, month: Math.max(0, cm)};
  });
  const closedMonths = monthsData.filter(m => m.state === 'met' || m.state === 'below');
  return {targets: t, ladder, months: monthsData, quarters, metMonths: closedMonths.filter(m => m.state === 'met').length, closedMonths: closedMonths.length, balance: currentBalance(account), start: t.start, hasTrades: (account?.trades || []).length > 0};
}
export function replanPlan(plan, account, year, now) {
  const stats = accountStats(plan, account, year, now);
  const ytd = stats.months.reduce((s, m) => s + (m.state === 'future' ? 0 : m.actual), 0);
  const left = Math.max(0, stats.targets.yearly - ytd);
  const monthsLeft = Math.max(1, 12 - now.getMonth());
  const value = left / monthsLeft;
  return {plan: {...plan, replan: {month: now.getMonth(), value}}, left, monthsLeft, value};
}
export const rebasePlan = (plan, account, now) => ({...plan, rebase: {month: now.getMonth(), balance: currentBalance(account)}});

/* ---------- glance numbers ---------- */
export function monthGrid(goals, pillars, year, pct) {
  return pillars.map(p => ({pillar: p, months: Array.from({length: 12}, (_, m) => {
    const list = goals.filter(g => g.y === year && g.pillar === p.id && g.L === 'M' && g.p === m);
    return list.length ? avg(list.map(pct)) : null;
  })}));
}
export function weekValues(goals, year, pct) {
  return Array.from({length: weeksInYear(year)}, (_, i) => {
    const list = goals.filter(g => g.y === year && g.L === 'W' && g.p === i + 1);
    return list.length ? avg(list.map(pct)) : null;
  });
}
export function dayValues(goals, now, pct, weeks = 12) {
  const wk = isoWeekOf(now), start = addDays(isoWeekStart(wk.year, wk.week), -7 * (weeks - 1));
  return Array.from({length: weeks}, (_, w) => Array.from({length: 7}, (_, d) => {
    const day = addDays(start, w * 7 + d);
    if (day > now) return null;
    const list = goals.filter(g => g.L === 'D' && g.date === ymd(day));
    if (!list.length) return null;
    return Math.round(list.filter(g => pct(g) >= 100).length / list.length * 100);
  }));
}

/* ---------- storage ---------- */
export const STORE_VERSION = 1;
export const storeKey = userId => `aaicorefx:goals:${userId}`;
export const emptyStore = () => ({version: STORE_VERSION, goals: [], pillars: [], plans: {}});
export function readStore(userId, storage = globalThis.localStorage) {
  try {
    const raw = JSON.parse(storage?.getItem(storeKey(userId)) || 'null');
    if (!raw || !Array.isArray(raw.goals)) return emptyStore();
    return {version: STORE_VERSION, goals: raw.goals.filter(g => g && g.id && g.L), pillars: Array.isArray(raw.pillars) ? raw.pillars : [], plans: raw.plans && typeof raw.plans === 'object' ? raw.plans : {}, ...(Array.isArray(raw.hiddenYears) && raw.hiddenYears.length ? {hiddenYears: [...new Set(raw.hiddenYears.filter(Number.isInteger))].sort()} : {})};
  } catch { return emptyStore(); }
}
export function writeStore(userId, data, storage = globalThis.localStorage) {
  try { storage?.setItem(storeKey(userId), JSON.stringify(data)); return true; } catch { return false; }
}
