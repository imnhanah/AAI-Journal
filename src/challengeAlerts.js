// Challenge alerts: which ones are switched on (per device), and which alert a fresh look at a
// challenge should show, from the replay trail (see challengeTrail in challengeAutomation.js).
export const CHALLENGE_ALERTS = [
  ['before', 'Before a trade', 'Your level, sizing and pass rule in the Log trade window'],
  ['loss', 'One loss in', 'A warning when the next loss would step you back'],
  ['pass', 'Level passed', 'A short celebration with your next level'],
  ['back', 'Stepped back', 'A calm note with your new level and trade size'],
];
const PREFS_KEY = 'aai-challenge-alerts';
const defaults = () => Object.fromEntries(CHALLENGE_ALERTS.map(([key]) => [key, true]));

export function readAlertPrefs(storage = globalThis.localStorage) {
  try {
    const saved = JSON.parse(storage?.getItem(PREFS_KEY) || 'null');
    const out = defaults();
    if (saved && typeof saved === 'object') CHALLENGE_ALERTS.forEach(([key]) => { if (typeof saved[key] === 'boolean') out[key] = saved[key]; });
    return out;
  } catch { return defaults(); }
}
export function writeAlertPrefs(prefs, storage = globalThis.localStorage) {
  try { storage?.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch { /* per-device convenience only */ }
}

const seenKey = (id, run) => `aai-ch-seen:${id}:${run || 0}`;
export function readSeen(id, run, storage = globalThis.localStorage) {
  try { const v = JSON.parse(storage?.getItem(seenKey(id, run)) || 'null'); return v && Number.isFinite(v.n) ? v : null; } catch { return null; }
}
export function writeSeen(id, run, seen, storage = globalThis.localStorage) {
  try { storage?.setItem(seenKey(id, run), JSON.stringify(seen)); } catch { /* per-device convenience only */ }
}

// What changed since the last look. The first look only records where things stand, so opening the
// page never replays old news. Edited or deleted history (a shorter trail) also stays quiet.
// Pass beats step-back beats a loss warning; a deposit-funded jump never celebrates.
export function challengeAlertFor(seen, trail, {losses = 0, countsLosses = false, prefs = defaults()} = {}) {
  if (!seen || !Array.isArray(trail) || trail.length <= seen.n) return null;
  const fresh = trail.slice(seen.n);
  const last = (test) => [...fresh].reverse().find(test);
  const pass = last((entry) => entry.kind === 'trade' && entry.outcome === 'pass');
  const back = last((entry) => entry.to < entry.level && (entry.kind === 'cash' || entry.outcome === 'back'));
  const final = trail.at(-1);
  if (pass && final.to > pass.level && prefs.pass) return {kind: 'pass', from: pass.level, to: final.to, pnl: pass.pnl, id: pass.id};
  if (back && final.to < back.level && prefs.back) return {kind: 'back', from: back.level, to: final.to, cash: back.kind === 'cash' ? back.type : null, pnl: back.pnl, id: back.id};
  const loss = last((entry) => entry.kind === 'trade' && entry.outcome === 'loss');
  if (loss && countsLosses && losses === 1 && prefs.loss) return {kind: 'loss', level: loss.level, losses, pnl: loss.pnl, id: loss.id};
  return null;
}
