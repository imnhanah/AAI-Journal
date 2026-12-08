import React, {useEffect} from 'react';
import {BadgeCheck, Download, RefreshCw} from 'lucide-react';
import {APP_NAME, megabytes} from './appUpdate.js';
import {useAppUpdate} from './useAppUpdate.js';
import './appUpdate.css';

// "About" block at the very bottom of Profile, under Log out / Delete profile.
export default function AppUpdateSection() {
  const {state, store} = useAppUpdate();
  const native = typeof window !== 'undefined' && window.Capacitor?.isNativePlatform?.() === true;
  useEffect(() => { if (native) store.check({silent: true}); }, [native, store]);
  if (!native) return null;
  const {phase, installed, release, progress, error} = state;
  const percent = progress?.total > 0 ? Math.min(100, Math.round(progress.received / progress.total * 100)) : null;
  const version = installed?.name ? `Version ${installed.name}` : 'Version';
  const status = {
    uptodate: 'Up to date', checking: 'Checking…', error: 'Could not check',
    available: `Update ${release?.versionName || ''} available`, downloading: `Downloading${percent !== null ? ` ${percent}%` : '…'}`,
    ready: 'Ready to install', unsupported: 'Needs the newest app first',
  }[phase] || '';
  return <section className="tj-ab" aria-label="About">
    <h3>About</h3>
    <div className="tj-ab-card">
      <div className="tj-ab-row">
        <span className="tj-ab-tile">{phase === 'uptodate' ? <BadgeCheck size={19} aria-hidden="true"/> : <Download size={19} aria-hidden="true"/>}</span>
        <span className="tj-ab-copy"><strong>{APP_NAME}</strong><small>{version}{status ? ` · ${status}` : ''}{phase === 'available' && release?.sizeBytes ? ` · ${megabytes(release.sizeBytes)}` : ''}</small></span>
      </div>
      {error && <p className="tj-ab-error">{error}</p>}
      {phase === 'unsupported' && <p className="tj-ab-error">This copy of the app was built before in-app updates. Install the latest APK once; after that, updates happen here.</p>}
      {phase === 'downloading' && <i className="tj-up-bar" aria-hidden="true"><b style={{width: `${percent ?? 8}%`}}/></i>}
      {phase === 'available' && <button type="button" className="tj-ab-btn" onClick={() => store.download()}>Update now</button>}
      {phase === 'ready' && <button type="button" className="tj-ab-btn" onClick={() => store.install()}>Install</button>}
      {phase !== 'available' && phase !== 'ready' && phase !== 'downloading' && <button type="button" className="tj-ab-btn is-ghost" disabled={phase === 'checking'} onClick={() => store.check()}><RefreshCw size={15} aria-hidden="true"/>Check for update</button>}
    </div>
  </section>;
}
