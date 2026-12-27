import React, {useEffect, useRef} from 'react';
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
  // Pull the handle down to close; a short pull springs back.
  const sheet = useRef(null), from = useRef(null);
  const down = event => { from.current = event.clientY; event.currentTarget.setPointerCapture?.(event.pointerId); if (sheet.current) { sheet.current.style.animation = 'none'; sheet.current.style.transition = 'none'; } };
  const move = event => { if (from.current != null && sheet.current) sheet.current.style.transform = `translateY(${Math.max(0, event.clientY - from.current)}px)`; };
  const up = event => {
    if (from.current == null) return;
    const moved = event.clientY - from.current; from.current = null;
    if (moved > 80) { onClose?.(); return; }
    if (sheet.current) { sheet.current.style.transition = 'transform .2s ease'; sheet.current.style.transform = ''; }
  };
  if (!open || !host) return null;
  return createPortal(<>
    <div className="tj-apill-dim" onClick={onClose}/>
    <div className="tj-apill-sheet" ref={sheet} role="dialog" aria-modal="true" aria-label={title}>
      <div className="tj-apill-grab" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}><i/></div>
      <div className="tj-apill-head"><div><h3>{title}</h3>{subtitle && <small>{subtitle}</small>}</div><button type="button" className="tj-apill-x" aria-label="Close" onClick={onClose}><X size={20}/></button></div>
      {children}
    </div>
  </>, host);
}
