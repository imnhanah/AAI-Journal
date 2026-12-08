import React, {useState} from 'react';
import {Check, ChevronDown} from 'lucide-react';
import PhoneSheet from './PhoneSheet.jsx';
import './phoneAccountPill.css';

// One account picker for every phone page that filters by account. The pill sits in
// the page (not the header); tapping it opens a bottom sheet listing the accounts.
export default function PhoneAccountPill({label = 'Account', value = '', options = [], onChange, title = 'Choose account', block = false}) {
  const [open, setOpen] = useState(false);
  const current = options.find(item => String(item.value) === String(value)) || options[0];
  if (!current) return null;
  const pick = next => { setOpen(false); if (String(next) !== String(value)) onChange?.(next); };
  return <>
    <button type="button" className={`tj-apill${block ? ' is-block' : ''}`} aria-haspopup="dialog" aria-expanded={open} aria-label={`${label}: ${current.label}. Change`} onClick={() => setOpen(true)}>
      <span className="tj-apill-tile" aria-hidden="true">{String(current.label || 'A').trim().charAt(0).toUpperCase()}</span>
      <span className="tj-apill-text">{block && <small>{label}</small>}<b>{current.label}</b></span>
      <ChevronDown size={15} className="tj-apill-chev" aria-hidden="true"/>
    </button>
    <PhoneSheet open={open} title={title} subtitle="Only this page changes." onClose={() => setOpen(false)}>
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
    </PhoneSheet>
  </>;
}
