import React, {useEffect} from 'react';
import {createPortal} from 'react-dom';
import {X} from 'lucide-react';
import './phoneAccountPill.css';

// The one bottom sheet for phone pickers: dimmed page, a handle you can pull down to close,
// a title and a close button. Tap outside, press Escape or drag the handle to dismiss it.
export default function PhoneSheet({open, title, subtitle, onClose, children}) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = event => { if (event.key === 'Escape') onClose?.(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  const host = typeof document === 'undefined' ? null : document.querySelector('.tj-root') || document.body;
  if (!open || !host) return null;
  return createPortal(<>
    <div className="tj-apill-dim" onClick={onClose}/>
    <div className="tj-apill-sheet" role="dialog" aria-modal="true" aria-label={title}>
      <div className="tj-apill-grab"><i/></div>
      <div className="tj-apill-head"><div><h3>{title}</h3>{subtitle && <small>{subtitle}</small>}</div><button type="button" className="tj-apill-x" aria-label="Close" onClick={onClose}><X size={20}/></button></div>
      {children}
    </div>
  </>, host);
}
