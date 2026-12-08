import React, {useEffect} from 'react';
import {Download} from 'lucide-react';
import {APP_NAME, megabytes} from './appUpdate.js';
import {useAppUpdate} from './useAppUpdate.js';
import './appUpdate.css';

// Top-of-Dashboard banner. Shows only inside the Android app, and only when a newer build exists.
export default function AppUpdateBanner() {
  const {state, store} = useAppUpdate();
  useEffect(() => {
    store.check({silent: true});
    const again = () => { if (document.visibilityState === 'visible') store.check({silent: true}); };
    document.addEventListener('visibilitychange', again);
    return () => document.removeEventListener('visibilitychange', again);
  }, [store]);
  if (!store.visible()) return null;
  const {release, phase, progress, error} = state;
  const percent = progress?.total > 0 ? Math.min(100, Math.round(progress.received / progress.total * 100)) : null;
  return <section className="tj-up" role="status" aria-live="polite">
    <span className="tj-up-icon"><Download size={20} aria-hidden="true"/></span>
    <div className="tj-up-copy">
      {phase === 'available' && <><strong>Update available</strong><small>{APP_NAME} {release.versionName}{release.sizeBytes ? ` · ${megabytes(release.sizeBytes)}` : ''}{release.notes ? ` · ${release.notes}` : ''}</small></>}
      {phase === 'downloading' && <><strong>Downloading update…{percent !== null ? ` ${percent}%` : ''}</strong><i className="tj-up-bar" aria-hidden="true"><b style={{width: `${percent ?? 8}%`}}/></i></>}
      {phase === 'ready' && <><strong>Ready to install</strong><small>Android will ask you to confirm</small></>}
      {error && <small className="tj-up-error">{error}</small>}
    </div>
    {phase === 'available' && <div className="tj-up-actions"><button type="button" className="is-ghost" onClick={() => store.dismiss()}>Later</button><button type="button" onClick={() => store.download()}>Update now</button></div>}
    {phase === 'ready' && <div className="tj-up-actions"><button type="button" onClick={() => store.install()}>Install</button></div>}
  </section>;
}
