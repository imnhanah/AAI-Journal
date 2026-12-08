// Trade alerts for the bell: a trade left running, a trade waiting for its review, and one overdue summary.
// "Next trading day" is the routine's day (it starts at the Tokyo open) and weekends never count.
import { routineDayKey } from './dailyRoutine.js';

export const OVERDUE_TRADING_DAYS = 3;
const DAY_MS = 86400000;
const dayMs = key => Date.parse(`${key}T00:00:00Z`);
const weekday = ms => { const day = new Date(ms).getUTCDay(); return day !== 0 && day !== 6; };

// Trading days after `fromKey` up to and including `toKey`.
export function tradingDaysBetween(fromKey, toKey) {
  const from = dayMs(fromKey), to = dayMs(toKey);
  if (!Number.isFinite(from) || !Number.isFinite(to) || to <= from) return 0;
  const days = Math.round((to - from) / DAY_MS);
  let count = Math.floor(days / 7) * 5;
  for (let step = Math.floor(days / 7) * 7 + 1; step <= days; step += 1) if (weekday(from + step * DAY_MS)) count += 1;
  return count;
}

// The routine day a trade was entered on. Date and time are the member's local clock.
export function tradeDayKey(trade) {
  const date = String(trade?.date || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const time = /^\d{2}:\d{2}/.test(String(trade?.time || '')) ? String(trade.time).slice(0, 5) : '12:00';
  const at = new Date(`${date}T${time}:00`);
  return Number.isNaN(at.getTime()) ? null : routineDayKey(at);
}

const dayLabel = key => new Date(`${key}T12:00:00Z`).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
const nameOf = trade => String(trade?.asset || 'Trade').trim() || 'Trade';

// Returns the notices to post now. The bell keeps each one once, so posting again is harmless.
export function tradeNotices({ workspaceId, trades = [], reviews = [], isRunning, now = new Date() }) {
  if (!workspaceId || typeof isRunning !== 'function') return [];
  const today = routineDayKey(now);
  const reviewed = new Set(reviews.map(review => review?.tradeId || review?.trade_id).filter(Boolean));
  const notices = [];
  let overdue = 0;
  for (const trade of trades) {
    if (!trade?.id) continue;
    const day = tradeDayKey(trade);
    if (!day) continue;
    const age = tradingDaysBetween(day, today);
    if (age < 1) continue;
    if (isRunning(trade)) {
      notices.push({ key: `inc:${workspaceId}:${trade.id}`, kind: 'inc', urgent: true, to: `trade:${trade.id}`, label: 'Update', title: `Incomplete trade: ${nameOf(trade)}`, text: `Still running since ${dayLabel(day)}. Mark TP or SL.` });
      continue;
    }
    if (reviewed.has(trade.id)) continue;
    if (age >= OVERDUE_TRADING_DAYS) { overdue += 1; continue; }
    notices.push({ key: `rev:${workspaceId}:${trade.id}`, kind: 'rev', urgent: true, to: `review:${trade.id}`, label: 'Review', title: `Review this trade: ${nameOf(trade)}`, text: 'Closed and not reviewed yet.' });
  }
  notices.push({ key: `over:${workspaceId}`, kind: 'over', replace: true, count: overdue, urgent: true, to: 'review', label: 'Open',
    title: 'Overdue reviews',
    text: overdue ? `${overdue === 1 ? 'A trade has' : 'These trades have'} gone ${OVERDUE_TRADING_DAYS}+ trading days without a review.` : 'All overdue reviews are done.' });
  return notices;
}

// Closed trades still waiting for a review, oldest first, for the review window.
export function tradesToReview({ trades = [], reviews = [], isRunning }) {
  const reviewed = new Set(reviews.map(review => review?.tradeId || review?.trade_id).filter(Boolean));
  return trades.filter(trade => trade?.id && !isRunning(trade) && !reviewed.has(trade.id))
    .sort((a, b) => `${a.date || ''} ${a.time || ''}`.localeCompare(`${b.date || ''} ${b.time || ''}`));
}
