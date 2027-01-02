// Goals a challenge makes for itself from the pace set when it starts (at least N levels a week and a month).
// They are read-only: they live with the challenge, never in the saved goals list, and change when the pace does.
import {buildChallengePlan, normaliseChallengeLevelCount} from './challengeModel.js';
import {isoWeekStart, weeksInYear} from './goalsModel.js';

const DAY = 86400000;
const whole = value => Math.max(0, Math.floor(Number(value) || 0));

export function challengePace(automation) {
  const perWeek = whole(automation?.pace?.perWeek), perMonth = whole(automation?.pace?.perMonth);
  return perWeek > 0 || perMonth > 0 ? {perWeek, perMonth} : null;
}
export const paceFromSetup = setup => ({perWeek: whole(setup?.pacePerWeek), perMonth: whole(setup?.pacePerMonth)});
export const isChallengeGoal = goal => typeof goal?.id === 'string' && goal.id.startsWith('auto:');

// The challenge's record for one trading account, from the progress snapshot ({account:{}, balance:{}}).
export function challengeStateFor(progress, account) {
  if (!progress || !account) return null;
  return (account.balanceId ? progress.balance?.[account.balanceId] : progress.account?.[account.workspaceId || account.id]) || null;
}

export function challengeGoals(account, state, year) {
  const automation = state?.automation, pace = challengePace(automation);
  const started = new Date(Date.parse(automation?.startedAt || ''));
  if (!pace || !Number.isFinite(started.getTime()) || started.getFullYear() > year) return [];
  const count = normaliseChallengeLevelCount(automation.levelCount);
  const startBalance = Number(automation.startingBalance);
  const plan = buildChallengePlan(startBalance > 0 ? startBalance : 0, automation.mode || 'risk', count, automation.rewardRatio, automation);
  if (!plan.length) return [];
  // The level today's run started on: the highest level its starting balance funds.
  const first = startBalance > 0 ? plan.reduce((level, row) => Math.round(startBalance * 100) >= Math.round(row.start * 100) ? row.level : level, 1) : 1;
  const top = count + 1;
  const level = n => Math.min(top, first + n);
  const balanceAt = n => n <= count ? plan[n - 1].start : plan[count - 1].end;
  const perMonth = pace.perMonth || pace.perWeek * 4, perWeek = pace.perWeek;
  const monthIndex = m => (year - started.getFullYear()) * 12 + m - started.getMonth();
  const monthFrom = m => level(Math.max(0, monthIndex(m)) * perMonth), monthTo = m => level((Math.max(0, monthIndex(m)) + 1) * perMonth);
  const out = [];
  const add = (L, p, from, to) => {
    if (from >= top || to <= from) return;
    out.push({
      id: `auto:${account.id}:${year}:${L}:${p}`, auto: 'challenge', y: year, pillar: 'trading', L, p, type: 'Number', tg: 'Amount',
      tgv: String(Math.round((balanceAt(to) - balanceAt(from)) * 100) / 100), accs: [account.id], own: 0,
      title: to >= top ? `Finish Level ${count}` : `Reach Level ${to}`,
      note: `From your challenge pace: at least ${perWeek ? `${perWeek} level${perWeek === 1 ? '' : 's'} a week and ` : ''}${perMonth} a month. Change the pace on the Challenge page.`,
    });
  };
  const months = Array.from({length: 12}, (_, m) => m).filter(m => monthIndex(m) >= 0);
  months.forEach(m => add('M', m, monthFrom(m), monthTo(m)));
  [0, 1, 2, 3].forEach(q => { const ms = months.filter(m => Math.floor(m / 3) === q); if (ms.length) add('Q', q, monthFrom(ms[0]), monthTo(ms[ms.length - 1])); });
  if (months.length) add('Y', 0, monthFrom(months[0]), monthTo(months[months.length - 1]));
  if (perWeek > 0) {
    const day = d => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const startDay = day(started), startMon = startDay - ((started.getDay() + 6) % 7) * DAY;
    for (let w = 1; w <= weeksInYear(year); w++) {
      const j = Math.round((day(isoWeekStart(year, w)) - startMon) / DAY / 7);
      if (j >= 0) add('W', w, level(j * perWeek), level((j + 1) * perWeek));
    }
  }
  return out;
}

// How the run is going against its pace: actual levels a week, where the plan expects it today,
// and when it would finish at the pace it really has.
export function challengePaceStatus(state, now = new Date()) {
  const automation = state?.automation, pace = challengePace(automation);
  const started = Date.parse(automation?.startedAt || '');
  if (!pace || !Number.isFinite(started)) return null;
  const count = normaliseChallengeLevelCount(automation.levelCount);
  const startBalance = Number(automation.startingBalance);
  const plan = buildChallengePlan(startBalance > 0 ? startBalance : 0, automation.mode || 'risk', count, automation.rewardRatio, automation);
  const first = startBalance > 0 && plan.length ? plan.reduce((level, row) => Math.round(startBalance * 100) >= Math.round(row.start * 100) ? row.level : level, 1) : 1;
  const active = Math.max(first, Number(state.activeLevel ?? state.active_level) || first);
  const weeks = Math.max(1 / 7, (now.getTime() - started) / DAY / 7);
  const perWeekActual = Math.max(0, (active - first) / weeks);
  const perWeek = pace.perWeek || (pace.perMonth / 4);
  const expected = Math.min(count + 1, first + Math.floor(weeks) * perWeek);
  const left = Math.max(0, count + 1 - active);
  const finish = perWeekActual > 0 ? new Date(now.getTime() + left / perWeekActual * 7 * DAY) : null;
  return {pace, count, first, active, perWeekActual, expected, diff: active - expected, finish, done: active > count};
}

// The saved goals with each paced challenge's own goals in place of that account's saved ones, for the given years.
export function withChallengeGoals(goals, accounts, progress, years) {
  const paced = (accounts || []).map(a => ({a, state: challengeStateFor(progress, a)})).filter(x => challengePace(x.state?.automation));
  if (!paced.length) return goals || [];
  const made = paced.flatMap(({a, state}) => years.flatMap(y => challengeGoals(a, state, y)));
  const from = new Map(paced.map(({a, state}) => [a.id, new Date(state.automation.startedAt).getFullYear()]));
  const replaced = g => g.type === 'Number' && Array.isArray(g.accs) && g.accs.length === 1 && from.has(g.accs[0]) && g.y >= from.get(g.accs[0]) && ['Y', 'Q', 'M', 'W'].includes(g.L);
  return [...made, ...(goals || []).filter(g => !replaced(g))];
}
