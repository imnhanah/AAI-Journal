// In-app update (Android app only). Pure helpers: reading the release file and deciding what to show.
export const APP_UPDATE_URL = 'https://aaijournal.trade/app-version.json';
export const APP_NAME = 'AAIjournal';
export const DISMISSED_KEY = 'tj:app-update-dismissed:v1';
export const CHECK_EVERY_MS = 6 * 60 * 60 * 1000;
export const LATER_FOR_MS = 24 * 60 * 60 * 1000;

// Returns a clean release, or null when the file says there is nothing to install.
export function parseRelease(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const versionCode = Number(raw.versionCode);
  const apkUrl = String(raw.apkUrl || '');
  const sha256 = String(raw.sha256 || '').toLowerCase();
  if (!Number.isInteger(versionCode) || versionCode < 1) return null;
  if (!/^https:\/\/[^\s]+$/.test(apkUrl) || !/^[0-9a-f]{64}$/.test(sha256)) return null;
  return {
    versionCode,
    versionName: String(raw.versionName || versionCode).slice(0, 24),
    apkUrl, sha256,
    notes: String(raw.notes || '').slice(0, 160),
    sizeBytes: Number.isFinite(Number(raw.sizeBytes)) && Number(raw.sizeBytes) > 0 ? Number(raw.sizeBytes) : 0,
  };
}

export const updateAvailable = (installedBuild, release) => !!release && release.versionCode > Number(installedBuild || 0);

export function readDismissed(storage) {
  try { const value = JSON.parse(storage.getItem(DISMISSED_KEY)); return value && typeof value === 'object' ? value : {}; } catch { return {}; }
}
export function writeDismissed(storage, versionCode, now) {
  try { storage.setItem(DISMISSED_KEY, JSON.stringify({ [versionCode]: now })); } catch { /* storage unavailable */ }
}
// "Later" hides the banner for a day. A download in progress or ready to install always shows.
export function bannerVisible(state, dismissed, now) {
  if (state.phase === 'downloading' || state.phase === 'ready') return true;
  if (state.phase !== 'available' || !state.release) return false;
  const at = Number(dismissed?.[state.release.versionCode]);
  return !(Number.isFinite(at) && now - at < LATER_FOR_MS);
}

export const megabytes = (bytes) => bytes > 0 ? `${(bytes / 1048576).toFixed(bytes < 10485760 ? 1 : 0)} MB` : '';
