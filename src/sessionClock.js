// Trading sessions in UTC, following the clock changes: London moves with UK summer time
// (last Sunday of March → last Sunday of October) and New York with US summer time
// (second Sunday of March → first Sunday of November). Used for trade labels and by AAI.
// Pure date maths: no network, no database.
export const SESSION_NAMES = ['Sydney', 'Tokyo', 'London', 'NYC AM', 'NYC PM', 'Off Hours'];

const parts = (value) => {
  const matched = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (matched) return { year: Number(matched[1]), month: Number(matched[2]), day: Number(matched[3]) };
  const now = value instanceof Date ? value : new Date();
  return { year: now.getUTCFullYear(), month: now.getUTCMonth() + 1, day: now.getUTCDate() };
};
const firstSunday = (year, monthIndex) => 1 + ((7 - new Date(Date.UTC(year, monthIndex, 1)).getUTCDay()) % 7);
const lastSunday = (year, monthIndex) => { const last = new Date(Date.UTC(year, monthIndex + 1, 0)); return last.getUTCDate() - last.getUTCDay(); };

export function isUsSummer(date) {
  const { year, month, day } = parts(date);
  if (month < 3 || month > 11) return false;
  if (month > 3 && month < 11) return true;
  if (month === 3) return day >= firstSunday(year, 2) + 7;
  return day < firstSunday(year, 10);
}
export function isUkSummer(date) {
  const { year, month, day } = parts(date);
  if (month < 3 || month > 10) return false;
  if (month > 3 && month < 10) return true;
  if (month === 3) return day >= lastSunday(year, 2);
  return day < lastSunday(year, 9);
}

// Minutes after 00:00 UTC where each session starts and ends on that date.
export function sessionWindows(date) {
  const londonOpen = (isUkSummer(date) ? 7 : 8) * 60;
  const us = isUsSummer(date);
  const nyAm = (us ? 12 : 13) * 60, nyPm = (us ? 16 : 17) * 60, nyClose = (us ? 21 : 22) * 60;
  return [
    { name: 'Tokyo', start: 0, end: londonOpen },
    { name: 'London', start: londonOpen, end: nyAm },
    { name: 'NYC AM', start: nyAm, end: nyPm },
    { name: 'NYC PM', start: nyPm, end: nyClose },
    { name: 'Off Hours', start: nyClose, end: 22 * 60 },
    { name: 'Sydney', start: 22 * 60, end: 24 * 60 },
  ];
}

// One label per trade: during an overlap the newer session (London over Tokyo, New York over London) wins.
export function sessionFromTime(time, date) {
  const match = String(time || '').match(/^(\d{1,2}):(\d{2})/);
  if (!match) return '';
  const minutes = Number(match[1]) * 60 + Number(match[2]);
  return (sessionWindows(date).find((window) => minutes >= window.start && minutes < window.end) || {}).name || '';
}
