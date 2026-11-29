// Light tap feedback for the phone app. Uses the native Haptics plugin when the
// Android shell provides it, and the browser vibration API otherwise. Every
// path is feature-detected, so it quietly does nothing on desktop and iPhone.
const OFF_KEY = 'tj-haptics-off';

export function hapticsEnabled() {
  try { return window.localStorage.getItem(OFF_KEY) !== '1'; } catch { return true; }
}

export function setHapticsEnabled(on) {
  try { if (on) window.localStorage.removeItem(OFF_KEY); else window.localStorage.setItem(OFF_KEY, '1'); } catch { /* storage unavailable */ }
}

const IMPACT = { light: 'LIGHT', medium: 'MEDIUM', heavy: 'HEAVY' };
const MS = { light: 8, medium: 14, heavy: 22 };

export function tap(strength = 'light') {
  if (typeof window === 'undefined' || !hapticsEnabled()) return false;
  try {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
    const native = window.Capacitor?.Plugins?.Haptics;
    if (native?.impact) { native.impact({ style: IMPACT[strength] || 'LIGHT' }); return true; }
    if (typeof navigator.vibrate === 'function' && window.matchMedia?.('(pointer: coarse)').matches) return navigator.vibrate(MS[strength] || MS.light);
  } catch { /* feedback must never break a tap */ }
  return false;
}

const LIGHT = '.tj-mobile-bottom button,.tj-bell,.tj-header-account-switcher,.tj-apill,.tj-wm-row,.tj-wm-add,[role="switch"],.tj-nb-x,.tj-mobile-sheet-handle,.tj-sheet-handle';
const MEDIUM = '.tj-mobile-add-ring';

// One listener for the whole app, so individual components need no changes.
export function installHaptics(target = document) {
  const onDown = event => {
    const el = event.target?.closest?.(`${LIGHT},${MEDIUM}`);
    if (!el || el.disabled || el.getAttribute('aria-disabled') === 'true') return;
    tap(el.matches(MEDIUM) ? 'medium' : 'light');
  };
  target.addEventListener('pointerdown', onDown, { passive: true });
  return () => target.removeEventListener('pointerdown', onDown);
}
