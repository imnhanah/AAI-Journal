import React, {useCallback, useEffect, useLayoutEffect, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {Plus, Pencil, Trash2, X, ChevronRight, ChevronDown, Check} from 'lucide-react';

export const Icon = {Plus, Pencil, Trash2, X, ChevronRight, ChevronDown, Check};
export const cx = (...parts) => parts.filter(Boolean).join(' ');
export const money = (value, symbol = '$') => {
  const n = Number(value) || 0;
  const body = Math.abs(n) >= 1000 || Number.isInteger(n) ? Math.round(Math.abs(n)).toLocaleString() : (+Math.abs(n).toFixed(2)).toLocaleString();
  return `${n < 0 ? '−' : ''}${symbol}${body}`;
};
export function useMedia(query) {
  const [match, setMatch] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches);
  useEffect(() => {
    const media = window.matchMedia(query), on = () => setMatch(media.matches);
    on(); media.addEventListener('change', on);
    return () => media.removeEventListener('change', on);
  }, [query]);
  return match;
}
export const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// One highlight slides to whichever button is selected. The row is measured again whenever it resizes.
export function SlidePill({activeKey, children, className, role = 'tablist', label}) {
  const rowRef = useRef(null), pillRef = useRef(null);
  const place = useCallback(() => {
    const row = rowRef.current, pill = pillRef.current;
    const button = row?.querySelector('[aria-selected="true"],[aria-pressed="true"]');
    if (!row || !pill || !button) { if (pill) pill.style.opacity = 0; return; }
    pill.style.opacity = 1;
    pill.style.width = `${button.offsetWidth}px`;
    pill.style.transform = `translateX(${button.offsetLeft}px)`;
    const target = button.offsetLeft - (row.clientWidth - button.offsetWidth) / 2;
    if (row.scrollWidth > row.clientWidth + 2) row.scrollTo({left: Math.max(0, target), behavior: reducedMotion() ? 'auto' : 'smooth'});
  }, []);
  useLayoutEffect(place, [activeKey, place]);
  useEffect(() => {
    const row = rowRef.current;
    if (!row || typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(place);
    observer.observe(row);
    return () => observer.disconnect();
  }, [place]);
  return <div ref={rowRef} className={cx('tj-goals-slide', className)} role={role} aria-label={label}><i ref={pillRef} className="tj-goals-pill" aria-hidden="true"/>{children}</div>;
}

export function Ring({value, size = 64, stroke = 7, label, tone = 'var(--tj-accent)', small}) {
  const r = (size - stroke - 1) / 2, length = 2 * Math.PI * r, v = Math.max(0, Math.min(100, value || 0));
  return <div className="tj-goals-ring" style={{'--c': tone, width: size, height: size}}>
    <svg width={size} height={size} aria-hidden="true"><circle className="tr" cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke}/><circle className="vl" cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} strokeDasharray={length} strokeDashoffset={length * (1 - v / 100)} style={{'--L': length}}/></svg>
    <div><b className={small ? 'is-small' : undefined}>{label ?? `${v}%`}</b></div>
  </div>;
}

export function Bar({value, tone}) {
  return <div className="tj-goals-bar" style={tone ? {'--c': tone} : undefined}><i style={{width: `${Math.max(0, Math.min(100, value))}%`}}/></div>;
}

// Bottom sheet for every phone and desktop form: dimmed page, drag the handle down to close.
export function Sheet({open, onClose, title, subtitle, children, layer = 1, footer, wide}) {
  const [mounted, setMounted] = useState(open);
  const [leaving, setLeaving] = useState(false);
  const ref = useRef(null), drag = useRef(null);
  useEffect(() => {
    if (open) { setMounted(true); setLeaving(false); return undefined; }
    if (!mounted) return undefined;
    if (reducedMotion()) { setMounted(false); return undefined; }
    setLeaving(true);
    const timer = setTimeout(() => { setMounted(false); setLeaving(false); }, 340);
    return () => clearTimeout(timer);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!open) return undefined;
    const key = event => { if (event.key === 'Escape') { event.stopPropagation(); onClose?.(); } };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [open, onClose]);
  if (!mounted) return null;
  const host = document.querySelector('.tj-root') || document.body;
  const start = event => {
    const sheet = ref.current; if (!sheet) return;
    drag.current = {y: event.clientY, dy: 0, t: event.timeStamp, v: 0, last: event.timeStamp};
    sheet.classList.add('is-dragging');
    try { event.currentTarget.setPointerCapture(event.pointerId); } catch { /* not capturable */ }
  };
  const move = event => {
    const d = drag.current; if (!d) return;
    const next = Math.max(0, event.clientY - d.y);
    d.v = (next - d.dy) / Math.max(1, event.timeStamp - d.last); d.last = event.timeStamp; d.dy = next;
    ref.current.style.setProperty('--dy', `${next}px`);
    ref.current.parentElement.style.setProperty('--dim', String(Math.max(.15, 1 - next / 420)));
  };
  const end = () => {
    const d = drag.current; if (!d) return;
    drag.current = null;
    const sheet = ref.current; if (!sheet) return;
    sheet.classList.remove('is-dragging');
    sheet.parentElement.style.removeProperty('--dim');
    if (d.dy > 90 || (d.v > .7 && d.dy > 24)) { sheet.style.setProperty('--dy', `${d.dy}px`); onClose?.(); }
    else sheet.style.removeProperty('--dy');
  };
  return createPortal(<div className={cx('tj-goals-layer', leaving && 'is-leaving')} style={{zIndex: 1200 + layer * 20}}>
    <div className="tj-goals-dim" onClick={onClose}/>
    <section ref={ref} className={cx('tj-goals-sheet', wide && 'is-wide', leaving && 'is-leaving')} role="dialog" aria-modal="true" aria-label={title}>
      <div className="tj-goals-sheet-head" onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end}>
        <i className="tj-goals-grab" aria-hidden="true"/>
        <h3>{title}</h3>{subtitle && <small>{subtitle}</small>}
      </div>
      <div className="tj-goals-sheet-body">{children}</div>
      {footer && <div className="tj-goals-sheet-foot">{footer}</div>}
    </section>
  </div>, host);
}

// The in-app picker: a short bottom sheet of options, never the browser's own select.
export function PickerSheet({open, title, options, value, onPick, onClose}) {
  return <Sheet open={open} onClose={onClose} title={title} layer={3}>
    <div className="tj-goals-picks">{options.map(option => <button type="button" key={option.value} className={cx('tj-goals-pick', option.value === value && 'is-on')} onClick={() => onPick(option.value)}>
      <span>{option.label}{option.sub && <small>{option.sub}</small>}</span>{option.value === value && <Check size={18} aria-hidden="true"/>}
    </button>)}</div>
  </Sheet>;
}

export function Toast({toast, onUndo}) {
  const [shown, setShown] = useState(toast);
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    if (toast) { setShown(toast); setLeaving(false); return undefined; }
    if (!shown) return undefined;
    setLeaving(true);
    const timer = setTimeout(() => { setShown(null); setLeaving(false); }, 320);
    return () => clearTimeout(timer);
  }, [toast]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!shown) return null;
  const host = document.querySelector('.tj-root') || document.body;
  return createPortal(<div className={cx('tj-goals-toast', leaving && 'is-leaving')} role="status">{shown.text}{shown.undo && <button type="button" onClick={onUndo}>Undo</button>}</div>, host);
}

/* A horizontal scroller with edge fades and arrow buttons that appear only when there is more to see. */
export function Rail({className, children, step = 320}) {
  const ref = useRef(null);
  const [st, setSt] = useState({l: false, r: false});
  const upd = () => { const e = ref.current; if (!e) return; const l = e.scrollLeft > 4, r = e.scrollLeft + e.clientWidth < e.scrollWidth - 4; setSt(s => (s.l === l && s.r === r ? s : {l, r})); };
  useEffect(() => {
    upd();
    const e = ref.current, ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(upd) : null;
    if (ro && e) ro.observe(e);
    window.addEventListener('resize', upd);
    return () => { if (ro) ro.disconnect(); window.removeEventListener('resize', upd); };
  });
  const go = d => ref.current?.scrollBy({left: d * step, behavior: reducedMotion() ? 'auto' : 'smooth'});
  return <div className={cx('tj-goals-rail', st.l && 'has-l', st.r && 'has-r')}>
    <div ref={ref} className={className} onScroll={upd}>{children}</div>
    {st.l && <button type="button" className="tj-goals-rb is-l" aria-label="Scroll left" onClick={() => go(-1)}><Icon.ChevronRight size={16}/></button>}
    {st.r && <button type="button" className="tj-goals-rb is-r" aria-label="Scroll right" onClick={() => go(1)}><Icon.ChevronRight size={16}/></button>}
  </div>;
}
