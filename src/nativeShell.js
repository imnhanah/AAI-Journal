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

const luminance = css => {
  const m = String(css).match(/\d+(\.\d+)?/g);
  if (!m || m.length < 3) return null;
  const [r, g, b] = m.slice(0, 3).map(Number);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};

export async function startNativeShell() {
  if (!isNativeApp()) return;
  const [{ App }, { StatusBar, Style }, { SplashScreen }] = await Promise.all([
    import('@capacitor/app'),
    import('@capacitor/status-bar'),
    import('@capacitor/splash-screen'),
    // Loading the plugin registers it, which is what haptics.js looks for.
    import('@capacitor/haptics'),
  ]);

  App.addListener('backButton', () => {
    handleBack({ nav: getBackNavigation(HOME), path: window.location.pathname, exit: () => App.exitApp() });
  });

  // Keep the status bar readable against whichever theme is showing.
  let last = '';
  const syncBars = () => {
    const root = document.querySelector('.tj-root') || document.body;
    const bg = getComputedStyle(root).backgroundColor;
    if (!bg || bg === last) return;
    last = bg;
    const lum = luminance(bg);
    StatusBar.setOverlaysWebView({ overlay: false }).catch(() => {});
    StatusBar.setBackgroundColor({ color: bg.startsWith('rgb(') ? `#${bg.match(/\d+/g).slice(0, 3).map(n => Number(n).toString(16).padStart(2, '0')).join('')}` : '#0b1016' }).catch(() => {});
    StatusBar.setStyle({ style: lum != null && lum > 0.5 ? Style.Light : Style.Dark }).catch(() => {});
  };
  syncBars();
  new MutationObserver(() => window.requestAnimationFrame(syncBars)).observe(document.documentElement, { attributes: true, subtree: true, attributeFilter: ['class', 'data-theme'] });

  // Hide the splash once the first screen has painted.
  window.requestAnimationFrame(() => window.setTimeout(() => SplashScreen.hide({ fadeOutDuration: 200 }).catch(() => {}), 150));
}
