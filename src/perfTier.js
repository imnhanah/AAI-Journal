// Picks how much visual effect this phone can comfortably draw.
//   high: full glow, blur and motion      mid: same, minus decorative pulses
//   low:  no background blur, no pulses, solid sheets and nav
// Desktop and any non-touch screen are always "high". A saved choice (auto/full/lite) wins.
export const PERF_KEY = 'tj-perf';

export function pickTier({ memory, cores, saveData = false, coarse = false, override = 'auto' } = {}) {
  if (override === 'full') return 'high';
  if (override === 'lite') return 'low';
  if (!coarse) return 'high';
  if (saveData) return 'low';
  if ((memory != null && memory <= 3) || (cores != null && cores <= 4)) return 'low';
  if ((memory != null && memory <= 4) || (cores != null && cores <= 6)) return 'mid';
  return 'high';
}

export function readPerfMode(win = window) {
  try {
    const value = win.localStorage.getItem(PERF_KEY);
    return value === 'full' || value === 'lite' ? value : 'auto';
  } catch { return 'auto'; }
}

export function setPerfMode(mode, win = window) {
  try { if (mode === 'full' || mode === 'lite') win.localStorage.setItem(PERF_KEY, mode); else win.localStorage.removeItem(PERF_KEY); } catch { /* storage unavailable */ }
  return applyPerfTier(win);
}

export function applyPerfTier(win = typeof window === 'undefined' ? null : window) {
  if (!win?.document) return 'high';
  const nav = win.navigator || {};
  const tier = pickTier({
    memory: nav.deviceMemory,
    cores: nav.hardwareConcurrency,
    saveData: nav.connection?.saveData === true,
    coarse: win.matchMedia?.('(pointer: coarse)')?.matches === true,
    override: readPerfMode(win),
  });
  win.document.documentElement.setAttribute('data-perf', tier);
  return tier;
}
