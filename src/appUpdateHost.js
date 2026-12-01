import { registerPlugin } from '@capacitor/core';
import { APP_UPDATE_URL } from './appUpdate.js';
import { createUpdateStore } from './appUpdateStore.js';
import { isNativeApp } from './nativeShell.js';

const AaiUpdate = registerPlugin('AaiUpdate');

// The phone's side of the update: version, download, and Android's installer.
export const updateHost = {
  native: () => isNativeApp(),
  // An APK built before this feature has no installer, so it cannot update itself.
  supported: () => window.Capacitor?.isPluginAvailable?.('AaiUpdate') !== false,
  async installed() {
    const { App } = await import('@capacitor/app');
    const info = await App.getInfo();
    return { name: String(info.version || ''), build: Number(info.build) || 0 };
  },
  async fetchLatest() {
    const response = await fetch(`${APP_UPDATE_URL}?t=${Date.now()}`, { cache: 'no-store', credentials: 'include' });
    if (!response.ok) throw new Error(`Could not reach the update server (${response.status}).`);
    return response.json();
  },
  async download(release, onProgress) {
    const handle = await AaiUpdate.addListener('progress', onProgress);
    try { await AaiUpdate.download({ url: release.apkUrl, sha256: release.sha256 }); }
    finally { handle.remove(); }
  },
  install: () => AaiUpdate.install(),
  openInstallSettings: () => AaiUpdate.openInstallSettings(),
};

let storage = null;
try { storage = window.localStorage; } catch { storage = { getItem: () => null, setItem: () => {} }; }
export const appUpdate = createUpdateStore({ host: updateHost, storage: storage || { getItem: () => null, setItem: () => {} } });
