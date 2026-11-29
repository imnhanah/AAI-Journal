import React from 'react';
import PhoneSkeleton from './PhoneSkeleton.jsx';

const RELOAD_KEY = 'tj-chunk-reload-at';
const loaders = [];

// A deploy replaces the page files. A tab that is still open then asks for a
// file that no longer exists, so reload once to pick up the new version.
function loadOnce(loader) {
  return loader().catch(error => {
    let recent = false;
    try {
      recent = Date.now() - Number(window.sessionStorage.getItem(RELOAD_KEY) || 0) < 15000;
      if (!recent) window.sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
    } catch { /* storage unavailable: fall through to the error */ }
    if (!recent && typeof window !== 'undefined') { window.location.reload(); return new Promise(() => {}); }
    throw error;
  });
}

// Loads a heavy page only when it is first opened, with a skeleton while it loads.
export function lazyPage(loader, { variant = 'page', label = 'Loading' } = {}) {
  loaders.push(loader);
  const Page = React.lazy(() => loadOnce(loader));
  return function LazyPage(props) {
    return <React.Suspense fallback={<PhoneSkeleton variant={variant} label={label}/>}><Page {...props}/></React.Suspense>;
  };
}

// After the first screen is up, fetch the lazy pages quietly so they are
// usually already there when someone taps them.
export function preloadPages() {
  const run = () => loaders.forEach(loader => { loader().catch(() => {}); });
  if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(run, { timeout: 8000 });
  else window.setTimeout(run, 4000);
}
if (typeof window !== 'undefined') {
  // Warm every page soon after load, and immediately on the first touch, so opening
  // Profile or Settings never waits on a download and never shows a skeleton.
  let warmed = false;
  const warm = () => { if (warmed) return; warmed = true; loaders.forEach(loader => { loader().catch(() => {}); }); };
  window.addEventListener('load', () => window.setTimeout(preloadPages, 1200), { once: true });
  window.addEventListener('pointerdown', warm, { once: true, passive: true });
}
