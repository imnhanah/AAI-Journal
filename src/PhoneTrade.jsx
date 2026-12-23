import React from 'react';
import { ChevronRight, X } from 'lucide-react';
import './phoneTrade.css';

// Phone Log trade (design B): a ticket on top, Trade / Process tabs, and tap-to-fill rows.
// Each row opens a PhoneSheet in the trade form; these parts only draw the phone look.

export function PtRing({ pct = 0 }) {
  const r = 20, c = 2 * Math.PI * r, value = Math.max(0, Math.min(Number(pct) || 0, 100)) / 100 * c;
  return <span className="pt-ring" aria-hidden="true">
    <svg viewBox="0 0 48 48" width="48" height="48"><circle className="pt-ring-a" cx="24" cy="24" r={r}/><circle className="pt-ring-b" cx="24" cy="24" r={r} strokeDasharray={`${value} ${c}`}/></svg>
    <b>{`${(Number(pct) || 0).toFixed(1).replace(/\.0$/, '')}%`}</b>
  </span>;
}

export function PtTicket({ symbol, direction, running, onClose, closeLabel = 'Close log trade', ring, amount, sub, lots, accounts = [], tone = '' }) {
  return <header className="pt-ticket">
    <div className="pt-t1">
      <button type="button" className="pt-x" aria-label={closeLabel} onClick={onClose}><X size={18}/></button>
      <span className="pt-sym">{symbol || 'New trade'}</span>
      <span className={`pt-dir is-${String(direction || '').toLowerCase()}`}>{direction}</span>
      <span className={`pt-run${running ? '' : ' is-closed'}`}><i aria-hidden="true"/>{running ? 'Running' : 'Closed'}</span>
    </div>
    <div className="pt-t2">
      {ring != null && <PtRing pct={ring}/>}
      <div className="pt-amt"><b className={tone ? `is-${tone}` : ''}>{amount}</b>{sub && <small>{sub}</small>}</div>
      {lots != null && <span className="pt-lots">Lots<b>{lots}</b></span>}
    </div>
    {accounts.length > 1 && <div className="pt-accs">{accounts.map((item) => <span key={item.key}><b>{item.name}</b>{item.text}</span>)}</div>}
  </header>;
}

export function PtTabs({ tab, onTab, done, total }) {
  return <div className="pt-tabs" role="tablist">
    {[['trade', 'Trade'], ['process', 'Process']].map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? 'is-on' : ''} onClick={() => onTab(id)}>{label}</button>)}
    <span className="pt-done">{done} of {total} done</span>
  </div>;
}

export function PtSection({ title, aside = null, children }) {
  return <section className="pt-sec"><div className="pt-sec-t"><span>{title}</span>{aside}</div>{children}</section>;
}

export function PtRow({ icon: Icon, label, value, strong = false, tone = '', required = false, onClick, children = null }) {
  const body = <>
    <span className={`pt-ic${tone ? ` is-${tone}` : ''}`} aria-hidden="true">{Icon && <Icon size={15} strokeWidth={2.2}/>}</span>
    <span className="pt-lb">{label}{required && <sup aria-hidden="true">*</sup>}</span>
    {children || <em className={`${strong ? 'is-v' : ''}${tone ? ` is-${tone}` : ''}`}>{value}</em>}
    {onClick && <ChevronRight className="pt-ch" size={16} aria-hidden="true"/>}
  </>;
  return onClick ? <button type="button" className="pt-row" onClick={onClick}>{body}</button> : <div className="pt-row">{body}</div>;
}

export function PtTrio({ items, onClick }) {
  return <button type="button" className="pt-trio" onClick={onClick}>
    {items.map((item) => <span key={item.label}><small>{item.label}{item.required && <sup aria-hidden="true">*</sup>}</small><b className={item.tone ? `is-${item.tone}` : item.empty ? 'is-empty' : ''}>{item.value}</b></span>)}
  </button>;
}

export function PtChips({ options, value, onPick }) {
  return <div className="pt-chips">{options.map((option) => <button key={option} type="button" aria-pressed={value === option} className={value === option ? 'is-on' : ''} onClick={() => onPick(value === option ? '' : option)}>{option}</button>)}</div>;
}
