// Android app behaviour. Everything here is feature-detected, so the website, desktop and
// iPhone never load the native plugins and nothing changes for them.
import { getBackNavigation } from './useBackNavigation.js';

const HOME = '/dashboard';

export const isNativeApp = () => typeof window !== 'undefined' && window.Capacitor?.isNativePlatform?.() === true;

// Hardware back follows the same stack as the on-screen Back button: it closes a sheet or
// sub-page first, then goes back a page, and only leaves the app from the Dashboard.
export function handleBack({ nav, path, exit }) {
  if (nav.canGoBack() || path !== HOME) { nav.back(); return 'back'; }
  exit();
  return 'exit';
}

// Turns whatever colour the browser reports (rgb, color(srgb ...), a colour mix) into #rrggbb.
export const toHex = css => {
  try {
    const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = '#000';
    ctx.fillStyle = String(css);
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
    if (!a) return null;
    return `#${[r, g, b].map(n => n.toString(16).padStart(2, '0')).join('')}`;
  } catch { return null; }
};

export const isLightColor = hex => {
  const n = parseInt(String(hex).slice(1), 16);
  return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255 > 0.5;
};

// The first solid background found from the page's root outwards.
const pageColor = () => {
  const els = [document.querySelector('.tj-root'), document.body, document.documentElement];
  for (const el of els) {
    if (!el) continue;
    const hex = toHex(getComputedStyle(el).backgroundColor);
    if (hex) return hex;
  }
  return null;
};

export async function startNativeShell() {
  if (!isNativeApp()) return;
  const [{ App }, { SplashScreen }, { registerPlugin }] = await Promise.all([
    import('@capacitor/app'),
    import('@capacitor/splash-screen'),
    import('@capacitor/core'),
    // Loading the plugin registers it, which is what haptics.js looks for.
    import('@capacitor/haptics'),
  ]);

  App.addListener('backButton', () => {
    handleBack({ nav: getBackNavigation(HOME), path: window.location.pathname, exit: () => App.exitApp() });
  });

  // The page runs under the status bar and gesture bar, so they take the page's own colour and
  // get light or dark icons to match. Re-run whenever the theme or the window changes.
  const AaiWindow = registerPlugin('AaiWindow');
  let last = '';
  const syncBars = () => {
    const color = pageColor();
    if (!color || color === last) return;
    last = color;
    AaiWindow.setBars({ color, darkIcons: isLightColor(color) }).catch(() => { last = ''; });
  };
  syncBars();
  new MutationObserver(() => window.requestAnimationFrame(syncBars)).observe(document.documentElement, { attributes: true, subtree: true, attributeFilter: ['class', 'data-theme'] });
  const resync = () => { last = ''; window.requestAnimationFrame(syncBars); };
  window.addEventListener('orientationchange', resync);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) resync(); });

  // Hide the splash once the first screen has painted.
  window.requestAnimationFrame(() => window.setTimeout(() => SplashScreen.hide({ fadeOutDuration: 200 }).catch(() => {}), 150));
}
