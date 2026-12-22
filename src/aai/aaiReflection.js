// "Draft with AAI" for review reflections. Rule-based (no AI service). Reads only the period's own data and
// writes short, plain lines in the member's voice ("I"). It never saves: the member edits and presses Save review.

const STOP = new Set('a an the and or but i i\'m im my me to of in on at for with was were is are be been it its this that these those so too very just than then into from by as up down out over under again more most some any all no not do did does done have has had will would can could should one two three four five my our we you your they them their there here what when where which who how why also after before while trade trades'.split(' '));
import { costliestMistake, fixLine, mistakeCosts, tooFewLine } from '../mistakeCosts.js';

const pnl = trade => Number(trade?.pnl) || 0;
const rOf = trade => { const value = Number(trade?.realizedRr ?? trade?.rr); return Number.isFinite(value) && (trade?.realizedRr ?? trade?.rr) !== '' && (trade?.realizedRr ?? trade?.rr) != null ? value : null; };
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const SPELL = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const times = n => n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`;
const sessionOf = trade => String(trade?.entrySession || trade?.session || '').trim();
const pairOf = trade => String(trade?.asset || '').trim();
const dirOf = trade => { const d = String(trade?.direction || '').toLowerCase(); return d.startsWith('b') || d === 'long' ? 'buys' : d.startsWith('s') || d === 'short' ? 'sells' : ''; };
const clean = text => String(text || '').replace(/\s+/g, ' ').trim();
const sentence = text => { const t = clean(text).replace(/[.!?]+$/, ''); return t ? `${t[0].toUpperCase()}${t.slice(1)}.` : ''; };
const lowerFirst = text => text ? `${text[0].toLowerCase()}${text.slice(1)}` : text;

// Phrases the member wrote more than once across their trade reviews (e.g. "entered early" ×3).
export function repeatedPhrases(texts, min = 2) {
  const seen = new Map();
  for (const text of texts) {
    const words = String(text || '').toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').split(/\s+/).filter(Boolean);
    const inThis = new Set();
    for (let size = 3; size >= 2; size--) for (let i = 0; i + size <= words.length; i++) {
      const gram = words.slice(i, i + size);
      if (STOP.has(gram[0]) || STOP.has(gram[gram.length - 1]) || gram.filter(word => !STOP.has(word)).length < 1) continue;
      inThis.add(gram.join(' '));
    }
    inThis.forEach(gram => seen.set(gram, (seen.get(gram) || 0) + 1));
  }
  const list = [...seen].filter(([, count]) => count >= min).sort((a, b) => b[1] - a[1] || b[0].split(' ').length - a[0].split(' ').length);
  // keep the longest phrase when a shorter one is inside it with the same count
  return list.filter(([gram, count]) => !list.some(([other, otherCount]) => other !== gram && other.includes(gram) && otherCount >= count)).slice(0, 5).map(([phrase, count]) => ({ phrase, count }));
}

const tally = (list, keyOf) => { const map = new Map(); list.forEach(item => { const key = keyOf(item); if (key) map.set(key, (map.get(key) || 0) + 1); }); return [...map].sort((a, b) => b[1] - a[1]); };
const groupBy = (list, keyOf) => { const map = new Map(); list.forEach(item => { const key = keyOf(item); if (!key) return; const group = map.get(key) || []; group.push(item); map.set(key, group); }); return map; };
const avg = list => list.length ? list.reduce((a, b) => a + b, 0) / list.length : null;

// Everything AAI knows about one period, worked out once.
export function analysePeriod({ trades = [], tradeReviews = [], markups = [], routine = null, previousFocus = '', isRunning = () => false, from = '', to = '' }) {
  const closed = trades.filter(trade => !isRunning(trade));
  const wins = closed.filter(trade => pnl(trade) > 0), losses = closed.filter(trade => pnl(trade) < 0);
  const ids = new Set(closed.map(trade => trade.id));
  const reviews = tradeReviews.filter(review => ids.has(review.tradeId));
  const reviewOf = new Map(reviews.map(review => [review.tradeId, review]));
  const rs = closed.map(rOf).filter(value => value != null);
  const sessions = [...groupBy(closed, sessionOf)].map(([name, list]) => ({ name, count: list.length, net: list.reduce((a, t) => a + pnl(t), 0), winRate: list.filter(t => pnl(t) > 0).length / list.length }));
  const pairs = [...groupBy(closed, pairOf)].map(([name, list]) => ({ name, count: list.length, net: list.reduce((a, t) => a + pnl(t), 0), winRate: list.filter(t => pnl(t) > 0).length / list.length }));
  const entryTypes = [...groupBy(closed, trade => String(trade.entryType || '').trim())].map(([name, list]) => ({ name, count: list.length, net: list.reduce((a, t) => a + pnl(t), 0), winRate: list.filter(t => pnl(t) > 0).length / list.length }));
  const mistakes = tally(closed.flatMap(trade => trade.mistakes || []), tag => clean(tag));
  const moodShifts = closed.filter(trade => trade.moodBefore && trade.moodAfter && trade.moodBefore !== trade.moodAfter).map(trade => `${trade.moodBefore} → ${trade.moodAfter}`);
  const brokeRule = trade => (trade.ruleEvaluations || []).some(rule => !rule.checked);
  const ruleMisses = tally(closed.filter(brokeRule).flatMap(trade => (trade.ruleEvaluations || []).filter(rule => !rule.checked).map(rule => rule.label || rule.name || rule.ruleId)), key => clean(key));
  const inRange = date => { const d = String(date || '').slice(0, 10); return (!from || d >= from) && (!to || d <= to); };
  const periodMarkups = markups.filter(markup => inRange(markup.date));
  const linkedIds = new Set(closed.map(trade => trade.premarketMarkupId).filter(Boolean));
  const linkedTrades = closed.filter(trade => trade.premarketMarkupId);
  const missedMarkups = periodMarkups.filter(markup => !linkedIds.has(markup.id) && /not executed|passed/i.test(String(markup.status || '')));
  const unplanned = closed.filter(trade => !trade.premarketMarkupId);
  const invalid = closed.filter(trade => brokeRule(trade) || (trade.mistakes || []).length);
  const days = [...new Set(closed.map(trade => String(trade.date || '').slice(0, 10)).filter(Boolean))];
  const completions = routine?.completions || {};
  const routineDays = days.filter(day => completions[day]?.completedAt || (completions[day]?.tickedIds || []).length);
  const routineSkippedDays = days.filter(day => !routineDays.includes(day));
  const score = key => avg(reviews.map(review => Number(review[key])).filter(value => Number.isFinite(value) && value > 0));
  const texts = field => reviews.map(review => clean(review[field])).filter(Boolean);
  const wentWrongText = [...texts('wentWrong'), ...texts('execution'), ...texts('adherence'), ...texts('psychology')];
  const doneWellText = texts('doneWell');
  const lessons = texts('lessons'), actions = texts('actions');
  const latest = list => list[list.length - 1] || '';
  const byDate = [...closed].sort((a, b) => `${a.date} ${a.time || ''}`.localeCompare(`${b.date} ${b.time || ''}`));
  const latestReviewed = [...byDate].reverse().map(trade => reviewOf.get(trade.id)).filter(Boolean);
  const markupOutcomes = periodMarkups.map(markup => clean(markup.sessionReview?.marketOutcome)).filter(Boolean);
  return {
    count: closed.length, wins: wins.length, losses: losses.length, winRate: closed.length ? wins.length / closed.length : 0,
    net: closed.reduce((a, t) => a + pnl(t), 0), avgR: rs.length ? avg(rs) : null,
    best: [...closed].sort((a, b) => pnl(b) - pnl(a))[0] || null, worst: [...closed].sort((a, b) => pnl(a) - pnl(b))[0] || null,
    sessions: sessions.sort((a, b) => b.net - a.net), pairs: pairs.sort((a, b) => b.net - a.net), entryTypes: entryTypes.sort((a, b) => b.net - a.net),
    winsList: wins, lossesList: losses, days, routineDays, routineSkippedDays, routineOn: routine ? routine.enabled !== false : false,
    reviewed: reviews.length, reviewedShare: closed.length ? reviews.length / closed.length : 0,
    scores: { execution: score('executionScore'), adherence: score('adherenceScore'), psychology: score('psychologyScore') },
    goodPhrases: repeatedPhrases(doneWellText), badPhrases: repeatedPhrases(wentWrongText), doneWellText, wentWrongText,
    lesson: latestReviewed.map(review => clean(review.lessons)).find(Boolean) || latest(lessons), adjustment: latestReviewed.map(review => clean(review.actions)).find(Boolean) || latest(actions),
    mistakes, mistakeCost: mistakeCosts(closed), costliest: costliestMistake(mistakeCosts(closed)), moodShifts, ruleMisses, brokeRuleCount: closed.filter(brokeRule).length,
    markups: periodMarkups.length, linkedTrades, linkedWins: linkedTrades.filter(t => pnl(t) > 0).length, unplanned, missedMarkups, invalid, markupOutcomes,
    previousFocus: clean(previousFocus),
  };
}

const UNIT = { week: 'week', month: 'month', quarter: 'quarter', year: 'year' };
const nextOf = kind => kind === 'year' ? 'next year' : `next ${UNIT[kind] || 'period'}`;

// Which topic a box asks about, from its key or its question.
export function topicOf(key, label = '') {
  const k = String(key || ''), q = String(label || '').toLowerCase();
  const byKey = { wentWell: 'well', overall: 'well', overallWell: 'well', fix: 'fix', mistakes: 'fix', focus: 'focus', goalNext: 'focus', overallAdjustment: 'focus', overview: 'performance', glance0: 'performance', invalid: 'invalid', glance1: 'invalid', missedTrades: 'missed', glance2: 'missed', strategyPerformance: 'strategy', glance3: 'strategy', technical0: 'wins', technicalWins: 'wins', technical1: 'losses', technicalLosses: 'losses', technical2: 'rules', technicalRules: 'rules', habits: 'habits', habitDrift: 'drift', habitChange: 'habitChange', markups: 'bias', markupMisalignment: 'misalign', markupExecution: 'planAlign', goals: 'goals', goalImpact: 'impact', overallLessons: 'lessons', mistakePatterns: 'patterns', mistakeInterrupt: 'interrupt' };
  if (/did i complete the goals/.test(q)) return 'goalsReview';
  if (/habits will i keep|keep or strengthen/.test(q)) return 'habitsKeep';
  if (/recurring mistakes/.test(q)) return 'fix';
  if (byKey[k]) return byKey[k] === 'goals' ? (/next|goal/.test(q) ? 'focus' : 'focus') : byKey[k];
  if (/went well|did i do well|did well/.test(q)) return 'well';
  if (/fix|mistake/.test(q)) return 'fix';
  if (/focus|goal/.test(q)) return 'focus';
  if (/winning trades/.test(q)) return 'wins';
  if (/losing trades/.test(q)) return 'losses';
  if (/rules? i need|tweak/.test(q)) return 'rules';
  if (/routine|habit/.test(q)) return 'habits';
  if (/bias|markup/.test(q)) return 'bias';
  if (/lesson/.test(q)) return 'lessons';
  if (/performance/.test(q)) return 'performance';
  if (/missed/.test(q)) return 'missed';
  if (/invalid/.test(q)) return 'invalid';
  return null;
}

// One answer per topic, short and in the member's voice.
export function writeTopic(topic, a, { kind = 'week', money = v => `${v < 0 ? '-' : '+'}$${Math.abs(v).toFixed(2)}` } = {}) {
  if (!a.count && !['focus', 'goalsReview', 'habits', 'missed'].includes(topic)) return '';
  const unit = UNIT[kind] || 'period';
  const bestSession = a.sessions.find(s => s.name && s.net > 0 && s.count >= 1);
  const worstSession = [...a.sessions].reverse().find(s => s.name && s.net < 0);
  const topBad = a.badPhrases[0], topGood = a.goodPhrases[0];
  // The costliest tagged mistake leads; otherwise the most frequent one.
  const topMistake = a.costliest ? [a.costliest.tag, a.costliest.count] : a.mistakes[0];
  const r = a.avgR != null ? ` Average ${a.avgR >= 0 ? '+' : ''}${a.avgR.toFixed(1)}R.` : '';
  const label = trade => `${pairOf(trade) || 'Trade'}${dirOf(trade) ? ` ${dirOf(trade).replace(/s$/, '')}` : ''}`;
  const focusLine = () => sentence(a.adjustment || a.lesson || (topBad ? `Stop ${topBad.phrase.replace(/^i /, '')}` : topMistake ? `No more "${topMistake[0]}"` : bestSession ? `Trade my ${bestSession.name} setups and nothing else` : 'Follow my plan on every trade'));
  switch (topic) {
    case 'performance':
      return `${plural(a.count, 'trade')}, ${a.wins} ${a.wins === 1 ? 'win' : 'wins'}, ${money(a.net)} (${Math.round(a.winRate * 100)}% win rate).${r}`;
    case 'well': {
      const lines = [`${plural(a.count, 'trade')}, ${a.wins} ${a.wins === 1 ? 'win' : 'wins'}, ${money(a.net)}.`];
      if (bestSession && a.sessions.length > 1) lines.push(`My ${bestSession.name} trades were my best (${money(bestSession.net)}).`);
      else if (a.best && pnl(a.best) > 0) lines.push(`My best trade was ${label(a.best)}, ${money(pnl(a.best))}.`);
      if (topGood) lines.push(`I wrote "${topGood.phrase}" ${times(topGood.count)} in my reviews.`);
      else if (a.scores.execution >= 4) lines.push(`My execution averaged ${a.scores.execution.toFixed(1)}/5.`);
      if (a.previousFocus && kind === 'week' && (!topBad || !a.previousFocus.toLowerCase().includes(topBad.phrase))) lines.push(`I kept last ${unit}'s focus: "${a.previousFocus}".`);
      return lines.slice(0, 3).join(' ');
    }
    case 'fix': {
      const lines = [];
      if (a.costliest) lines.push(fixLine(a.costliest, { money, period: `this ${unit}` }));
      if (a.losses && a.worst) lines.push(a.losses === 1 ? `My one loss was ${label(a.worst)} (${money(pnl(a.worst))})${worstSession ? ` in ${worstSession.name}` : ''}.` : `${a.losses} losses cost me ${money(a.lossesList.reduce((s, t) => s + pnl(t), 0))}${worstSession ? `, most of it in ${worstSession.name}` : ''}.`);
      if (topBad) lines.push(`I wrote "${topBad.phrase}" ${times(topBad.count)}.`);
      if (a.costliest) { const next = a.mistakeCost.rows.find(row => row.key !== a.costliest.key && row.pnl < 0); if (next) lines.push(`${next.tag} cost me ${money(Math.abs(next.pnl)).replace(/^\+/, '')} too.`); }
      else if (a.mistakeCost?.rows.length && !a.mistakeCost.enough) lines.push(tooFewLine(a.mistakeCost));
      else if (topMistake) lines.push(`I logged "${topMistake[0]}" ${times(topMistake[1])}.`);
      if (a.brokeRuleCount) lines.push(`I broke a rule on ${plural(a.brokeRuleCount, 'trade')}.`);
      const low = Object.entries(a.scores).filter(([, v]) => v != null).sort((x, y) => x[1] - y[1])[0];
      if (lines.length < 3 && low && low[1] < 4) lines.push(`${low[0][0].toUpperCase()}${low[0].slice(1)} was my lowest review score (${low[1].toFixed(1)}/5).`);
      return lines.slice(0, 3).join(' ') || 'No losses or logged mistakes this time. I need to keep the same discipline.';
    }
    case 'focus': return focusLine();
    case 'goalsReview': {
      if (!a.previousFocus) return a.count ? `I didn't write a goal for this ${unit} before it started. ${focusLine()}` : '';
      const slipped = topBad && a.previousFocus.toLowerCase().split(/\s+/).some(word => word.length > 3 && topBad.phrase.includes(word));
      return `My goal was "${a.previousFocus}". ${slipped ? `Partly: I still wrote "${topBad.phrase}" ${times(topBad.count)}.` : a.losses <= a.wins ? 'Mostly yes, and my results show it.' : 'Not fully; my losses outweighed my wins.'}`;
    }
    case 'wins': {
      if (!a.wins) return 'I had no winning trades this time.';
      const s = tally(a.winsList, sessionOf)[0], p = tally(a.winsList, pairOf)[0], d = tally(a.winsList, dirOf)[0];
      const linked = a.winsList.filter(t => t.premarketMarkupId).length;
      const bits = [s && `${s[1]} of ${a.wins} in ${s[0]}`, p && `${p[1] === a.wins ? 'all' : p[1]} on ${p[0]}${d ? ` ${d[0]}` : ''}`, linked && `${linked} followed a markup`].filter(Boolean);
      return sentence(`My wins had this in common: ${bits.join(', ')}`);
    }
    case 'losses': {
      if (!a.losses) return 'I had no losing trades this time.';
      const s = tally(a.lossesList, sessionOf)[0], p = tally(a.lossesList, pairOf)[0];
      const unplanned = a.lossesList.filter(t => !t.premarketMarkupId).length;
      const tags = tally(a.lossesList.flatMap(t => t.mistakes || []), tag => tag)[0];
      const bits = [s && `${s[1] === a.losses ? (a.losses === 1 ? 'it was' : 'all were') : `${s[1]} were`} in ${s[0]}`, p && a.pairs.length > 1 && `${p[0]}`, unplanned && `${unplanned} had no markup`, tags && `"${tags[0]}" logged ${times(tags[1])}`].filter(Boolean);
      return sentence(`${a.losses === 1 ? 'My loss' : 'My losses'}: ${bits.join(', ') || 'no clear pattern yet'}`);
    }
    case 'rules': {
      if (a.ruleMisses.length) return sentence(`I skipped "${a.ruleMisses[0][0]}" ${times(a.ruleMisses[0][1])}; I'll make it a must-tick before entry`);
      if (topMistake && topMistake[1] >= 2) return sentence(`Add a rule against "${topMistake[0]}"; it happened ${times(topMistake[1])}`);
      if (worstSession && bestSession) return sentence(`Consider only trading ${bestSession.name}; ${worstSession.name} lost me ${money(Math.abs(worstSession.net)).replace(/^[+]/, '')}`);
      return 'No rule changes needed yet; my rules held up.';
    }
    case 'habits': case 'drift': case 'habitChange': case 'habitsKeep': {
      if (!a.days.length) return '';
      if (!a.routineOn) return topic === 'habitChange' ? 'Turn my Start Day routine on so I check myself before trading.' : `I traded on ${plural(a.days.length, 'day')}; my Start Day routine is turned off.`;
      const done = a.routineDays.length, all = a.days.length;
      if (topic === 'drift') return a.routineSkippedDays.length ? sentence(`I skipped Start Day on ${plural(a.routineSkippedDays.length, 'trading day')}${a.lossesList.some(t => a.routineSkippedDays.includes(String(t.date).slice(0, 10))) ? ', and some of my losses came on those days' : ''}`) : 'I did Start Day on every trading day.';
      if (topic === 'habitChange') return a.routineSkippedDays.length ? 'No trade until Start Day is done.' : 'Keep doing Start Day before every session.';
      if (topic === 'habitsKeep') return sentence(`Keep Start Day (done on ${done} of ${all} trading days)${topGood ? ` and keep "${topGood.phrase}"` : ''}`);
      return sentence(`I traded on ${plural(all, 'day')} and did Start Day on ${done} of them`);
    }
    case 'bias': case 'planAlign': {
      if (!a.markups && !a.linkedTrades.length) return topic === 'bias' ? 'I didn\'t mark up any plans this time, so I can\'t judge my bias.' : 'None of my trades were linked to a markup.';
      const line = `${a.linkedTrades.length} of ${plural(a.count, 'trade')} followed a markup${a.linkedTrades.length ? `, and ${a.linkedWins} of those won` : ''}.`;
      return topic === 'planAlign' ? `${line}${a.unplanned.length ? ` ${plural(a.unplanned.length, 'trade')} drifted from my plans.` : ''}` : `${line}${a.markupOutcomes.length ? ` I wrote "${a.markupOutcomes[a.markupOutcomes.length - 1]}" on my last markup review.` : ''}`;
    }
    case 'misalign': return a.unplanned.filter(t => pnl(t) < 0).length ? sentence(`${plural(a.unplanned.filter(t => pnl(t) < 0).length, 'losing trade')} had no markup behind it`) : 'My bias lined up with my trades this time.';
    case 'invalid': return a.invalid.length ? sentence(`${plural(a.invalid.length, 'trade')} broke a rule or had a mistake logged${a.unplanned.length ? `; ${a.unplanned.length} had no markup` : ''}`) : 'None. Every trade followed my rules.';
    case 'missed': return a.missedMarkups.length ? sentence(`${plural(a.missedMarkups.length, 'planned setup')} I marked up but didn't take`) : a.markups ? 'None. I took the setups I planned.' : '';
    case 'strategy': {
      const list = (a.entryTypes.filter(e => e.name).length ? a.entryTypes.filter(e => e.name) : a.sessions.filter(s => s.name));
      if (!list.length) return '';
      const best = list[0], worst = list[list.length - 1];
      return list.length > 1 ? sentence(`${best.name} worked best (${Math.round(best.winRate * 100)}% wins, ${money(best.net)}); ${worst.name} was weakest (${money(worst.net)})`) : sentence(`${best.name}: ${Math.round(best.winRate * 100)}% wins, ${money(best.net)}`);
    }
    case 'lessons': return sentence(a.lesson || (topBad ? `When I ${topBad.phrase.replace(/^i /, '')}, I lose` : 'Patience pays; my best trades were planned'));
    case 'patterns': return a.moodShifts.length ? sentence(`My mood shifted on ${plural(a.moodShifts.length, 'trade')} (${a.moodShifts[0]})${topMistake ? ` and "${topMistake[0]}" showed up again` : ''}`) : topMistake ? sentence(`"${topMistake[0]}" showed up ${times(topMistake[1])}`) : 'No emotional pattern stood out.';
    case 'interrupt': return topMistake ? sentence(`Before every entry I'll ask myself: am I about to repeat "${topMistake[0]}"?`) : topBad ? sentence(`A sticky note on my screen: don't ${topBad.phrase.replace(/^i /, '')}`) : 'Keep Start Day as my reminder before each session.';
    case 'impact': return bestSession ? sentence(`Sticking to ${bestSession.name} had the biggest impact (${money(bestSession.net)})`) : a.previousFocus ? sentence(`"${a.previousFocus}" had the biggest impact`) : '';
    default: return '';
  }
}

// Draft every box in a reflection section. fields: [{ key, label }]. Returns { drafts: { key: text }, nudge }.
export function draftReflection({ kind = 'week', fields = [], analysis, money }) {
  const drafts = {};
  for (const field of fields) {
    const topic = topicOf(field.key, field.label);
    const text = topic ? writeTopic(topic, analysis, { kind, money }) : '';
    if (text) drafts[field.key] = text;
  }
  const unreviewed = analysis.count - analysis.reviewed;
  const nudge = analysis.count && analysis.reviewedShare < 0.5 ? `Review your other ${plural(unreviewed, 'trade')} to get a sharper reflection.` : '';
  return { drafts, nudge, empty: fields.filter(field => !drafts[field.key]).map(field => field.key) };
}
