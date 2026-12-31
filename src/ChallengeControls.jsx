import { useState } from 'react';
import { AlertTriangle, Pause, Play, RotateCcw, X } from 'lucide-react';
import './challengeControls.css';

const day = (iso) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }); };

// Pause, Reset and Terminate for one challenge. Each action that changes progress asks first.
export default function ChallengeControls({ name, paused = false, live = null, level = 1, money = (value) => `$${Number(value || 0).toFixed(2)}`, busy = false, onPause, onReset, onTerminate }) {
  const [ask, setAsk] = useState(null);
  const [typed, setTyped] = useState('');
  const close = () => { setAsk(null); setTyped(''); };
  const run = async (task) => { if (await task() !== false) close(); };
  if (ask === 'reset') return <div className="chc-cf" role="alertdialog" aria-label={`Reset ${name}`}>
    <b>Reset {name}?</b>
    <p>The challenge starts over like a new one, from today's balance, with the same settings. Past trades stay in your journal but stop counting. This can't be undone.</p>
    <div className="chc-kv"><div><span>New starting balance</span><b>{Number.isFinite(Number(live)) ? money(live) : 'Today’s live balance'}</b></div><div><span>Level now</span><b>{level}</b></div><div><span>Starts again from</span><b>Level 1, or the level today’s balance funds</b></div></div>
    <div className="chc-acts"><button type="button" className="chc-btn" disabled={busy} onClick={close}>Cancel</button><button type="button" className="chc-btn is-pri" disabled={busy} onClick={() => run(onReset)}>{busy ? 'Resetting…' : 'Reset challenge'}</button></div>
  </div>;
  if (ask === 'terminate') return <div className="chc-cf" role="alertdialog" aria-label={`Terminate ${name}`}>
    <b><AlertTriangle size={15} aria-hidden="true"/>Terminate {name}’s challenge?</b>
    <p>The challenge and all its progress are removed. The account becomes a normal account; its trades stay. This can't be undone.</p>
    <label className="chc-type"><span>Type <b>{name}</b> to confirm</span><input value={typed} autoComplete="off" onChange={(event) => setTyped(event.target.value)}/></label>
    <div className="chc-acts"><button type="button" className="chc-btn" disabled={busy} onClick={close}>Cancel</button><button type="button" className="chc-btn is-dng" disabled={busy || typed.trim().toLowerCase() !== String(name || '').trim().toLowerCase()} onClick={() => run(onTerminate)}>{busy ? 'Terminating…' : 'Terminate'}</button></div>
  </div>;
  return <div className="chc">
    <div className="chc-opts">
      <button type="button" className="chc-opt" disabled={busy} onClick={() => onPause?.(paused ? 'resume' : 'pause')}>{paused ? <Play size={16} aria-hidden="true"/> : <Pause size={16} aria-hidden="true"/>}<span><b>{paused ? 'Resume' : 'Pause'}</b><small>{paused ? 'Carry on from the same level' : 'Freeze levels; new trades don’t count'}</small></span></button>
      <button type="button" className="chc-opt" disabled={busy} onClick={() => setAsk('reset')}><RotateCcw size={16} aria-hidden="true"/><span><b>Reset</b><small>Start over from today’s balance</small></span></button>
      <button type="button" className="chc-opt is-dng" disabled={busy} onClick={() => setAsk('terminate')}><X size={16} aria-hidden="true"/><span><b>Terminate</b><small>Remove the challenge; trades stay</small></span></button>
    </div>
  </div>;
}

export function ChallengePausedBanner({ since, onResume, busy = false }) {
  return <div className="chc-banner" role="status"><Pause size={15} aria-hidden="true"/><span><b>Paused{since ? ` since ${day(since)}` : ''}</b> Levels are frozen. Trades you log now stay in your journal but don’t count.</span>{onResume && <button type="button" className="chc-btn is-pri" disabled={busy} onClick={onResume}><Play size={14} aria-hidden="true"/>Resume</button>}</div>;
}
