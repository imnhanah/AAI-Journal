import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check } from 'lucide-react';
import { THEME_PAIRS, pairFor } from './themePairs.js';
import './mobileThemePicker.css';

// A tiny phone in one theme: header and tab bar in the theme's sidebar colour, one card in between.
const Phone = ({ theme }) => <span className="mtp-tp" data-theme={theme} aria-hidden="true"><span className="mtp-tp-h"><i/></span><span className="mtp-tp-k"><u/><u/></span><span className="mtp-tp-t"/></span>;

const Card = ({ pair, on, onPick }) => <button type="button" className={`mtp-card${on ? ' is-on' : ''}`} data-pair={pair.id} aria-pressed={on} aria-label={`${pair.name} theme${pair.isNew ? ', new' : ''}`} onClick={() => onPick?.(pair)}>
  {pair.isNew && <em className="mtp-new">New</em>}
  {on && <span className="mtp-tick" aria-hidden="true"><Check size={12} strokeWidth={3.2}/></span>}
  <span className="mtp-duo"><Phone theme={`light-${pair.light}`}/><Phone theme={`dark-${pair.dark}`}/></span>
  <b>{pair.name}</b><small>{pair.sub}</small>
</button>;

// Phone theme picker: live preview card, the mode switch, a swipe row, and a "See all" sheet.
export default function MobileThemePicker({ mode = 'dark', palettes, onPick, modeControl = null }) {
  const key = mode === 'light' ? 'light' : 'dark';
  const selected = pairFor(palettes, key);
  const [all, setAll] = useState(false);
  const rowRef = useRef(null), hostRef = useRef(null);
  useEffect(() => {
    const row = rowRef.current, card = row?.querySelector(`[data-pair="${selected.id}"]`);
    if (row && card) row.scrollTo?.({ left: Math.max(0, card.offsetLeft - (row.clientWidth - card.offsetWidth) / 2), behavior: 'smooth' });
  }, [selected.id]);
  useEffect(() => {
    if (!all) return undefined;
    const onKey = event => { if (event.key === 'Escape') setAll(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [all]);
  const mount = hostRef.current?.closest('.tj-root') || (typeof document !== 'undefined' ? document.body : null);
  return <div className="mtp" ref={hostRef}>
    <section className="mtp-live" data-theme={`${key}-${selected[key]}`} aria-label={`${selected.name} theme preview`}>
      <div className="mtp-live-top"><span><small>Now wearing</small><b>{selected.name}</b></span><em>{key === 'light' ? 'Light' : 'Dark'}</em></div>
      <div className="mtp-screen" aria-hidden="true">
        <div className="mtp-bar"><i/><span>Dashboard</span></div>
        <div className="mtp-kpi"><small>Sample week</small><b>+$1,842</b><span className="mtp-pills"><i className="is-win">6 wins</i><i className="is-loss">2 losses</i><i className="is-acc">58%</i></span></div>
        <div className="mtp-tabs"><i className="on"/><i/><i/><i/></div>
      </div>
    </section>
    {modeControl}
    <div className="mtp-sec"><b>Themes</b><button type="button" onClick={() => setAll(true)}>See all {THEME_PAIRS.length}</button></div>
    <div className="mtp-row" ref={rowRef} role="group" aria-label="Themes">{THEME_PAIRS.map(pair => <Card key={pair.id} pair={pair} on={pair.id === selected.id} onPick={onPick}/>)}</div>
    <p className="mtp-hint">Swipe for more. Each theme comes with its light and dark look.</p>
    {all && mount && createPortal(<div className="mtp-shade" onClick={event => { if (event.target === event.currentTarget) setAll(false); }}>
      <div className="mtp-sheet" role="dialog" aria-label="All themes">
        <span className="mtp-grab" aria-hidden="true"/>
        <div className="mtp-sec"><b>All themes</b><button type="button" onClick={() => setAll(false)}>Done</button></div>
        <div className="mtp-all" role="group" aria-label="All themes">{THEME_PAIRS.map(pair => <Card key={pair.id} pair={pair} on={pair.id === selected.id} onPick={onPick}/>)}</div>
      </div>
    </div>, mount)}
  </div>;
}
