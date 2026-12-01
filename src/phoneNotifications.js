// Phone (lock-screen) notifications for the Android app. Pure planning: given the member's settings and
// data, return what to schedule on the phone over the coming days. The native part lives in phoneNotificationsHost.js.
import { routineDayKey } from './dailyRoutine.js';
import { tradeDayKey, tradeNotices } from './tradeNotices.js';
import { savingsAllocation, savingsReminderScheduledAt } from './savingsSchedule.js';
import { eventAlertKey } from './newsAlertModel.js';

export const PHONE_NOTIFICATIONS_KEY = 'tj:phone-notifications:v1';
export const PHONE_NOTIFICATIONS_EVENT = 'aai:phone-notifications';
export const PLAN_DAYS = 7;
export const PLAN_LIMIT = 60; // Android keeps a limited number of pending alarms; stay well below it.
const MIN = 60000;
const DAY = 86400000;

export const SESSION_LIST = [
  { id: 'asia', label: 'Asia', open: { zone: 'UTC', hour: 0 } },
  { id: 'london', label: 'London', open: { zone: 'UTC', hour: 8 } },
  { id: 'nyam', label: 'New York AM', open: { zone: 'America/New_York', hour: 8 } },
  { id: 'nypm', label: 'New York PM', open: { zone: 'America/New_York', hour: 12 } },
];

export const PHONE_DEFAULTS = {
  enabled: false,
  news: true,
  sessions: { asia: false, london: false, nyam: false, nypm: false },
  logTrades: { on: true, time: '17:00' },
  journal: { on: true, time: '21:00' },
  finish: { on: true, time: '09:00' },
  week: true,
  savings: true,
};

const validTime = (value, fallback) => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(value || '')) ? value : fallback;

export function normalizePhoneSettings(value) {
  const v = value && typeof value === 'object' ? value : {};
  const timed = (key) => ({ on: v[key]?.on !== false, time: validTime(v[key]?.time, PHONE_DEFAULTS[key].time) });
  return {
    enabled: v.enabled === true,
    news: v.news !== false,
    sessions: Object.fromEntries(SESSION_LIST.map(({ id }) => [id, v.sessions?.[id] === true])),
    logTrades: timed('logTrades'),
    journal: timed('journal'),
    finish: timed('finish'),
    week: v.week !== false,
    savings: v.savings !== false,
  };
}

export function readPhoneSettings(storage = globalThis.localStorage) {
  try { return normalizePhoneSettings(JSON.parse(storage.getItem(PHONE_NOTIFICATIONS_KEY))); }
  catch { return normalizePhoneSettings(null); }
}

export function writePhoneSettings(settings, storage = globalThis.localStorage, target = globalThis.window) {
  const next = normalizePhoneSettings(settings);
  try { storage.setItem(PHONE_NOTIFICATIONS_KEY, JSON.stringify(next)); } catch { /* storage unavailable */ }
  try { target?.dispatchEvent?.(new CustomEvent(PHONE_NOTIFICATIONS_EVENT, { detail: next })); } catch { /* no window */ }
  return next;
}

const parts = (date, timeZone) => Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
  timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
}).formatToParts(date).map((p) => [p.type, p.value]));

// Wall-clock time in a zone to an instant (two passes cover daylight-saving shifts).
export function zonedInstant({ year, month, day, hour = 0, minute = 0 }, timeZone) {
  const target = Date.UTC(year, month - 1, day, hour, minute);
  let at = target;
  for (let pass = 0; pass < 2; pass += 1) {
    const p = parts(new Date(at), timeZone);
    at = target - (Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute) - at);
  }
  return at;
}

// Calendar days (in `timeZone`) starting with today.
function zonedDays(now, timeZone, count) {
  const p = parts(new Date(now), timeZone);
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(Date.UTC(+p.year, +p.month - 1, +p.day + i));
    return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate(), weekday: d.getUTCDay() };
  });
}

// Stable positive integer id for the phone's scheduler.
export function notificationId(key) {
  let hash = 2166136261;
  for (let i = 0; i < key.length; i += 1) { hash ^= key.charCodeAt(i); hash = Math.imul(hash, 16777619); }
  return (hash >>> 0) % 2000000000 + 1;
}

const clock = (time) => { const [hour, minute] = time.split(':').map(Number); return { hour, minute }; };

// Next time a savings plan's reminder opens after `now` (the schedule is a step function of time).
function nextSavingsInstant(saving, now) {
  const current = savingsReminderScheduledAt(saving, new Date(now)).getTime();
  let lo = now, hi = now + 8 * DAY;
  if (savingsReminderScheduledAt(saving, new Date(hi)).getTime() === current) return null;
  while (hi - lo > MIN) {
    const mid = Math.floor((lo + hi) / 2);
    if (savingsReminderScheduledAt(saving, new Date(mid)).getTime() === current) lo = mid; else hi = mid;
  }
  return hi;
}

/**
 * Everything to put on the phone, soonest first.
 * events: news events {isoDate,currency,title,impact}; already filtered by the member's News filters.
 * Returns [{ key, id, at, title, body, route }]
 */
export function planPhoneNotifications({
  settings, now = Date.now(), timeZone = 'UTC', events = [], newsMinutes = [15, 5], trades = [], reviews = [],
  isRunning = () => false, workspaceId = 'ws', account = null,
}) {
  const s = normalizePhoneSettings(settings);
  if (!s.enabled) return [];
  const out = [];
  const add = (key, at, title, body, route) => { if (Number.isFinite(at) && at > now + 5000 && at <= now + PLAN_DAYS * DAY) out.push({ key, id: notificationId(key), at, title, body, route }); };
  const days = zonedDays(now, timeZone, PLAN_DAYS + 1);
  const dayAt = (d, time, zone = timeZone) => zonedInstant({ ...d, ...clock(time) }, zone);
  const weekdayOf = (d) => d.weekday >= 1 && d.weekday <= 5;

  if (s.news) {
    const leads = [...new Set([...(newsMinutes || []), 0])];
    for (const event of events) {
      const release = Date.parse(event.isoDate);
      if (event.impact === 'holiday' || !Number.isFinite(release)) continue;
      const pair = [event.currency, event.title].filter(Boolean).join(' ');
      for (const minute of leads) {
        add(`news:${eventAlertKey(event, minute)}`, release - minute * MIN,
          minute ? `News in ${minute} min` : 'News is out now', pair, 'news');
      }
    }
  }

  for (const session of SESSION_LIST) {
    if (!s.sessions[session.id]) continue;
    for (const d of days) {
      const at = zonedInstant({ ...d, hour: session.open.hour, minute: 0 }, session.open.zone);
      const utcDay = new Date(at).getUTCDay();
      if (utcDay < 1 || utcDay > 5) continue;
      add(`session:${session.id}:${new Date(at).toISOString().slice(0, 10)}`, at, `${session.label} session is open`, 'Check your levels before you enter.', 'analytics');
    }
  }

  const traded = (at) => { const day = routineDayKey(new Date(at)); return trades.some((trade) => tradeDayKey(trade) === day); };
  for (const d of days) {
    const stamp = `${d.year}-${d.month}-${d.day}`;
    if (weekdayOf(d) && s.logTrades.on) {
      const at = dayAt(d, s.logTrades.time);
      if (!traded(at)) add(`log:${stamp}`, at, 'Log your trades', 'No trade logged today yet. Add one, or skip if you did not trade.', 'tradelog');
    }
    if (weekdayOf(d) && s.journal.on) add(`journal:${stamp}`, dayAt(d, s.journal.time), 'Journal review', 'Take two minutes to review your day.', 'review');
    if (d.weekday === 1 && s.week) add(`week:${stamp}`, dayAt(d, '08:00'), 'New week, new levels', 'Mark your weekly levels and plan the week ahead.', 'analytics');
  }

  if (s.finish.on) {
    const pending = tradeNotices({ workspaceId, trades, reviews, isRunning, now: new Date(now) }).filter((n) => (n.kind === 'inc' || n.kind === 'rev' || (n.kind === 'over' && n.count > 0)));
    if (pending.length) {
      const incomplete = pending.filter((n) => n.kind === 'inc').length;
      const waiting = pending.filter((n) => n.kind === 'rev').length;
      const overdue = pending.some((n) => n.kind === 'over');
      const bits = [
        incomplete && `${incomplete} trade${incomplete === 1 ? ' is' : 's are'} still running. Mark TP or SL.`,
        waiting && `${waiting} review${waiting === 1 ? ' is' : 's are'} waiting.`,
        overdue && 'Some trades have gone 3+ trading days without a review.',
      ].filter(Boolean);
      const route = incomplete ? pending.find((n) => n.kind === 'inc').to : (pending.find((n) => n.kind === 'rev')?.to || 'review');
      for (const d of days) if (weekdayOf(d)) add(`finish:${d.year}-${d.month}-${d.day}`, dayAt(d, s.finish.time), 'Trades to finish', bits.join(' '), route);
    }
  }

  if (s.savings && account) {
    for (const saving of account.savingsAccounts || []) {
      let remaining = 0;
      try { remaining = savingsAllocation(account, saving).remaining; } catch { remaining = 0; }
      if (!(remaining > 0)) continue;
      const at = nextSavingsInstant(saving, now);
      if (at) add(`savings:${saving.id || saving.name}:${at}`, at, 'Savings reminder', `Set aside your profit share for ${saving.name}.`, 'finance');
    }
  }

  return out.sort((a, b) => a.at - b.at).slice(0, PLAN_LIMIT);
}
