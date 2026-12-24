// AAI's answers from live journal data. Read-only: nothing here changes or saves anything.
// Each skill: id, keywords, phrasings (for the matcher), run(ctx) -> answer block (or a Promise of one).
// Block: { mood, lead, stats?: [{label, value, tone}], items?: [{text, sub, tone, open}], note?, source, actions?: [{label, open}] }
import { startOfDisplayWeek } from '../displayPreferences.js';
import { makeIndex, makePct, dueOf, readStore, labelOf, LEVEL_NAMES } from '../goalsModel.js';
import { loadUserGoals } from '../goalsCloud.js';
import { collectSavings } from '../goalsSavings.js';
import { collectTradingAccounts } from '../goalsAccounts.js';
import { savingsAllocation, savingsReminderDue, savingsReminderScheduledAt } from '../savingsSchedule.js';
import { getCalendarWeek } from '../forexFactory.js';
import { fetchMyNotifications } from '../memberAccess.js';
import { tradesToReview } from '../tradeNotices.js';
import { routineDayKey } from '../dailyRoutine.js';
import { mistakeAnswer } from './aaiMistakes.js';
import { MORE_SKILLS, sessionLine, currentSession } from './aaiMoreSkills.js';
export { sessionLine, currentSession };

const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const pnl = trade => Number(trade?.pnl) || 0;
const sum = list => list.reduce((total, trade) => total + pnl(trade), 0);
const pct = (part, whole) => whole ? Math.round(part / whole * 100) : 0;
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const shortDay = iso => { const [y, m, d] = String(iso || '').split('-').map(Number); return y ? new Date(y, m - 1, d).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' }) : ''; };
const tradeName = trade => `${trade.asset || 'Trade'}${trade.direction ? ` ${String(trade.direction).replace(/^\w/, c => c.toUpperCase())}` : ''}`;
const tone = value => value > 0 ? 'profit' : value < 0 ? 'loss' : 'muted';
const closed = ctx => (ctx.trades || []).filter(trade => !ctx.isRunning?.(trade));
const inRange = (trade, from, to) => { const d = String(trade.date || '').slice(0, 10); return d >= from && d < to; };
const dayName = date => date.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
const byDate = list => [...list].sort((a, b) => `${a.closeDate || a.date || ''} ${a.closeTime || a.time || ''}`.localeCompare(`${b.closeDate || b.date || ''} ${b.closeTime || b.time || ''}`));
const cumulative = list => { let run = 0; return [0, ...byDate(list).map(trade => (run += pnl(trade)))]; };
const unavailable = (what, source) => ({ mood: 'calm', lead: `I couldn’t read ${what} right now. Try again in a moment.`, source });

function weekStats(ctx, offset = 0) {
  const start = startOfDisplayWeek(ctx.now || new Date());
  start.setDate(start.getDate() + offset * 7);
  const end = new Date(start); end.setDate(end.getDate() + 7);
  const list = closed(ctx).filter(trade => inRange(trade, ymd(start), ymd(end)));
  return { start, end, list, wins: list.filter(trade => pnl(trade) > 0), net: sum(list) };
}

function challengeCard(list, ctx) {
  return { type: 'challenge', items: list.map(item => {
    const toGo = item.target > item.balance ? item.target - item.balance : 0;
    const span = item.target && item.start != null && item.target > item.start ? item.target - item.start : 0;
    return { name: item.name, level: item.level, levels: item.levels, passed: item.passed, complete: item.complete, failed: item.failed,
      toGoText: toGo ? ctx.fmtMoney(toGo).replace(/^\+/, '') : '', winText: item.winTarget ? ctx.fmtMoney(item.winTarget) : '',
      targetPct: span ? Math.max(0, Math.min(1, (item.balance - item.start) / span)) : null };
  }) };
}



export const AAI_SKILLS = [
  {
    id: 'week', keywords: ['this week', 'week', 'weekly result', 'how did my trade', 'trades go', 'my week'],
    phrasings: ['how did my trades go this week', 'how was my week', 'how am i doing this week'],
    run(ctx) {
      const { start, list, wins, net } = weekStats(ctx);
      const last = weekStats(ctx, -1);
      if (!list.length) return { mood: 'calm', lead: `No closed trades yet this week (since ${start.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' })}).${last.list.length ? ` Last week you took ${plural(last.list.length, 'trade')} for ${ctx.fmtMoney(last.net)}.` : ''}`, source: 'From Trade Logs · this week' };
      const best = [...list].sort((a, b) => pnl(b) - pnl(a))[0], worst = [...list].sort((a, b) => pnl(a) - pnl(b))[0];
      return {
        mood: net >= 0 ? 'win' : 'calm',
        lead: net >= 0 ? `A good week so far. You’re up ${ctx.fmtMoney(net)}.` : `A tough week so far: ${ctx.fmtMoney(net)}. Losses are part of it; stick to your plan.`,
        stats: [{ label: 'Trades', value: String(list.length) }, { label: 'Win rate', value: `${pct(wins.length, list.length)}%` }, { label: 'Net', value: ctx.fmtMoney(net), tone: tone(net) }],
        items: [
          { text: `Best: ${tradeName(best)}`, sub: `${shortDay(best.date)} · ${ctx.fmtMoney(pnl(best))}`, tone: tone(pnl(best)) },
          ...(list.length > 1 ? [{ text: `Worst: ${tradeName(worst)}`, sub: `${shortDay(worst.date)} · ${ctx.fmtMoney(pnl(worst))}`, tone: tone(pnl(worst)) }] : []),
        ],
        note: last.list.length ? `Last week: ${plural(last.list.length, 'trade')}, ${ctx.fmtMoney(last.net)}.` : '',
        card: { type: 'week', range: `This week · ${dayName(start)} – ${dayName(new Date(start.getTime() + 6 * 86400000))}`, net, netText: ctx.fmtMoney(net), trades: list.length, wins: wins.length, losses: list.filter(trade => pnl(trade) < 0).length, winRate: pct(wins.length, list.length),
          caption: net >= 0 ? (last.list.length ? `Last week: ${ctx.fmtMoney(last.net)}` : 'You stayed patient. Keep it going.') : 'Stick to your plan. One week doesn’t define you.',
          curve: cumulative(list), best: pnl(best) > 0 ? { name: tradeName(best), day: shortDay(best.date).split(',')[0], value: ctx.fmtMoney(pnl(best)) } : null,
          worst: list.length > 1 && pnl(worst) < 0 ? { name: tradeName(worst), day: shortDay(worst.date).split(',')[0], value: ctx.fmtMoney(pnl(worst)) } : null },
        source: 'From Trade Logs · this week', actions: [{ label: 'Open Trade Logs', open: 'tradelog' }],
      };
    },
  },
  {
    id: 'markups-today', keywords: ['markup', 'marked up', 'plans today', 'my plan', 'trade the plan', 'followed my plan', 'trade my markups'],
    phrasings: ['did i trade the plans i marked up today', 'did i follow my markups', 'did i trade my plan today'],
    run(ctx) {
      const today = ymd(ctx.now || new Date());
      const marked = (ctx.markups || []).filter(markup => String(markup.date || '').slice(0, 10) === today);
      const todays = (ctx.trades || []).filter(trade => String(trade.date || '').slice(0, 10) === today);
      if (!marked.length && !todays.length) return { mood: 'calm', lead: 'You haven’t marked up any plans or taken any trades today yet.', source: 'From Markups and Trade Logs · today', actions: [{ label: 'New markup', open: 'markups' }] };
      const used = new Set(todays.map(trade => trade.premarketMarkupId).filter(Boolean));
      const off = todays.filter(trade => !trade.premarketMarkupId);
      const items = marked.map(markup => {
        const taken = todays.filter(trade => trade.premarketMarkupId === markup.id);
        return { text: `${markup.instrument || markup.market || 'Markup'}${markup.bias ? ` · ${markup.bias}` : ''}`, sub: taken.length ? `Traded · ${taken.map(trade => ctx.isRunning?.(trade) ? 'still open' : ctx.fmtMoney(pnl(trade))).join(', ')}` : 'Not traded', tone: taken.length ? 'profit' : 'muted' };
      });
      off.forEach(trade => items.push({ text: `${tradeName(trade)} · no markup`, sub: 'Taken outside your plans', tone: 'warn' }));
      const tradedPlans = marked.filter(markup => used.has(markup.id)).length;
      return {
        mood: off.length ? 'alert' : 'idle',
        lead: marked.length ? `You marked up ${plural(marked.length, 'plan')} today and traded ${tradedPlans} of them.${off.length ? ` ${plural(off.length, 'trade')} had no markup.` : ' Every trade today came from a plan. 👌'}` : `No markups today, but you took ${plural(todays.length, 'trade')}.`,
        items, source: 'From Markups and Trade Logs · today', actions: [{ label: 'Open Markups', open: 'markups' }],
      };
    },
  },
  {
    id: 'needs-review', keywords: ['need a review', 'needs review', 'unreviewed', 'not reviewed', 'still need', 'review', 'waiting for review'],
    phrasings: ['which trades still need a review', 'what do i need to review', 'which trades are not reviewed'],
    run(ctx) {
      const waiting = tradesToReview({ trades: ctx.trades || [], reviews: ctx.reviews || [], isRunning: ctx.isRunning || (() => false) });
      if (!waiting.length) return { mood: 'win', lead: 'Every closed trade has a review. Nice work.', source: 'From Trade Logs and Review' };
      return {
        mood: 'alert', lead: `${plural(waiting.length, 'trade')} ${waiting.length === 1 ? 'is' : 'are'} waiting for a review${waiting.length > 5 ? '. Here are the oldest 5' : ''}.`,
        items: waiting.slice(0, 5).map(trade => ({ text: tradeName(trade), sub: `${shortDay(trade.date)} · ${ctx.fmtMoney(pnl(trade))}`, tone: tone(pnl(trade)), open: 'reviews' })),
        source: 'From Trade Logs and Review', actions: [{ label: 'Start reviewing', open: 'reviews' }],
      };
    },
  },
  {
    id: 'challenge', keywords: ['challenge', 'level', 'pass this level', 'pass level', 'next level', 'compounding'],
    phrasings: ['where am i on my challenge', 'what do i need to pass this level', 'how far am i in the challenge'],
    run(ctx) {
      const list = (ctx.challenges || []).filter(item => item && item.state);
      if (!list.length) return { mood: 'calm', lead: 'There’s no challenge running on this account yet.', source: 'From Challenge', actions: [{ label: 'Set up a challenge', open: 'challenge' }] };
      const line = item => item.failed ? `Ended on Level ${item.level}` : item.complete ? 'Complete' : `Level ${item.level} of ${item.levels}${item.target > item.balance ? ` · ${ctx.fmtMoney(item.target - item.balance)} to pass` : ''}`;
      if (list.length > 1) {
        const closest = list.filter(item => !item.failed && !item.complete && item.target).sort((a, b) => (a.target - a.balance) - (b.target - b.balance))[0];
        return {
          mood: 'idle', lead: `You have ${list.length} challenges running.${closest ? ` ${closest.name} is closest to its next level.` : ''}`,
          items: list.map(item => ({ text: item.name, sub: `${line(item)}${item.winTarget && !item.complete && !item.failed ? ` · a win of ${ctx.fmtMoney(item.winTarget)}+ passes` : ''}`, tone: item.failed ? 'loss' : item.complete ? 'profit' : 'accent', open: 'challenge' })),
          note: ctx.guardrails?.tradeEntryLocked ? 'Trading is locked by your loss limit until it resets.' : '',
          card: challengeCard(list, ctx),
          source: 'From Challenge', actions: [{ label: 'Open Challenge', open: 'challenge' }],
        };
      }
      const item = list[0];
      if (item.failed) return { mood: 'calm', lead: `${item.name}’s challenge ended on Level ${item.level}. You can start a new one from the Challenge page.`, source: 'From Challenge', actions: [{ label: 'Open Challenge', open: 'challenge' }] };
      if (item.complete) return { mood: 'win', lead: `${item.name}’s challenge is complete. 🎉`, source: 'From Challenge', actions: [{ label: 'Open Challenge', open: 'challenge' }] };
      const toGo = Math.max(0, item.target - item.balance);
      const stats = [{ label: 'Level', value: `${item.level} of ${item.levels}` }];
      if (item.target) stats.push({ label: 'Target', value: ctx.fmtMoney(item.target) }, { label: 'To go', value: ctx.fmtMoney(toGo), tone: toGo ? 'accent' : 'profit' });
      return {
        mood: toGo ? 'idle' : 'win',
        lead: toGo ? `You’re on Level ${item.level} of ${item.levels}. You need ${ctx.fmtMoney(toGo)} more to pass it.` : 'You’ve reached this level’s target. Your next win moves you up.',
        stats,
        note: [item.winTarget ? `A win of ${ctx.fmtMoney(item.winTarget)} or more passes the level.` : '', item.risk ? `Risk per trade: ${ctx.fmtMoney(item.risk)}.` : '', ctx.guardrails?.tradeEntryLocked ? 'Trading is locked by your loss limit until it resets.' : ''].filter(Boolean).join(' '),
        card: challengeCard(list, ctx),
        source: `From Challenge · ${item.name}`, actions: [{ label: 'Open Challenge', open: 'challenge' }],
      };
    },
  },
  {
    id: 'goals', keywords: ['goal', 'missed goal', 'goals coming up', 'coming up next', 'upcoming goal'],
    phrasings: ['which goals did i miss and whats coming up next', 'what goals are due', 'how are my goals'],
    async run(ctx) {
      let store = null;
      try { store = readStore(ctx.userId); } catch { store = null; }
      if (!store?.goals?.length) { const loaded = await loadUserGoals(ctx.userId).catch(() => null); store = loaded?.data || store; }
      const goals = (store?.goals || []).filter(goal => goal && goal.title);
      if (!goals.length) return { mood: 'calm', lead: 'You don’t have any goals yet.', source: 'From Goals', actions: [{ label: 'Add a goal', open: 'goals' }] };
      let progress = () => 0;
      try { const accounts = collectTradingAccounts(ctx.accounts || [], ctx.financeTotals); progress = makePct(makeIndex(goals), accounts, collectSavings(ctx.accounts || [])); } catch { /* progress stays unknown */ }
      const today = new Date(ctx.now || Date.now()); today.setHours(0, 0, 0, 0);
      const monthAgo = new Date(today); monthAgo.setDate(monthAgo.getDate() - 31);
      const leaf = goals.filter(goal => !goals.some(other => other.par === goal.id));
      const missed = leaf.filter(goal => { const due = dueOf(goal); return due < today && due >= monthAgo && progress(goal) < 100; }).sort((a, b) => dueOf(b) - dueOf(a));
      const next = leaf.filter(goal => dueOf(goal) >= today && progress(goal) < 100).sort((a, b) => dueOf(a) - dueOf(b));
      const items = [
        ...missed.slice(0, 3).map(goal => ({ text: goal.title, sub: `Missed · ${LEVEL_NAMES[goal.L] || ''} ${labelOf(goal)} · ${progress(goal)}%`, tone: 'loss', open: 'goals' })),
        ...next.slice(0, 3).map(goal => ({ text: goal.title, sub: `Due ${dueOf(goal).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })} · ${progress(goal)}%`, tone: 'warn', open: 'goals' })),
      ];
      return {
        mood: missed.length ? 'calm' : 'idle',
        lead: `${missed.length ? `You missed ${plural(missed.length, 'goal')} in the last month.` : 'No missed goals in the last month.'} ${next.length ? `${plural(next.length, 'goal')} ${next.length === 1 ? 'is' : 'are'} coming up.` : 'Nothing else is due.'}`,
        items, source: 'From Goals', actions: [{ label: 'Open Goals', open: 'goals' }],
      };
    },
  },
  {
    id: 'account', keywords: ['account doing', 'how is my account', 'improve', 'what should i improve', 'performance', 'how am i doing'],
    phrasings: ['how is my account doing and what should i improve', 'how is my account doing', 'what should i improve'],
    run(ctx) {
      const now = ctx.now || new Date();
      const month = `${now.getFullYear()}-${pad(now.getMonth() + 1)}`;
      const all = closed(ctx);
      const list = all.filter(trade => String(trade.date || '').startsWith(month));
      const wins = list.filter(trade => pnl(trade) > 0), losses = list.filter(trade => pnl(trade) < 0);
      const net = sum(list);
      const avgWin = wins.length ? sum(wins) / wins.length : 0, avgLoss = losses.length ? sum(losses) / losses.length : 0;
      const tips = [];
      const by = (key, label) => {
        const groups = {};
        all.slice(-60).forEach(trade => { const value = key(trade); if (value) (groups[value] ||= []).push(trade); });
        const ranked = Object.entries(groups).filter(([, items]) => items.length >= 3).map(([name, items]) => ({ name, net: sum(items), rate: pct(items.filter(trade => pnl(trade) > 0).length, items.length), count: items.length })).sort((a, b) => a.net - b.net);
        if (ranked.length > 1 && ranked[0].net < 0) tips.push(`Your weakest ${label} lately is ${ranked[0].name}: ${ranked[0].rate}% wins over ${ranked[0].count} trades (${ctx.fmtMoney(ranked[0].net)}).`);
      };
      by(trade => trade.session || trade.entrySession, 'session');
      by(trade => { const [y, m, d] = String(trade.date || '').split('-').map(Number); return y ? new Date(y, m - 1, d).toLocaleDateString(undefined, { weekday: 'long' }) : ''; }, 'day');
      by(trade => trade.asset, 'pair');
      if (avgLoss && avgWin && Math.abs(avgLoss) > avgWin) tips.push(`Your average loss (${ctx.fmtMoney(avgLoss)}) is bigger than your average win (${ctx.fmtMoney(avgWin)}). Protect your stop and let winners reach target.`);
      if (!list.length) return { mood: 'calm', lead: 'No closed trades this month yet.', note: tips.slice(0, 2).join(' '), source: 'From Trade Logs' };
      return {
        mood: net >= 0 ? 'win' : 'calm',
        lead: `This month you’re ${net >= 0 ? 'up' : 'down'} ${ctx.fmtMoney(Math.abs(net))} over ${plural(list.length, 'trade')}.`,
        stats: [{ label: 'Win rate', value: `${pct(wins.length, list.length)}%` }, { label: 'Avg win', value: ctx.fmtMoney(avgWin), tone: 'profit' }, { label: 'Avg loss', value: ctx.fmtMoney(avgLoss), tone: 'loss' }],
        note: tips.length ? `What to improve: ${tips.slice(0, 2).join(' ')}` : 'Nothing stands out to fix. Keep doing what you’re doing.',
        card: (() => {
          const g = ctx.guardrails || {};
          const todayKey = ymd(ctx.now || new Date());
          const balance = Number.isFinite(ctx.accountBalance) ? ctx.accountBalance : Number(g.guardrailBalance) || 0, month = net, today = sum(all.filter(trade => String(trade.date || '').slice(0, 10) === todayKey));
          const base = balance - month;
          const recent = byDate(all).slice(-60), curve = cumulative(recent);
          let peak = -Infinity, drop = 0; curve.forEach(value => { peak = Math.max(peak, value); drop = Math.max(drop, peak - value); });
          const grossWin = wins.reduce((total, trade) => total + pnl(trade), 0), grossLoss = Math.abs(losses.reduce((total, trade) => total + pnl(trade), 0));
          return { type: 'account', name: ctx.accountName || ctx.account?.name || 'Trading account', healthy: month >= 0 && !g.tradeEntryLocked,
            balanceText: ctx.fmtMoney(balance).replace(/^\+/, ''), today, todayText: ctx.fmtMoney(today), month, monthText: base > 0 ? `${month >= 0 ? '+' : ''}${(month / base * 100).toFixed(1)}%` : ctx.fmtMoney(month),
            winRate: pct(wins.length, list.length), curve,
            stats: [{ label: 'Drawdown', value: drop ? `−${ctx.fmtMoney(drop).replace(/^[+−-]/, '')}` : 'None', tone: drop ? 'loss' : 'profit' },
              { label: 'Profit factor', value: grossLoss ? (grossWin / grossLoss).toFixed(2) : wins.length ? '∞' : '—' },
              { label: 'Avg win', value: ctx.fmtMoney(avgWin), tone: 'profit' }],
            tip: tips[0] ? tips[0].replace(/^Your /, 'your ') : '' };
        })(),
        source: 'From Trade Logs · this month', actions: [{ label: 'Open Analytics', open: 'analytics' }],
      };
    },
  },
  {
    id: 'case-studies', keywords: ['case study', 'case studies', 'study', 'unfinished', 'need work', 'research', 'playbook'],
    phrasings: ['which case studies are unfinished or need work', 'which studies need work'],
    run(ctx) {
      const studies = (ctx.caseStudies || []).filter(study => study && !study.archived);
      if (!studies.length) return { mood: 'calm', lead: 'You don’t have any case studies yet.', source: 'From Case Studies', actions: [{ label: 'Open Case Studies', open: 'case-studies' }] };
      const open = studies.filter(study => study.status !== 'Validated');
      const age = study => { const t = Date.parse(study.updatedAt || ''); return Number.isFinite(t) ? Math.floor((Date.now() - t) / 86400000) : null; };
      open.sort((a, b) => (age(b) ?? -1) - (age(a) ?? -1));
      if (!open.length) return { mood: 'win', lead: `All ${plural(studies.length, 'study', 'studies')} are validated.`, source: 'From Case Studies' };
      return {
        mood: 'idle', lead: `${plural(open.length, 'study', 'studies')} still need work.`,
        items: open.slice(0, 5).map(study => ({ text: study.title || 'Untitled study', sub: `${study.status || 'Draft'}${age(study) != null ? ` · last changed ${age(study) === 0 ? 'today' : `${plural(age(study), 'day')} ago`}` : ''}`, tone: age(study) > 14 ? 'warn' : 'muted', open: 'case-studies' })),
        source: 'From Case Studies', actions: [{ label: 'Open Case Studies', open: 'case-studies' }],
      };
    },
  },
  {
    id: 'routine', keywords: ['routine', 'daily routine', 'start day', 'checklist', 'following my routine'],
    phrasings: ['have i been following my daily routine', 'did i do my routine'],
    run(ctx) {
      const completions = ctx.routine?.completions || {};
      if (ctx.routine && ctx.routine.enabled === false) return { mood: 'calm', lead: 'Your daily routine is turned off.', source: 'From Daily routine', actions: [{ label: 'Open Journal Setup', open: 'management' }] };
      const days = [];
      const cursor = new Date(`${routineDayKey(ctx.now || new Date())}T12:00:00Z`);
      while (days.length < 10) { const day = cursor.getUTCDay(); if (day !== 0 && day !== 6) days.push(cursor.toISOString().slice(0, 10)); cursor.setUTCDate(cursor.getUTCDate() - 1); }
      const done = days.filter(day => completions[day]?.completedAt);
      const missedDays = days.filter(day => !completions[day]?.completedAt).slice(0, 4);
      const today = days[0];
      return {
        mood: done.length >= 8 ? 'win' : done.length >= 5 ? 'idle' : 'calm',
        lead: `You finished your Start Day routine on ${done.length} of the last ${days.length} trading days.${completions[today]?.completedAt ? ' Today is done.' : ' Today isn’t done yet.'}`,
        items: missedDays.map(day => ({ text: `Missed ${shortDay(day)}`, tone: 'warn' })),
        source: 'From Daily routine · last 10 trading days',
      };
    },
  },
  {
    id: 'loss-left', keywords: ['loss left', 'loss do i have left', 'risk guard', 'risk guards', 'daily loss', 'loss limit', 'how much can i lose', 'can i still trade'],
    phrasings: ['how much loss do i have left today', 'how close am i to my loss limit', 'can i still trade today'],
    run(ctx) {
      const g = ctx.guardrails;
      if (!g) return unavailable('your risk guards', 'From Challenge · risk guards');
      if (!g.dailyLossLimitPct && !g.monthlyLossLimitPct) return { mood: 'calm', lead: 'You haven’t set a daily or monthly loss limit for this account.', source: 'From Goals · loss limits', actions: [{ label: 'Set loss limits', open: 'goals' }] };
      const dayUsed = Math.max(0, -Number(g.dailyPnl || 0)), dayLeft = Math.max(0, Number(g.dailyLossCap || 0) - dayUsed);
      const monthUsed = Math.max(0, -Number(g.monthlyPnl || 0)), monthLeft = Math.max(0, Number(g.monthlyLossCap || 0) - monthUsed);
      const stats = [];
      if (g.dailyLossLimitPct) stats.push({ label: 'Today left', value: ctx.fmtMoney(dayLeft), tone: dayLeft ? 'warn' : 'loss' }, { label: 'Daily limit', value: ctx.fmtMoney(g.dailyLossCap) });
      if (g.monthlyLossLimitPct) stats.push({ label: 'Month left', value: ctx.fmtMoney(monthLeft), tone: monthLeft ? 'accent' : 'loss' });
      return {
        mood: g.tradeEntryLocked || (g.dailyLossLimitPct && dayLeft < g.dailyLossCap * 0.3) ? 'alert' : 'idle',
        lead: g.tradeEntryLocked ? 'Your loss limit is hit. New trades are locked until it resets. Take the rest of the day off.'
          : g.dailyLossLimitPct ? `You can lose ${ctx.fmtMoney(dayLeft)} more today before the daily limit locks trading.` : `You have ${ctx.fmtMoney(monthLeft)} left this month before the monthly limit.`,
        stats, source: 'From risk guards · today',
        card: { type: 'risk', locked: !!g.tradeEntryLocked,
          usedPct: g.dailyLossLimitPct && g.dailyLossCap ? Math.min(1, dayUsed / g.dailyLossCap) : g.monthlyLossCap ? Math.min(1, monthUsed / g.monthlyLossCap) : 0,
          leftText: ctx.fmtMoney(g.dailyLossLimitPct ? dayLeft : monthLeft).replace(/^\+/, ''),
          caption: g.tradeEntryLocked ? 'Limit reached. Trading is locked until it resets.' : g.dailyLossLimitPct ? 'left today before trading locks.' : 'left this month before trading locks.',
          daily: g.dailyLossLimitPct ? { usedText: ctx.fmtMoney(dayUsed).replace(/^\+/, ''), capText: ctx.fmtMoney(g.dailyLossCap).replace(/^\+/, ''), pct: g.dailyLossCap ? dayUsed / g.dailyLossCap : 0 } : null,
          monthly: g.monthlyLossLimitPct ? { usedText: ctx.fmtMoney(monthUsed).replace(/^\+/, ''), capText: ctx.fmtMoney(g.monthlyLossCap).replace(/^\+/, ''), pct: g.monthlyLossCap ? monthUsed / g.monthlyLossCap : 0 } : null },
      };
    },
  },
  {
    id: 'mistake', keywords: ['mistake', 'mistakes', 'common mistake', 'bad habit', 'what am i doing wrong', 'costly mistake', 'most costly', 'cost me', 'costing me', 'costs me', 'moving my stop', 'moved my stop', 'moving stop', 'entering early', 'entered early', 'entering late', 'closing too early', 'closed too early', 'oversized', 'revenge', 'fomo', 'no markup', 'session rule'],
    phrasings: ['whats my most costly mistake', 'how much has moving my stop cost me', 'what mistakes do i keep making', 'which mistake costs me the most', 'how much has entering early cost me'],
    run(ctx) { return mistakeAnswer(ctx); },
  },
  {
    id: 'savings', keywords: ['save', 'saving', 'savings', 'how much should i save', 'set aside', 'savings due'],
    phrasings: ['how much should i save this period', 'how much do i need to save'],
    run(ctx) {
      const owners = [ctx.account, ...(ctx.accounts || []).filter(item => item?.id !== ctx.account?.id)].filter(Boolean);
      const pairs = owners.flatMap(account => (account.savingsAccounts || []).filter(item => item && item.archived !== true).map(saving => ({ account, saving })));
      if (!pairs.length) return { mood: 'calm', lead: 'You don’t have a savings plan set up yet.', source: 'From Finance', actions: [{ label: 'Set up savings', open: 'finance' }] };
      const rows = pairs.map(({ account, saving }) => { let result = null; try { result = savingsAllocation(account, saving); } catch { result = null; } return { saving, result }; }).filter(row => row.result && row.result.target != null);
      if (!rows.length) return unavailable('your savings plan', 'From Finance');
      const due = rows.reduce((total, row) => total + (Number(row.result.remaining) || 0), 0);
      return {
        mood: due > 0 ? 'win' : 'idle',
        lead: due > 0 ? `Move ${ctx.fmtMoney(due)} to savings for this period.` : 'You’re up to date with savings for this period.',
        items: rows.map(row => ({ text: row.saving.name || 'Savings', sub: `${Number(row.saving.allocationPct) || 0}% of profit · ${ctx.fmtMoney(row.result.remaining)} left of ${ctx.fmtMoney(row.result.target)}`, tone: row.result.remaining > 0 ? 'warn' : 'profit', open: 'finance' })),
        card: (() => {
          const target = rows.reduce((total, row) => total + (Number(row.result.target) || 0), 0);
          const saved = rows.reduce((total, row) => total + (Number(row.result.transferred) || 0), 0);
          const first = rows[0].saving;
          let windowText = '';
          try { windowText = savingsReminderDue(first, ctx.now || new Date()) ? 'Window open now' : `Window opens ${savingsReminderScheduledAt(first, ctx.now || new Date()).toLocaleString(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' })}`; } catch { windowText = ''; }
          return { type: 'savings', period: (ctx.now || new Date()).toLocaleDateString(undefined, { month: 'long' }), windowText, due,
            rule: rows.length === 1 ? `Save ${Number(first.allocationPct) || 0}% of this period’s profit` : `${rows.length} savings plans`,
            dueText: ctx.fmtMoney(due).replace(/^\+/, ''), savedPct: target ? Math.min(1, saved / target) : due ? 0 : 1,
            savedText: ctx.fmtMoney(saved).replace(/^\+/, ''), targetText: ctx.fmtMoney(target).replace(/^\+/, ''),
            caption: due > 0 ? `${ctx.fmtMoney(saved).replace(/^\+/, '')} saved so far, ${ctx.fmtMoney(due).replace(/^\+/, '')} to go.` : 'All saved for this period.' };
        })(),
        source: 'From Finance · savings plan', actions: [{ label: 'Open Finance', open: 'finance' }],
      };
    },
  },
  {
    id: 'news', keywords: ['news', 'high impact', 'high-impact', 'economic', 'events today', 'red folder', 'before my session'],
    phrasings: ['is there high impact news before my session today', 'is there news today', 'any red folder news today'],
    async run(ctx) {
      let week = null;
      try { week = await getCalendarWeek(0); } catch { week = null; }
      const events = Array.isArray(week?.events) ? week.events : [];
      if (!events.length) return unavailable('the economic calendar', 'From News');
      const now = ctx.now || new Date();
      const endOfDay = new Date(now); endOfDay.setHours(23, 59, 59, 999);
      const traded = new Set((ctx.trades || []).slice(-40).flatMap(trade => { const s = String(trade.asset || '').toUpperCase().replace(/[^A-Z]/g, ''); return s.length >= 6 ? [s.slice(0, 3), s.slice(3, 6)] : s === 'XAUUSD' || s === 'GOLD' ? ['USD'] : []; }));
      const todays = events.filter(event => { const t = Date.parse(event.isoDate); return t >= now.getTime() - 3600000 && t <= endOfDay.getTime(); });
      const high = todays.filter(event => event.impact === 'high');
      const relevant = traded.size ? high.filter(event => traded.has(event.currency)) : high;
      if (!high.length) return { mood: 'idle', lead: `No high-impact news for the rest of today.${todays.length ? ` ${plural(todays.length, 'smaller event')} still to come.` : ''}`, source: 'From News · today', actions: [{ label: 'Open News', open: 'news' }] };
      return {
        mood: 'alert',
        lead: `Yes. ${plural(high.length, 'high-impact event')} later today${relevant.length && relevant.length < high.length ? `, ${relevant.length} on currencies you trade` : ''}. Avoid opening trades on those currencies around the release.`,
        items: high.slice(0, 5).map(event => ({ text: `${event.currency} · ${event.title}`, sub: `${new Date(event.isoDate).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })} · High`, tone: 'loss', open: 'news' })),
        source: 'From News · today', actions: [{ label: 'Open News', open: 'news' }],
      };
    },
  },
  {
    id: 'notifications', keywords: ['notification', 'notifications', 'alerts', 'bell', 'inbox', 'messages', 'read my notifications', 'any notifications', 'unread'],
    phrasings: ['whats in my notifications', 'do i have any notifications', 'read my notifications', 'read my alerts'],
    async run(ctx) {
      // Two sources: the bell's own notices on this device (reviews, loss limits, goals, news) and messages from the journal admin.
      const result = await fetchMyNotifications().catch(() => null);
      const local = (ctx.notices || []).filter(note => note && !note.read).sort((a, b) => (b.urgent - a.urgent) || (b.at - a.at));
      const notes = (result?.notes || []).filter(note => !note.read_at && !note.read);
      if (!result?.notes && !(ctx.notices || []).length) return unavailable('your notifications', 'From Notifications');
      const pageOf = to => ({ review: 'reviews', reviews: 'reviews', trade: 'tradelog', tradelog: 'tradelog', finance: 'finance', challenge: 'challenge', analytics: 'analytics', news: 'news', goals: 'goals', markups: 'markups' })[String(to || '').split(':')[0]] || undefined;
      const items = [
        ...local.slice(0, 6).map(note => ({ text: note.title, sub: [note.text, note.count > 1 ? `${note.count} items` : ''].filter(Boolean).join(' · '), tone: note.urgent ? 'loss' : note.kind === 'goal' ? 'profit' : 'warn', open: pageOf(note.to) })),
        ...notes.slice(0, 4).map(note => ({ text: note.title, sub: String(note.body || '').slice(0, 120), tone: 'accent' })),
      ];
      if (!items.length) return { mood: 'win', lead: 'You’re all caught up. No unread notifications.', source: 'From Notifications' };
      const urgent = local.filter(note => note.urgent).length;
      return { mood: urgent ? 'alert' : 'idle', lead: `You have ${plural(local.length + notes.length, 'unread notification')}${urgent ? `, ${urgent} urgent` : ''}. Here they are, newest and most urgent first.`, items, source: 'From your bell and journal messages' };
    },
  },
  ...MORE_SKILLS,
  {
    // Only when asked: what needs you today, as one short list. Start Day shows only while it isn't done.
    id: 'today', keywords: ['to do today', 'todo', 'to-do', 'to do list', 'my list', 'needs me today', 'need to do today', 'need today', 'should i do today'],
    phrasings: ['what do i need to do today', 'whats on my to do list'],
    run(ctx) {
      const brief = aaiBriefing(ctx);
      const items = brief.items.map(item => /routine/i.test(item.text) ? { ...item, text: 'Start Day routine', sub: 'Not done yet', ask: 'start my routine', go: 'Start' } : item);
      if (brief.urgent) items.unshift({ text: brief.urgent.text, tone: 'warn', open: brief.urgent.open });
      if (!items.length) return { mood: 'win', lead: 'Nothing needs you today. You’re all clear.' };
      const words = ['', 'One thing', 'Two things', 'Three things', 'Four things', 'Five things'];
      return { mood: brief.urgent ? 'alert' : 'idle', lead: `${words[items.length] || `${items.length} things`} today:`, today: true, items };
    },
  },
];

// The opening note when AAI is opened: the most useful things first, worked out from the same data.
export function aaiBriefing(ctx) {
  const items = [];
  let urgent = null;
  const g = ctx.guardrails;
  if (g?.tradeEntryLocked) urgent = { text: 'Your loss limit is hit. Trading is locked until it resets.', open: 'challenge' };
  else if (g?.dailyLossLimitPct && g.dailyLossCap > 0) {
    const left = Math.max(0, g.dailyLossCap + Math.min(0, Number(g.dailyPnl) || 0));
    if (left < g.dailyLossCap * 0.3) urgent = { text: `You can only lose ${ctx.fmtMoney(left)} more today before trading locks.`, open: 'challenge' };
  }
  try {
    const waiting = tradesToReview({ trades: ctx.trades || [], reviews: ctx.reviews || [], isRunning: ctx.isRunning || (() => false) });
    if (waiting.length) items.push({ text: `${plural(waiting.length, 'trade')} waiting for a review`, tone: 'accent', open: 'reviews' });
  } catch { /* skip */ }
  const today = ymd(ctx.now || new Date());
  const markedToday = (ctx.markups || []).some(markup => String(markup.date || '').slice(0, 10) === today);
  const day = (ctx.now || new Date()).getDay();
  if (!markedToday && day !== 0 && day !== 6) items.push({ text: 'No markup yet today', tone: 'info', open: 'markups' });
  if (ctx.routine?.enabled !== false && ctx.routine?.completions && !ctx.routine.completions[routineDayKey(ctx.now || new Date())]?.completedAt && day !== 0 && day !== 6) items.push({ text: 'Start Day routine not done yet', tone: 'warn' });
  const stale = (ctx.caseStudies || []).filter(study => study && !study.archived && study.status !== 'Validated' && Date.now() - Date.parse(study.updatedAt || 0) > 14 * 86400000);
  if (stale.length) items.push({ text: `${plural(stale.length, 'study', 'studies')} untouched for 2+ weeks`, tone: 'muted', open: 'case-studies' });
  return { urgent, items, count: items.length + (urgent ? 1 : 0) };
}
