// Create account → Bring your history → Live sync. Desktop: a live checklist. Phone: its own design,
// a progress ring that fills step by step and shows the live MT5 balance once connected.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { createPendingMt5Link, readMt5Link } from './db.js';
import { liveSteps, mt5Snapshot } from './newAccountLiveSync.js';
import './newAccountLiveSync.css';

// Owns the waiting key and polls what the EA reports. Nothing is saved to the journal until Create.
export function useNewAccountLiveSync(active) {
  const [link, setLink] = useState(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [snapshot, setSnapshot] = useState(null);
  const asked = useRef(false);
  useEffect(() => {
    if (!active || asked.current) return;
    asked.current = true;
    createPendingMt5Link().then(result => {
      if (result.error) setError(result.error === 'unavailable' ? 'Live sync isn’t ready on the server yet.' : result.error);
      else setLink(result.data);
    });
  }, [active]);
  useEffect(() => {
    if (!link?.id) return undefined;
    let alive = true;
    const read = () => readMt5Link(link.id).then(result => { if (alive && result.data) setSnapshot(mt5Snapshot(result.data)); });
    read();
    const timer = setInterval(read, snapshot ? 20000 : 4000);
    return () => { alive = false; clearInterval(timer); };
  }, [link?.id, !!snapshot]); // eslint-disable-line react-hooks/exhaustive-deps
  const copy = useCallback(async () => {
    if (!link?.key) return;
    try { await navigator.clipboard.writeText(link.key); } catch { /* the key is still shown to select */ }
    setCopied(true);
  }, [link?.key]);
  return { link, error, copied, copy, snapshot, steps: liveSteps({ key: link?.key, copied, snapshot }) };
}

const keyText = link => link?.key || 'Making your key…';

// ---------- Desktop: the live checklist ----------
export function LiveSyncChecklist({ live, money }) {
  const { link, error, copied, copy, snapshot } = live;
  const [stepKey, stepMt5, stepBal] = live.steps;
  return <div className="nals">
    {error ? <p className="nals-error" role="alert">{error}</p> : <>
      <div className="nals-label">Your sync key</div>
      <div className="nals-key"><span className="nals-mono">{keyText(link)}</span><button type="button" className="tj-as-solid" disabled={!link?.key} onClick={copy}>{copied ? <><Check size={13}/>Copied</> : <><Copy size={13}/>Copy</>}</button></div>
      <ol className="nals-list" aria-live="polite">
        <li className={stepKey.done ? 'is-done' : 'is-now'}><i>{stepKey.done && <Check size={12}/>}</i><div><b>{copied ? 'Key copied' : 'Copy your key'}</b><small>Open MetaTrader 5, add <b>AAI Sync</b> to a chart and paste the key.</small></div></li>
        <li className={stepMt5.done ? 'is-done' : stepKey.done ? 'is-now' : ''}><i>{stepMt5.done && <Check size={12}/>}</i><div><b>{snapshot ? 'MT5 connected' : 'Waiting for MT5…'}</b><small>{snapshot ? `Account ${snapshot.login}${snapshot.server ? ` · ${snapshot.server}` : ''} · ${snapshot.currency}` : 'Keep MT5 open. This updates by itself.'}</small></div></li>
        <li className={stepBal.done ? 'is-done' : ''}><i>{stepBal.done && <Check size={12}/>}</i><div><b>Balance read</b><small>{snapshot ? 'Your past trades come in right after you create the account.' : 'Starting and current balance come from here.'}</small>
          {snapshot && <div className="nals-nums"><div><span>Starting</span><b>{snapshot.starting == null ? '—' : money(snapshot.starting, snapshot.currency)}</b></div><div><span>Current</span><b>{money(snapshot.current, snapshot.currency)}</b></div></div>}</div></li>
      </ol>
    </>}
  </div>;
}

// ---------- Phone: its own design ----------
export function LiveSyncPhone({ live, money, onDone }) {
  const { link, error, copied, copy, snapshot } = live;
  const done = live.steps.filter(step => step.done).length;
  const R = 88, C = 2 * Math.PI * R, part = C / 3;
  return <div className="nalp">
    {error ? <p className="nals-error" role="alert">{error}</p> : <>
      <div className={`nalp-ring${snapshot ? ' is-live' : ''}`}>
        {!snapshot && <span className="nalp-pulse" aria-hidden="true"/>}
        <svg viewBox="0 0 200 200" aria-hidden="true"><circle className="nalp-bg" cx="100" cy="100" r={R}/>
          {[0, 1, 2].map(i => i < done
            ? <circle key={i} className="nalp-done" cx="100" cy="100" r={R} strokeDasharray={`${part - 10} ${C}`} strokeDashoffset={-(i * part) - 5}/>
            : i === done ? <circle key={i} className="nalp-now" cx="100" cy="100" r={R} strokeDasharray={`${part - 10} ${C}`} strokeDashoffset={-(i * part) - 5}/> : null)}
        </svg>
        <div className="nalp-mid" aria-live="polite">{snapshot
          ? <><small>Current balance</small><b>{money(snapshot.current, snapshot.currency)}</b><span className="nalp-live"><i/>LIVE · MT5</span></>
          : <><small>Step {Math.min(done + 1, 3)} of 3</small><strong>{copied ? 'Waiting for MT5…' : 'Copy your key'}</strong><span>{copied ? 'Keep MT5 open' : 'Then paste it in AAI Sync'}</span></>}</div>
      </div>
      {snapshot && <p className="nalp-acct">Account {snapshot.login}{snapshot.server ? ` · ${snapshot.server}` : ''} · {snapshot.currency}</p>}
      {snapshot
        ? <div className="nalp-tiles"><div><span>Starting</span><b>{snapshot.starting == null ? '—' : money(snapshot.starting, snapshot.currency)}</b></div><div><span>Trades</span><b>After create</b></div></div>
        : <button type="button" className="nalp-copy" disabled={!link?.key} onClick={copy}><i><Copy size={18}/></i><span><b>{copied ? 'Copied · paste it in AAI Sync' : 'Tap to copy your key'}</b><small className="nals-mono">{keyText(link)}</small></span></button>}
      <ul className="nalp-rows">
        <li>Key copied<em className={copied ? 'is-done' : 'is-now'}>{copied && <Check size={12}/>}</em></li>
        <li>MT5 connected<em className={snapshot ? 'is-done' : copied ? 'is-now' : ''}>{snapshot && <Check size={12}/>}</em></li>
        <li>Balance read<em className={snapshot?.starting != null ? 'is-done' : ''}>{snapshot?.starting != null && <Check size={12}/>}</em></li>
      </ul>
      {onDone && <button type="button" className="nalp-cta" onClick={onDone}>{snapshot ? 'Use this and continue' : 'Close for now'}</button>}
    </>}
  </div>;
}
