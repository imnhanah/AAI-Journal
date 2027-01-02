import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import ChallengeTag from './ChallengeTag.jsx';
import { ArrowLeftRight, BadgeDollarSign, Calculator, FileUp, Lock, Plus, ShieldAlert, Wallet } from 'lucide-react';
import './accountSheet.css';

// Settings page › Accounts: one switcher track and one connected sheet for the picked account.
// Presentational only; AccountSettingsModal (page mode) owns every value and setter.

export const SHEET_ICONS = { basics: Wallet, costs: BadgeDollarSign, sizing: Calculator, import: FileUp, danger: ShieldAlert };
const TONES = 5;
export const accountTone = (index) => `var(--as-c${Math.max(0, index) % TONES})`;
export const accountInitials = (name, index) => {
  const words = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return `A${index + 1}`;
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + (words[1].match(/\d+/)?.[0] || words[1][0])).slice(0, 2).toUpperCase();
};

export function AccountTrack({ items, activeId, onPick, add, count = null }) {
  const track = useRef(null);
  const [pill, setPill] = useState(null);
  useLayoutEffect(() => {
    const place = () => { const node = track.current?.querySelector('.tj-as-acc.is-on'); if (node) setPill({ left: node.offsetLeft, width: node.offsetWidth }); };
    place();
    const watch = typeof ResizeObserver === 'function' ? new ResizeObserver(place) : null;
    if (watch && track.current) watch.observe(track.current);
    return () => watch?.disconnect();
  }, [activeId, items.length]);
  const activeIndex = Math.max(0, items.findIndex((item) => item.id === activeId));
  const bar = <div ref={track} className="tj-as-track" role="tablist" aria-label="Trading accounts" style={{ '--c': accountTone(activeIndex) }}>
    {pill && <span className="tj-as-pill" style={{ left: pill.left, width: pill.width }}/>}
    {items.map((item, index) => <button key={item.id} type="button" role="tab" aria-selected={item.id === activeId} className={`tj-as-acc${item.id === activeId ? ' is-on' : ''}`} style={{ '--c': accountTone(index) }} onClick={() => onPick(item.id)}>
      <span className="tj-as-dot">{accountInitials(item.name, index)}</span>
      <span className="tj-as-acc-copy"><b>{item.name?.trim() || 'New account'}</b><small className={item.negative ? 'is-loss' : 'is-gain'}>{item.balance}</small></span>
    </button>)}
    {add && <button type="button" className="tj-as-add" aria-label="Add account" title="Add account" onClick={add.onAdd}><i><Plus size={16}/></i><span>Add<small>{add.note}</small></span></button>}
  </div>;
  if (!count) return bar;
  // How many accounts this group holds out of what the member may have (dots plus "X of Y accounts").
  const limit = Math.max(count.used, count.limit);
  return <div className="tj-as-trackrow">{bar}<span className="tj-as-cap" aria-label={`${count.used} of ${limit} accounts`}><span aria-hidden="true">{Array.from({ length: limit }, (_, index) => <i key={index} className={index < count.used ? 'is-on' : ''}/>)}</span>{count.used} of {limit} accounts</span></div>;
}

export function AccountSheet({ index, name, tagId = null, line, chips, children, footer }) {
  return <section className="tj-as-sheet" style={{ '--c': accountTone(index) }} aria-label={`${name} settings`}>
    <div key={`${index}:${name ? 'n' : ''}`} className="tj-as-swap">
      <header className="tj-as-head">
        <span className="tj-as-big">{accountInitials(name, index)}</span>
        <div className="tj-as-head-copy"><h3 className="tj-ctag-row">{name?.trim() || 'New account'}<ChallengeTag id={tagId}/></h3><p>{line}</p></div>
        <div className="tj-as-chips">{chips}</div>
      </header>
      <div className="tj-as-body">{children}</div>
      {footer && <footer className="tj-as-foot" id="set-danger">{footer}</footer>}
    </div>
  </section>;
}

// scope: 'account' (only this account) or 'shared' (every account in this group); null hides the tag.
export function SheetSection({ id, icon, title, text, scope, children }) {
  const Icon = SHEET_ICONS[icon] || Wallet;
  return <div className={`tj-as-sec${scope === 'shared' ? ' is-shared' : ''}`} id={id}>
    <span className="tj-as-node"><Icon size={17}/></span>
    <div className="tj-as-lab"><b>{title}</b><span>{text}</span>{scope && <em>{scope === 'shared' ? 'Shared by all accounts' : 'Only this account'}</em>}</div>
    <div className="tj-as-ctl">{children}</div>
  </div>;
}

export function SheetChip({ children, dot }) {
  return <span className={`tj-as-chip${dot === false ? ' is-off' : ''}`}>{dot !== undefined && <i/>}{children}</span>;
}

export function LockedValue({ value, note }) {
  return <div className="tj-as-field"><span className="tj-as-label">Starting balance</span><div className="tj-as-locked"><Lock size={14}/>{value}</div>{note && <small className="tj-as-hint">{note}</small>}</div>;
}

// Account names: quick picks instead of "Account 1, Account 2". A pick fills the box; a name already in use
// asks for a detail ("Funded FTMO 25K") and the caller blocks saving until names differ.
export const NAME_PICKS = ['Main', 'Swing', 'Scalp', 'Funded', 'Challenge', 'Demo'];
export const nameKey = (name) => String(name || '').trim().replace(/\s+/g, ' ').toLowerCase();
export const duplicateNames = (names) => { const seen = new Set(); return names.some((name) => { const key = nameKey(name); if (!key) return false; if (seen.has(key)) return true; seen.add(key); return false; }); };

export function NameField({ label = 'Account name', value, onChange, taken = [], placeholder = 'Name this account', autoFocus = false, picks = true, beside = null }) {
  const input = useRef(null);
  const takenKeys = new Set(taken.map(nameKey).filter(Boolean));
  const clash = !!nameKey(value) && takenKeys.has(nameKey(value));
  const word = String(value || '').trim().split(/\s+/)[0];
  useEffect(() => { if (autoFocus) input.current?.focus(); }, [autoFocus]);
  const pick = (name) => {
    const next = takenKeys.has(nameKey(name)) ? `${name} ` : name;
    onChange(next);
    requestAnimationFrame(() => { const node = input.current; if (node) { node.focus(); node.setSelectionRange(next.length, next.length); } });
  };
  const box = <><span className="tj-as-label">{label}</span>
    <span className={`tj-as-in${clash ? ' is-clash' : ''}`}><input ref={input} aria-label={label} aria-invalid={clash || !String(value || '').trim()} value={value ?? ''} placeholder={placeholder} onChange={(event) => onChange(event.target.value)}/></span></>;
  // beside: a second field shown next to the name (the Settings page puts Currency there).
  return <div className={`tj-as-field tj-as-name${beside ? ' has-beside' : ''}`}>
    {beside ? <div className="tj-as-pair"><div className="tj-as-field">{box}</div>{beside}</div> : box}
    {picks && <div className="tj-as-picks" role="group" aria-label="Name ideas">{NAME_PICKS.map((name) => <button key={name} type="button" className={nameKey(word) === nameKey(name) ? 'is-on' : ''} onClick={() => pick(name)}>{name}</button>)}</div>}
    {clash ? <small className="tj-as-hint is-warn">You already have {String(value).trim()}. Add the firm or size, e.g. {word} FTMO 25K.</small>
      : !String(value || '').trim() ? <small className="tj-as-hint">Pick one above or type your own.</small> : null}
  </div>;
}

// Single account: no switcher to show, so a quiet strip carries the switch to Multiple.
export function SingleStrip({ name, canSwitch, onSwitch }) {
  const [asking, setAsking] = useState(false);
  return <div className="tj-as-single">
    <div className="tj-as-single-row">
      <span className="tj-as-dot" style={{ '--c': accountTone(0) }}>{accountInitials(name, 0)}</span>
      <span className="tj-as-single-copy"><b>{name?.trim() || 'Your account'}</b><small>Single account · its own trades and settings</small></span>
      {canSwitch && !asking && <button type="button" className="tj-as-ghost" onClick={() => setAsking(true)}><ArrowLeftRight size={14}/>Switch to Multiple</button>}
    </div>
    {asking && <div className="tj-as-confirm" role="alertdialog" aria-label="Switch to Multiple">
      <b>Switch to Multiple?</b>
      <p>{name?.trim() || 'This account'} keeps all its trades and becomes the first account. A second account is added for you to name. Nothing is deleted, and it only changes when you press Save changes.</p>
      <div><button type="button" className="tj-as-ghost" onClick={() => setAsking(false)}>Not now</button><button type="button" className="tj-as-solid" onClick={() => { setAsking(false); onSwitch(); }}>Switch to Multiple</button></div>
    </div>}
  </div>;
}
