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
      {/* "All" is one short bar; each account is a compact tile in a two-column grid. */}
      <div className="tj-apill-grid" role="listbox" aria-label={title}>
        {options.map(item => {
          const on = String(item.value) === String(value), all = String(item.value) === '';
          const letter = all ? '∑' : String(item.label || 'A').trim().charAt(0).toUpperCase();
          return <button key={String(item.value)} type="button" role="option" aria-selected={on} className={`tj-apill-opt${all ? ' is-all' : ''}${on ? ' is-on' : ''}`} onClick={() => pick(item.value)}>
            <span className="tj-apill-ohead"><span className="tj-apill-otile" aria-hidden="true">{letter}</span><b>{item.label}</b></span>
            {!all && item.amount != null && <span className="tj-apill-amt tj-blurred-amount">{item.amount}</span>}
            {(item.tag || item.sub) && <small className={item.challenge ? 'is-challenge' : ''}>{item.tag || item.sub}</small>}
            {on && <span className="tj-apill-tick" aria-hidden="true"><Check size={12} strokeWidth={4}/></span>}
          </button>;
        })}
      </div>
    </PhoneSheet>
  </>;
}
