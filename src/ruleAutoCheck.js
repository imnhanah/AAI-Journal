// Trading rules the journal can check by itself. Each rule keeps its own text; an
// optional auto check says what to measure. Every trader sets their own numbers.

export const AUTO_KINDS = [
  {id: 'hours', label: 'Trading hours'},
  {id: 'tradesPerDay', label: 'Trades per day'},
  {id: 'lossesPerDay', label: 'Losses per day'},
  {id: 'stopTarget', label: 'Stop & target'},
  {id: 'risk', label: 'Risk per trade'},
];

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const positive = (value) => {
  if (value === '' || value === null || value === undefined) return null;
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : null;
};
const minutes = (time) => {
  const match = String(time || '').slice(0, 5);
  if (!TIME.test(match)) return null;
  const [h, m] = match.split(':').map(Number);
  return h * 60 + m;
};
const fixed = (value, digits = 1) => Number(value.toFixed(digits)).toString();
const ordinal = (n) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'}`;

// Keep only a well-formed check; anything else means the rule is ticked by hand.
export function normaliseAutoCheck(value) {
  if (!value || typeof value !== 'object') return null;
  const kind = value.kind;
  if (kind === 'hours') return TIME.test(value.from) && TIME.test(value.to) && value.from !== value.to ? {kind, from: value.from, to: value.to} : null;
  if (kind === 'tradesPerDay' || kind === 'lossesPerDay') {
    const max = positive(value.max);
    return max && Number.isInteger(max) && max <= 50 ? {kind, max} : null;
  }
  if (kind === 'stopTarget') {
    const check = {kind, minStop: positive(value.minStop), maxStop: positive(value.maxStop), minR: positive(value.minR), maxR: positive(value.maxR)};
    if (!check.minStop && !check.maxStop && !check.minR && !check.maxR) return null;
    if (check.minStop && check.maxStop && check.minStop > check.maxStop) return null;
    if (check.minR && check.maxR && check.minR > check.maxR) return null;
    return check;
  }
  if (kind === 'risk') {
    const maxPct = positive(value.maxPct);
    return maxPct && maxPct <= 100 ? {kind, maxPct} : null;
  }
  return null;
}

export function describeAutoCheck(value) {
  const check = normaliseAutoCheck(value);
  if (!check) return '';
  if (check.kind === 'hours') return `Opened between ${check.from} and ${check.to}`;
  if (check.kind === 'tradesPerDay') return `At most ${check.max} trade${check.max === 1 ? '' : 's'} a day`;
  if (check.kind === 'lossesPerDay') return `No new trade after ${check.max} loss${check.max === 1 ? '' : 'es'} in a day`;
  if (check.kind === 'risk') return `Risk ${check.maxPct}% or less · on a challenge, the level's planned risk`;
  const parts = [];
  if (check.minStop && check.maxStop) parts.push(`Stop ${check.minStop}–${check.maxStop} pips`);
  else if (check.minStop) parts.push(`Stop ${check.minStop} pips or more`);
  else if (check.maxStop) parts.push(`Stop ${check.maxStop} pips or less`);
  if (check.minR && check.maxR) parts.push(`target ${check.minR}–${check.maxR}R`);
  else if (check.minR) parts.push(`target ${check.minR}R or more`);
  else if (check.maxR) parts.push(`target ${check.maxR}R or less`);
  return parts.join(' · ').replace(/^./, (letter) => letter.toUpperCase());
}

const unknown = (detail) => ({status: 'unknown', detail});
const result = (kept, detail) => ({status: kept ? 'kept' : 'missed', detail});

// Trades from the same day that came before this one, by open time.
function earlierSameDay(ctx) {
  const own = minutes(ctx.time);
  return (ctx.dayTrades || []).filter((trade) => {
    if (!trade || trade.date !== ctx.date || (ctx.id && trade.id === ctx.id)) return false;
    const other = minutes(trade.time);
    return own === null || other === null ? true : other <= own;
  });
}

export function evaluateAutoCheck(value, ctx = {}) {
  const check = normaliseAutoCheck(value);
  if (!check) return null;
  if (check.kind === 'hours') {
    const at = minutes(ctx.time), from = minutes(check.from), to = minutes(check.to);
    if (at === null) return unknown('Add the open time to check this');
    const inside = from < to ? at >= from && at < to : at >= from || at < to;
    const time = String(ctx.time).slice(0, 5);
    if (inside) return result(true, `Opened ${time}`);
    const before = from < to ? at < from : at < from && at >= to;
    return result(false, `Opened ${time} · ${before ? `before ${check.from}` : `after ${check.to}`}`);
  }
  if (!ctx.date && (check.kind === 'tradesPerDay' || check.kind === 'lossesPerDay')) return unknown('Add the date to check this');
  if (check.kind === 'tradesPerDay') {
    const position = earlierSameDay(ctx).length + 1;
    return result(position <= check.max, position <= check.max ? `${position} of ${check.max} today` : `${ordinal(position)} trade today · limit ${check.max}`);
  }
  if (check.kind === 'lossesPerDay') {
    const cap = Math.abs(Number(ctx.cap) || 0);
    const losses = earlierSameDay(ctx).filter((trade) => Number(trade.pnl) < -cap).length;
    return result(losses < check.max, losses < check.max
      ? (losses ? `${losses} loss${losses === 1 ? '' : 'es'} before this trade · limit ${check.max}` : 'No losses before this trade')
      : `Taken after ${losses} loss${losses === 1 ? '' : 'es'} today · limit ${check.max}`);
  }
  if (check.kind === 'stopTarget') {
    const stop = positive(ctx.stopPips), target = positive(ctx.targetR);
    const misses = [], parts = [];
    let missing = false;
    if (check.minStop || check.maxStop) {
      if (!stop) missing = true;
      else {
        parts.push(`${fixed(stop)} pips`);
        if (check.minStop && stop < check.minStop - 1e-9) misses.push(`stop under ${check.minStop} pips`);
        if (check.maxStop && stop > check.maxStop + 1e-9) misses.push(`stop over ${check.maxStop} pips`);
      }
    }
    if (check.minR || check.maxR) {
      if (!target) missing = true;
      else {
        parts.push(`${fixed(target, 2)}R`);
        if (check.minR && target < check.minR - 1e-9) misses.push(`target under ${check.minR}R`);
        if (check.maxR && target > check.maxR + 1e-9) misses.push(`target over ${check.maxR}R`);
      }
    }
    if (misses.length) return result(false, [...parts, misses.join(', ')].join(' · '));
    if (missing) return unknown('Add the stop and target to check this');
    return result(true, parts.join(' · '));
  }
  // Risk: a challenge compounds level by level, so its trades are held to that level's planned risk.
  const risk = positive(ctx.riskPct);
  if (!risk) return unknown('Add the risk to check this');
  const planned = positive(ctx.challenge?.riskPct);
  if (planned) {
    const level = ctx.challenge.level ? `Level ${ctx.challenge.level}` : 'This level';
    return result(risk <= planned + 0.05, `${fixed(risk, 2)}% · ${level} planned ${fixed(planned, 2)}%`);
  }
  return result(risk <= check.maxPct + 1e-9, `${fixed(risk, 2)}% of ${check.maxPct}%`);
}

export function evaluateAutoRules(rules, ctx) {
  const out = {};
  for (const rule of rules || []) {
    const evaluation = rule?.autoCheck ? evaluateAutoCheck(rule.autoCheck, ctx) : null;
    if (evaluation) out[rule.id] = evaluation;
  }
  return out;
}

// Auto rules with a clear answer fill the trade's rule evaluations; the rest stay as ticked.
export function syncAutoEvaluations(evaluations, rules, results) {
  const list = Array.isArray(evaluations) ? evaluations : [];
  let changed = false;
  let next = list;
  for (const rule of rules || []) {
    const outcome = results?.[rule.id];
    if (!outcome || outcome.status === 'unknown') {
      // A rule the journal can no longer answer goes back to being ticked by hand.
      if (next.some((entry) => entry.ruleId === rule.id && entry.auto === true)) { changed = true; next = next.filter((entry) => !(entry.ruleId === rule.id && entry.auto === true)); }
      continue;
    }
    const checked = outcome.status === 'kept';
    const current = next.find((entry) => entry.ruleId === rule.id);
    if (current && current.checked === checked && current.auto === true && current.detail === outcome.detail && current.name === rule.text) continue;
    changed = true;
    next = [...next.filter((entry) => entry.ruleId !== rule.id), {ruleId: rule.id, name: rule.text, checked, auto: true, detail: outcome.detail}];
  }
  return changed ? next : list;
}
