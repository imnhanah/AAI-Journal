import test from 'node:test';
import assert from 'node:assert/strict';
import { planPhoneNotifications, normalizePhoneSettings, zonedInstant, notificationId } from './phoneNotifications.js';

const on = (extra = {}) => ({ ...normalizePhoneSettings({ enabled: true }), ...extra });
const NOW = Date.parse('2026-12-02T10:00:00Z'); // Wednesday

test('nothing is planned while the master switch is off', () => {
  assert.deepEqual(planPhoneNotifications({ settings: { enabled: false }, now: NOW }), []);
});

test('news plans each lead time plus the release itself and skips holidays and past times', () => {
  const events = [
    { isoDate: '2026-12-02T13:30:00Z', currency: 'USD', title: 'CPI', impact: 'high' },
    { isoDate: '2026-12-02T10:03:00Z', currency: 'EUR', title: 'Soon', impact: 'high' },
    { isoDate: '2026-12-03T09:00:00Z', currency: 'GBP', title: 'Bank Holiday', impact: 'holiday' },
  ];
  const plan = planPhoneNotifications({ settings: on({ logTrades: { on: false, time: '17:00' }, journal: { on: false, time: '21:00' }, week: false }), now: NOW, events, newsMinutes: [15, 5] })
    .filter((n) => n.route === 'news');
  assert.deepEqual([...new Set(plan.map((n) => n.title))].sort(), ['News in 15 min', 'News in 5 min', 'News is out now']);
  assert.equal(plan.some((n) => /Holiday/.test(n.body)), false);
  assert.equal(plan.filter((n) => /CPI/.test(n.body)).length, 3);
  assert.equal(plan.filter((n) => /Soon/.test(n.body)).length, 1); // only the release is still ahead (3 min away)
});

test('sessions follow their switches and skip weekends', () => {
  const settings = on({ sessions: { asia: false, london: true, nyam: true, nypm: false }, logTrades: { on: false, time: '17:00' }, journal: { on: false, time: '21:00' }, week: false });
  const plan = planPhoneNotifications({ settings, now: NOW }).filter((n) => n.key.startsWith('session:'));
  assert.ok(plan.every((n) => /London|New York AM/.test(n.title)));
  assert.ok(plan.every((n) => { const day = new Date(n.at).getUTCDay(); return day >= 1 && day <= 5; }));
  const ny = plan.find((n) => n.title.startsWith('New York AM'));
  assert.equal(new Date(ny.at).getUTCHours(), 13); // 08:00 New York in winter
});

test('log-your-trades is skipped on a day that already has a trade', () => {
  const trade = { id: 't1', date: '2026-12-02', time: '09:00', asset: 'XAUUSD' };
  const base = on({ journal: { on: false, time: '21:00' }, week: false, finish: { on: false, time: '09:00' } });
  const without = planPhoneNotifications({ settings: base, now: NOW, timeZone: 'UTC' }).filter((n) => n.key.startsWith('log:'));
  const withTrade = planPhoneNotifications({ settings: base, now: NOW, timeZone: 'UTC', trades: [trade] }).filter((n) => n.key.startsWith('log:'));
  assert.equal(without.length - withTrade.length, 1);
  assert.equal(new Date(without[0].at).toISOString(), '2026-12-02T17:00:00.000Z');
});

test('nudge times use the member time zone', () => {
  const settings = on({ logTrades: { on: false, time: '17:00' }, week: false, finish: { on: false, time: '09:00' }, journal: { on: true, time: '21:00' } });
  const [first] = planPhoneNotifications({ settings, now: NOW, timeZone: 'Africa/Accra' }).filter((n) => n.key.startsWith('journal:'));
  assert.equal(new Date(first.at).toISOString(), '2026-12-02T21:00:00.000Z');
  const [ny] = planPhoneNotifications({ settings, now: NOW, timeZone: 'America/New_York' }).filter((n) => n.key.startsWith('journal:'));
  assert.equal(new Date(ny.at).toISOString(), '2026-12-03T02:00:00.000Z');
});

test('a new week reminder is planned for Mondays at 08:00', () => {
  const settings = on({ logTrades: { on: false, time: '17:00' }, journal: { on: false, time: '21:00' }, finish: { on: false, time: '09:00' } });
  const week = planPhoneNotifications({ settings, now: NOW, timeZone: 'UTC' }).filter((n) => n.title === 'New week, new levels');
  assert.equal(week.length, 1);
  assert.equal(new Date(week[0].at).toISOString(), '2026-12-07T08:00:00.000Z');
});

test('trades to finish appear only when something is waiting', () => {
  const settings = on({ logTrades: { on: false, time: '17:00' }, journal: { on: false, time: '21:00' }, week: false });
  const none = planPhoneNotifications({ settings, now: NOW, timeZone: 'UTC' });
  assert.equal(none.some((n) => n.title === 'Trades to finish'), false);
  const trades = [{ id: 'a', date: '2026-12-01', time: '10:00', asset: 'EURUSD' }];
  const plan = planPhoneNotifications({ settings, now: NOW, timeZone: 'UTC', trades, isRunning: () => true }).filter((n) => n.title === 'Trades to finish');
  assert.ok(plan.length >= 1);
  assert.match(plan[0].body, /1 trade is still running/);
  assert.equal(plan[0].route, 'trade:a');
});

test('zonedInstant handles daylight saving and ids are stable', () => {
  assert.equal(new Date(zonedInstant({ year: 2026, month: 7, day: 1, hour: 8 }, 'America/New_York')).toISOString(), '2026-07-01T12:00:00.000Z');
  assert.equal(notificationId('a'), notificationId('a'));
  assert.notEqual(notificationId('a'), notificationId('b'));
});
