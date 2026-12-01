import { CHECK_EVERY_MS, bannerVisible, parseRelease, readDismissed, updateAvailable, writeDismissed } from './appUpdate.js';

const text = (error, fallback) => String(error?.message || error || fallback);

// One shared update state for the Dashboard banner and the Profile row.
export function createUpdateStore({ host, storage, now = () => Date.now() }) {
  let state = { phase: 'idle', installed: null, release: null, progress: null, error: '', checkedAt: 0 };
  const listeners = new Set();
  const set = (patch) => { state = { ...state, ...patch }; listeners.forEach((listener) => listener()); };
  const api = {
    getState: () => state,
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    visible: () => bannerVisible(state, readDismissed(storage), now()),

    async check({ silent = false } = {}) {
      if (!host.native() || state.phase === 'downloading') return;
      if (!host.supported()) { set({ phase: 'unsupported' }); return; }
      if (silent && state.checkedAt && now() - state.checkedAt < CHECK_EVERY_MS) return;
      if (!silent) set({ phase: 'checking', error: '' });
      try {
        const installed = state.installed || await host.installed();
        const release = parseRelease(await host.fetchLatest());
        if (updateAvailable(installed.build, release)) {
          const same = state.release?.versionCode === release.versionCode;
          set({ installed, release, phase: state.phase === 'ready' && same ? 'ready' : 'available', checkedAt: now(), error: '' });
        } else set({ installed, release: null, phase: 'uptodate', checkedAt: now(), error: '' });
      } catch (error) {
        if (silent) set({ checkedAt: now() }); else set({ phase: 'error', error: text(error, 'Could not check for updates.') });
      }
    },

    async download() {
      if (!state.release || state.phase === 'downloading') return;
      set({ phase: 'downloading', progress: { received: 0, total: state.release.sizeBytes }, error: '' });
      try {
        await host.download(state.release, (progress) => set({ progress }));
        set({ phase: 'ready', progress: null });
      } catch (error) { set({ phase: 'available', progress: null, error: text(error, 'Download failed.') }); }
    },

    async install() {
      try { await host.install(); }
      catch (error) {
        if (error?.code === 'NEEDS_PERMISSION') { await host.openInstallSettings(); set({ error: `Allow installs for this app, come back, then tap Install again.` }); }
        else set({ error: text(error, 'Could not start the install.') });
      }
    },

    dismiss() { if (state.release) { writeDismissed(storage, state.release.versionCode, now()); set({}); } },
  };
  return api;
}
