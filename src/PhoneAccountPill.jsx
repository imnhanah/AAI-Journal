import React, {useEffect, useState} from 'react';
import {createPortal} from 'react-dom';
import {Check, ChevronsUpDown, Wallet, X} from 'lucide-react';
import './phoneAccountPill.css';

// One account picker for every phone page that filters by account. The pill sits in
// the page (not the header); tapping it opens a bottom sheet listing the accounts.
export default function PhoneAccountPill({label = 'Account', value = '', options = [], onChange, title = 'Choose account'}) {
  const [open, setOpen] = useState(false);
  const current = options.find(item => String(item.value) === String(value)) || options[0];
  useEffect(() => {
    if (!open) return undefined;
    const onKey = event => { if (event.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);
  if (!current) return null;
  const host = typeof document === 'undefined' ? null : document.querySelector('.tj-root') || document.body;
  const pick = next => { setOpen(false); if (String(next) !== String(value)) onChange?.(next); };
  return <>
    <button type="button" className="tj-apill" aria-haspopup="dialog" aria-expanded={open} aria-label={`${label}: ${current.label}. Change`} onClick={() => setOpen(true)}>
      <span className="tj-apill-tile" aria-hidden="true"><Wallet size={19}/></span>
      <span className="tj-apill-text"><small>{label}</small><b>{current.label}</b></span>
      <ChevronsUpDown size={16} className="tj-apill-chev" aria-hidden="true"/>
    </button>
    {open && host && createPortal(<>
      <div className="tj-apill-dim" onClick={() => setOpen(false)}/>
      <div className="tj-apill-sheet" role="dialog" aria-modal="true" aria-label={title}>
        <div className="tj-apill-grab"><i/></div>
        <div className="tj-apill-head"><div><h3>{title}</h3><small>Only this page changes.</small></div><button type="button" className="tj-apill-x" aria-label="Close" onClick={() => setOpen(false)}><X size={20}/></button></div>
        <div className="tj-apill-list" role="listbox" aria-label={title}>
          {options.map(item => {
            const on = String(item.value) === String(value);
            return <button key={String(item.value)} type="button" role="option" aria-selected={on} className={`tj-apill-opt${on ? ' is-on' : ''}`} onClick={() => pick(item.value)}>
              <span className="tj-apill-otile" aria-hidden="true">{String(item.label || 'A').trim().charAt(0).toUpperCase()}</span>
              <span className="tj-apill-otext"><b>{item.label}</b>{item.sub && <small>{item.sub}</small>}</span>
              {on && <Check size={20} strokeWidth={3} aria-hidden="true"/>}
            </button>;
          })}
        </div>
      </div>
    </>, host)}
  </>;
}
