import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlarmClock, ArrowLeft, Bell, CalendarDays, ChevronRight, ClipboardCheck, Clock, Flag, Hourglass, Megaphone, Newspaper, PiggyBank, ShieldAlert, ShieldCheck, Target, Trophy, X } from 'lucide-react';
import { clearNotification, fetchMyNotifications, markNotificationRead, memberAccessUiEnabled } from './memberAccess.js';
import { claimNoticeKey, NOTICE_EVENT, NOTICE_TOAST_MS, NOTICE_UNDO_MS, addNotice, adminToNotice, mergeCountNotice, groupNotices, markAllRead, markRead, noticeTime, noticesSwitchedOn, normalizeNotice, readNotices, removeIds, restoreItems, saveNoticesSwitch, writeNotices, markCleared, unmarkCleared, localNoticeState, mergeNoticeState, applyNoticeState, noticeStateSig } from './appNotices.js';
import { loadUserNotices, saveUserNotices } from './noticesCloud.js';
import { phoneNotificationsAvailable } from './phoneNotificationsHost.js';
import './memberAccess.css';
import './notificationCenter.css';

const ICONS = { guard: ShieldAlert, claim: Trophy, fail: Flag, savings: PiggyBank, missed: Clock, goal: Target, news: Newspaper, admin: Megaphone, week: CalendarDays, inc: Hourglass, rev: ClipboardCheck, over: AlarmClock };

const TRADE_KINDS = ['inc', 'rev', 'over'];
const FILTERS = [['all', 'All'], ['unread', 'Unread'], ['trades', 'Trades'], ['admin', 'From admin']];
const reviewName = (title) => String(title || '').replace(/^Review this trade:\s*/i, '');
// Two or more "Review this trade" notices become one row; the overdue count folds into it.
export function groupReviewNotices(rows) {
  const reviews = rows.filter(row => row.kind === 'rev');
  if (reviews.length < 2) return rows;
  const over = rows.find(row => row.kind === 'over');
  const members = [...reviews].sort((a, b) => a.at - b.at);
  const overdue = Number(over?.count) || 0;
  const total = Math.max(members.length, overdue);
  // When more trades are overdue than are listed, the action opens the Review page (oldest first) instead.
  const group = { id: 'group:rev', kind: 'rev', group: true, urgent: true, members, total, over, clearAll: over ? [...members, over] : members,
    at: Math.max(...members.map(row => row.at || 0)), read: members.every(row => row.read) && (!over || over.read),
    title: `${total} trades waiting for review`, label: overdue > members.length ? 'Open reviews' : 'Review the oldest',
    text: overdue ? `${overdue === total ? `All ${overdue}` : overdue} overdue (3+ days). Start with the oldest.` : 'Closed and not reviewed yet. Start with the oldest.' };
  return [...rows.filter(row => row.kind !== 'rev' && row.kind !== 'over'), group];
}

const panelPlace = node => { const r = node?.getBoundingClientRect?.(); return r ? { top: Math.round(r.bottom + 10), right: Math.max(12, Math.round(window.innerWidth - r.right)) } : { top: 64, right: 12 }; };

const usePhone = () => {
  const query = '(max-width:767px)';
  const [phone, setPhone] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.(query).matches);
  useEffect(() => {
    const media = window.matchMedia?.(query);
    if (!media) return undefined;
    const sync = () => setPhone(media.matches);
    media.addEventListener?.('change', sync);
    return () => media.removeEventListener?.('change', sync);
  }, []);
  return phone;
};

// One bell for the whole app: Admin messages (always shown) plus the app's own alerts (savings, guard, challenge, goals, news).
// A new notice shows for 6 seconds (a toast on desktop, a banner on phones), then stays here until read or cleared.
export default function MemberBell({ userId, onAction }) {
  const phone = usePhone();
  const [notes, setNotes] = useState(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const [reading, setReading] = useState(null);
  const [items, setItems] = useState(() => readNotices(userId));
  const [on, setOn] = useState(() => noticesSwitchedOn(userId));
  const [hidden, setHidden] = useState(() => new Set());
  const [toast, setToast] = useState(null);
  const [hold, setHold] = useState(false);
  const [undo, setUndo] = useState(null);
  const [ringing, setRinging] = useState(false);
  const [drag, setDrag] = useState(null);
  const [askClear, setAskClear] = useState(false);
  const [filter, setFilter] = useState('all');
  const [openGroup, setOpenGroup] = useState(false);
  const [showAllGroup, setShowAllGroup] = useState(false);
  const sheetDrag = useRef(null);
  const panelRef = useRef(null);
  const epoch = useRef(0);
  const box = useRef(null);
  const itemsRef = useRef(items);
  const onRef = useRef(on);
  const seenAdmin = useRef(null);
  const pending = useRef(new Map());
  const undoTimer = useRef(0);
  const dragStart = useRef(null);
  // Cloud memory for this login (read, cleared, already shown, on/off), so every device agrees.
  const cloud = useRef({ ready: false, off: false, busy: false, again: false, sig: '' });
  const waiting = useRef([]);
  const receiveRef = useRef(null);
  const syncTimer = useRef(0);
  itemsRef.current = items;
  onRef.current = on;

  const announce = useCallback(next => { setToast({ ...next, run: Date.now() }); setHold(false); setRinging(true); }, []);
  useEffect(() => { if (!ringing) return undefined; const timer = setTimeout(() => setRinging(false), 900); return () => clearTimeout(timer); }, [ringing]);

  const load = useCallback(async () => {
    if (!memberAccessUiEnabled || !userId) return;
    const mine = epoch.current;
    const result = await fetchMyNotifications();
    if (mine !== epoch.current) return;
    if (result.error) { setFailed(true); return; }
    setFailed(false); setNotes(result.notes);
    // The first load is the baseline. Later arrivals that are unread get their own toast. Admin messages ignore the member's switch.
    const unreadNow = result.notes.filter(note => !note.read);
    if (seenAdmin.current) {
      const fresh = unreadNow.find(note => !seenAdmin.current.has(note.id));
      if (fresh) announce({ id: `admin:${fresh.id}`, kind: 'admin', title: fresh.title, text: fresh.body, from: 'Admin' });
    }
    seenAdmin.current = new Set(result.notes.map(note => note.id));
  }, [userId, announce]);

  useEffect(() => {
    epoch.current += 1;
    pending.current.forEach(timer => clearTimeout(timer)); pending.current.clear();
    seenAdmin.current = null;
    setNotes(null); setOpen(false); setReading(null); setHidden(new Set()); setUndo(null); setToast(null);
    setItems(readNotices(userId)); setOn(noticesSwitchedOn(userId));
    if (!memberAccessUiEnabled || !userId) return undefined;
    load();
    // One check on open, then only when the tab is visible and the last check is 5+ minutes old.
    let lastLoad = Date.now();
    const loadIfStale = () => { if (document.visibilityState !== 'visible' || Date.now() - lastLoad < 5 * 60 * 1000) return; lastLoad = Date.now(); load(); };
    const onVisible = loadIfStale;
    const timer = setInterval(loadIfStale, 60 * 1000);
    window.addEventListener('focus', onVisible); document.addEventListener('visibilitychange', onVisible);
    return () => { clearInterval(timer); window.removeEventListener('focus', onVisible); document.removeEventListener('visibilitychange', onVisible); };
  }, [userId, load]);

  // Pull the login's notification memory, combine it with this device's, keep the result here and save it back.
  const sync = useCallback(async () => {
    const c = cloud.current;
    if (!userId || c.off) return;
    if (c.busy) { c.again = true; return; }
    c.busy = true;
    const mine = epoch.current;
    try {
      const got = await loadUserNotices(userId);
      if (mine !== epoch.current) return;
      if (got.error) { if (got.unavailable) c.off = true; return; }
      let rev = got.revision, base = got.data;
      for (let tries = 0; tries < 3; tries += 1) {
        // Re-read this device at the last moment so an alert that arrived during the request is kept.
        const merged = mergeNoticeState(localNoticeState(userId, itemsRef.current), base);
        const sig = noticeStateSig(merged);
        if (noticeStateSig(localNoticeState(userId, itemsRef.current)) !== sig) {
          applyNoticeState(userId, merged);
          itemsRef.current = merged.items; setItems(merged.items); setOn(merged.on);
        }
        c.sig = sig;
        if (base && noticeStateSig(mergeNoticeState(base, null)) === sig) return;
        const saved = await saveUserNotices(merged, rev);
        if (mine !== epoch.current) return;
        if (saved.saved) return;
        if (!saved.conflict) { if (saved.unavailable) c.off = true; return; }
        base = saved.data; rev = saved.revision;
      }
    } finally {
      if (mine === epoch.current) {
        c.busy = false;
        if (!c.ready) { c.ready = true; const held = waiting.current.splice(0); held.forEach(detail => receiveRef.current?.({ detail })); }
        if (c.again) { c.again = false; sync(); }
      }
    }
  }, [userId]);

  // First pull on sign-in (alerts that arrive meanwhile wait for it, so nothing already seen elsewhere pops again),
  // then again whenever the tab or app comes back into view.
  useEffect(() => {
    cloud.current = { ready: !userId, off: false, busy: false, again: false, sig: '' };
    waiting.current = [];
    if (!userId) return undefined;
    sync();
    const fallback = setTimeout(() => { const c = cloud.current; if (!c.ready) { c.ready = true; const held = waiting.current.splice(0); held.forEach(detail => receiveRef.current?.({ detail })); } }, 6000);
    let last = Date.now();
    const back = () => { if (document.visibilityState !== 'visible' || Date.now() - last < 10000) return; last = Date.now(); sync(); };
    window.addEventListener('focus', back); document.addEventListener('visibilitychange', back);
    return () => { clearTimeout(fallback); clearTimeout(syncTimer.current); window.removeEventListener('focus', back); document.removeEventListener('visibilitychange', back); };
  }, [userId, sync]);

  useEffect(() => {
    writeNotices(userId, items);
    // Local changes are saved a little after the undo time, so an undone clear never reaches other devices.
    const c = cloud.current;
    if (!userId || !c.ready || c.off || noticeStateSig(localNoticeState(userId, items)) === c.sig) return;
    clearTimeout(syncTimer.current);
    syncTimer.current = setTimeout(sync, NOTICE_UNDO_MS + 1000);
  }, [userId, items, on, sync]);
  useEffect(() => { if (!open) setAskClear(false); }, [open]);

  // Alerts from anywhere in the app arrive as one event. The member's switch only turns the app's own alerts off.
  useEffect(() => {
    if (!userId) return undefined;
    const receive = event => {
      if (!cloud.current.ready) { waiting.current.push(event.detail); return; }
      if (!onRef.current) return;
      const notice = normalizeNotice(event.detail);
      if (!notice) return;
      // A counted notice (overdue reviews) keeps one row; each new, higher count is announced once, even after a clear.
      if (notice.replace) {
        const merged = mergeCountNotice(itemsRef.current, notice);
        if (merged) {
          if (merged.items !== itemsRef.current) { itemsRef.current = merged.items; setItems(merged.items); }
          if (merged.raised && claimNoticeKey(userId, `${notice.id}#${notice.count}`)) announce(notice);
          return;
        }
        if (!notice.count || !claimNoticeKey(userId, `${notice.id}#${notice.count}`)) return;
      } else if (itemsRef.current.some(item => item.id === notice.id) || !claimNoticeKey(userId, notice.id)) return;
      const result = addNotice(itemsRef.current, notice);
      if (!result.added) return;
      itemsRef.current = result.items; setItems(result.items);
      if (notice.quiet) setRinging(true); else announce(notice);
    };
    receiveRef.current = receive;
    window.addEventListener(NOTICE_EVENT, receive);
    return () => window.removeEventListener(NOTICE_EVENT, receive);
  }, [userId, announce]);

  // A clear that is still inside its undo time reaches the server if the page closes first.
  useEffect(() => {
    const flush = () => { pending.current.forEach((timer, id) => { clearTimeout(timer); clearNotification(id); }); pending.current.clear(); };
    window.addEventListener('pagehide', flush);
    return () => window.removeEventListener('pagehide', flush);
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = event => { if (event.key === 'Escape') { setOpen(false); setReading(null); } };
    const onDown = event => { const inside = box.current?.contains(event.target) || panelRef.current?.contains(event.target); if (!inside) { setOpen(false); setReading(null); } };
    document.addEventListener('keydown', onKey); document.addEventListener('mousedown', onDown);
    // While the panel is open nothing else floats above it: the quick-action button is hidden.
    document.documentElement.classList.add('tj-bell-open');
    return () => { document.documentElement.classList.remove('tj-bell-open'); document.removeEventListener('keydown', onKey); document.removeEventListener('mousedown', onDown); };
  }, [open]);

  const rows = useMemo(() => [...items, ...(notes || []).filter(note => !hidden.has(note.id)).map(adminToNotice)], [items, notes, hidden]);
  const shownRows = useMemo(() => groupReviewNotices(rows), [rows]);
  const counts = useMemo(() => ({ all: shownRows.length, unread: shownRows.filter(row => !row.read).length, trades: shownRows.filter(row => TRADE_KINDS.includes(row.kind)).length, admin: shownRows.filter(row => row.source === 'admin').length }), [shownRows]);
  const filtered = useMemo(() => shownRows.filter(row => filter === 'all' || (filter === 'unread' && !row.read) || (filter === 'trades' && TRADE_KINDS.includes(row.kind)) || (filter === 'admin' && row.source === 'admin')), [shownRows, filter]);
  const { now: needNow, earlier } = useMemo(() => groupNotices(filtered), [filtered]);
  const unread = rows.filter(row => !row.read).length;
  if (!userId) return null;

  const read = async note => {
    setReading(note.id);
    if (note.read) return;
    const mine = epoch.current;
    setNotes(current => current.map(item => item.id === note.id ? { ...item, read: true } : item));
    const ok = await markNotificationRead(note.id);
    // A failed mark-read must not leave a false "read" state; a late answer from a previous account is discarded.
    if (mine === epoch.current && !ok) setNotes(current => current && current.map(item => item.id === note.id ? { ...item, read: false } : item));
  };

  // Clearing waits out its undo time before the server hears about it, so Undo is always honest.
  const clear = async list => {
    const mine = epoch.current;
    const apps = list.filter(row => row.source === 'app');
    const admins = list.filter(row => row.source === 'admin');
    if (!list.length) return;
    setReading(null);
    if (apps.length) { markCleared(userId, apps.map(row => row.id), Date.now()); setItems(current => removeIds(current, apps.map(row => row.id))); }
    if (admins.length) {
      setHidden(current => new Set([...current, ...admins.map(row => row.adminId)]));
      admins.forEach(row => {
        pending.current.set(row.adminId, setTimeout(async () => {
          pending.current.delete(row.adminId);
          const ok = await clearNotification(row.adminId);
          if (mine !== epoch.current) return;
          setHidden(current => { const next = new Set(current); next.delete(row.adminId); return next; });
          setNotes(current => current && (ok ? current.filter(item => item.id !== row.adminId) : current));
        }, NOTICE_UNDO_MS));
      });
    }
    clearTimeout(undoTimer.current);
    setUndo({ apps, admins: admins.map(row => row.adminId) });
    undoTimer.current = setTimeout(() => setUndo(null), NOTICE_UNDO_MS);
  };
  const takeBack = () => {
    if (!undo) return;
    clearTimeout(undoTimer.current);
    if (undo.apps.length) { unmarkCleared(userId, undo.apps.map(row => row.id)); setItems(current => restoreItems(current, undo.apps)); }
    undo.admins.forEach(id => { clearTimeout(pending.current.get(id)); pending.current.delete(id); });
    if (undo.admins.length) setHidden(current => { const next = new Set(current); undo.admins.forEach(id => next.delete(id)); return next; });
    setUndo(null);
  };
  const readAll = () => {
    setItems(current => markAllRead(current));
    const mine = epoch.current;
    (notes || []).filter(note => !note.read).forEach(async note => {
      setNotes(list => list && list.map(item => item.id === note.id ? { ...item, read: true } : item));
      const ok = await markNotificationRead(note.id);
      if (mine === epoch.current && !ok) setNotes(list => list && list.map(item => item.id === note.id ? { ...item, read: false } : item));
    });
  };
  const flip = () => { const next = !on; setOn(next); saveNoticesSwitch(userId, next); };
  const choose = row => {
    if (row.group) { if (row.over && row.total > row.members.length) { setItems(current => markRead(current, row.over.id)); if (row.over.to && onAction) { setOpen(false); onAction(row.over.to); } return; } choose(row.members.find(item => !item.read) || row.members[0]); return; }
    if (row.source === 'admin') { read({ id: row.adminId, read: row.read }); return; }
    setItems(current => markRead(current, row.id));
    if (row.to && onAction) { setOpen(false); onAction(row.to); }
  };
  const openFromToast = () => { setToast(null); setOpen(true); };

  const swipe = row => ({
    onPointerDown: event => { if (event.target.closest('button.tj-nb-x')) return; dragStart.current = { id: row.id, x: event.clientX, moved: false }; setDrag({ id: row.id, dx: 0 }); try { event.currentTarget.setPointerCapture(event.pointerId); } catch { /* Not every device captures. */ } },
    onPointerMove: event => { const start = dragStart.current; if (!start || start.id !== row.id) return; const dx = Math.min(0, event.clientX - start.x); if (dx < -6) start.moved = true; setDrag({ id: row.id, dx }); },
    onPointerUp: () => { const start = dragStart.current; dragStart.current = null; const dx = drag?.id === row.id ? drag.dx : 0; setDrag(null); if (start?.moved && dx < -90) clear(row.clearAll || [row]); else if (!start?.moved) choose(row); },
    onPointerCancel: () => { dragStart.current = null; setDrag(null); },
  });

  // The phone sheet closes when its handle is dragged down.
  const resetSheet = () => { if (panelRef.current) panelRef.current.style.transform = ''; };
  const grab = {
    onPointerDown: event => { sheetDrag.current = { y: event.clientY, dy: 0 }; try { event.currentTarget.setPointerCapture(event.pointerId); } catch { /* Not every device captures. */ } },
    onPointerMove: event => { const start = sheetDrag.current; if (!start) return; start.dy = Math.max(0, event.clientY - start.y); if (panelRef.current) panelRef.current.style.transform = `translateY(${start.dy}px)`; },
    onPointerUp: () => { const start = sheetDrag.current; sheetDrag.current = null; if (start && start.dy > 120) { setOpen(false); setReading(null); } else resetSheet(); },
    onPointerCancel: () => { sheetDrag.current = null; resetSheet(); },
  };

  const renderRow = (row, index) => {
    const Icon = ICONS[row.kind] || Bell;
    const dragging = drag?.id === row.id;
    const members = row.group ? (showAllGroup ? row.members : row.members.slice(0, 6)) : [];
    return <li key={row.id} className={`tj-nb-row${row.read ? '' : ' unread'}${row.group ? ' is-group' : ''}`} data-kind={row.kind} data-impact={row.impact} style={{ '--i': index }}>
      <span className="tj-nb-swipe" aria-hidden="true" style={{ opacity: dragging ? Math.min(1, Math.abs(drag.dx) / 90) : 0 }}>Clear</span>
      <div className="tj-nb-item" role="button" tabIndex={0} {...swipe(row)} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); choose(row); } }} style={dragging ? { transform: `translateX(${drag.dx}px)`, transition: 'none' } : undefined}>
        <span className="tj-nb-ico"><Icon size={16}/>{!row.read && <i className="tj-nb-dot" aria-label="Unread"/>}</span>
        <span className="tj-nb-text">
          <span className="tj-nb-top"><b>{row.group && <span className="tj-nb-count">{row.total}</span>}{!row.group && row.count > 0 && <span className="tj-nb-count">{row.count}</span>}{row.group ? row.title.replace(/^\d+\s+/, '') : row.title}</b><time>{row.source === 'admin' ? `Admin · ${noticeTime(row.at)}` : noticeTime(row.at)}</time></span>
          {row.text && <span className="tj-nb-line">{row.text}</span>}
          {(row.label || row.group) && <span className="tj-nb-acts">
            {row.label && <em className="tj-nb-go">{row.label}</em>}
            {row.group && <button type="button" className="tj-nb-more" aria-expanded={openGroup} onPointerDown={event => event.stopPropagation()} onClick={event => { event.stopPropagation(); setOpenGroup(value => !value); }}>{openGroup ? 'Hide list' : row.members.length < row.total ? `See latest ${row.members.length}` : `See all ${row.members.length}`}<ChevronRight size={13} aria-hidden="true"/></button>}
          </span>}
        </span>
      </div>
      <button type="button" className="tj-nb-x" aria-label={`Clear ${row.title}`} onClick={() => clear(row.clearAll || [row])}><X size={14}/></button>
      {row.group && openGroup && <div className="tj-nb-sub">
        {members.map(member => <button type="button" key={member.id} className={member.read ? '' : 'unread'} onClick={() => choose(member)}><b>{reviewName(member.title)}</b><small>{noticeTime(member.at)}</small><em>Review</em></button>)}
        {!showAllGroup && row.members.length > 6 && <button type="button" className="tj-nb-subMore" onClick={() => setShowAllGroup(true)}>Show {row.members.length - 6} more</button>}
      </div>}
    </li>;
  };

  const current = reading && notes?.find(note => note.id === reading);
  const ToastIcon = toast ? (ICONS[toast.kind] || Bell) : Bell;
  const summary = !rows.length ? 'Nothing waiting' : unread ? `${unread} unread` : "You're all caught up";
  const mount = box.current?.closest('.tj-root') || document.body;

  return <div className="tj-bell-wrap" ref={box}>
    <button type="button" className={`tj-bell${ringing ? ' ring' : ''}${unread > 0 ? ' has' : ''}`} aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`} aria-expanded={open} onClick={() => { setOpen(value => !value); setReading(null); setToast(null); if (!open) load(); }}>
      <Bell size={17}/>{unread > 0 && <b aria-hidden="true" key={unread}>{unread > 9 ? '9+' : unread}</b>}
    </button>
    {toast && !open && createPortal(<div key={toast.run} className={`tj-nb-toast${phone ? ' is-phone' : ''}${hold ? ' is-held' : ''}`} data-kind={toast.kind} data-impact={toast.impact} role="status" aria-live="polite"
      onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)}
      onPointerDown={event => { if (phone) { dragStart.current = { y: event.clientY, moved: false }; setHold(true); try { event.currentTarget.setPointerCapture(event.pointerId); } catch { /* ignore */ } } }}
      onPointerMove={event => { const start = dragStart.current; if (phone && start && event.clientY - start.y < -36) { dragStart.current = null; setToast(null); } }}
      onPointerUp={() => { const start = dragStart.current; dragStart.current = null; setHold(false); if (phone && start) openFromToast(); }}>
      <span className="tj-nb-ico"><ToastIcon size={17}/></span>
      <span className="tj-nb-text"><span className="tj-nb-top"><small>AAICOREFX{toast.from ? ` · ${toast.from}` : ''}</small>{phone && <small>now</small>}</span><b>{toast.count > 0 && <span className="tj-nb-count">{toast.count}</span>}{toast.title}</b><span className="tj-nb-line">{toast.text}</span></span>
      {!phone && <button type="button" className="tj-nb-open" onClick={openFromToast}>View</button>}
      {!phone && <button type="button" className="tj-nb-x" aria-label="Dismiss" onClick={() => setToast(null)}><X size={14}/></button>}
      <i className="tj-nb-drain" style={{ animationDuration: `${NOTICE_TOAST_MS}ms` }} onAnimationEnd={() => setToast(null)} aria-hidden="true"/>
    </div>, mount)}
    {open && createPortal(<><div className="tj-nb-dim" aria-hidden="true"/><div className={`tj-nb-panel${phone ? ' is-phone' : ''}`} ref={panelRef} style={phone ? undefined : panelPlace(box.current)} role="dialog" aria-label="Notifications">
      {phone && !current && <div className="tj-nb-grab" aria-hidden="true" {...grab}><i/></div>}
      {current ? <div className="tj-bell-reader">
        <div className="tj-bell-rt"><button type="button" aria-label="Back to notifications" onClick={() => setReading(null)}><ArrowLeft size={16}/></button><span>Message</span></div>
        <div className="tj-bell-letter"><div className="tj-bell-lh"><ShieldCheck size={16}/><div><b>AAICOREFX</b><small>From Admin</small></div></div><h4>{current.title}</h4><p>{current.body}</p>{current.createdAt && <small>{noticeTime(Date.parse(current.createdAt))}</small>}</div>
        <button type="button" className="tj-bell-clear" onClick={() => clear([adminToNotice(current)])}><X size={14}/>Clear this message</button>
      </div> : <>
        <div className="tj-nb-head"><div><b>Notifications</b><small>{summary}</small></div><span>{unread > 0 && <button type="button" onClick={readAll}>Mark all read</button>}{rows.length > 0 && <button type="button" aria-expanded={askClear} onClick={() => setAskClear(value => !value)}>Clear all</button>}</span></div>
        {askClear && <div className="tj-nb-confirm" role="alert"><span>Clear all notifications?</span><span><button type="button" onClick={() => setAskClear(false)}>Cancel</button><button type="button" className="is-danger" onClick={() => { setAskClear(false); clear(rows); }}>Clear</button></span></div>}
        {rows.length > 0 && <div className="tj-nb-chips" role="group" aria-label="Show notifications">{FILTERS.map(([id, label]) => <button type="button" key={id} aria-pressed={filter === id} onClick={() => setFilter(id)}>{label}<span>{counts[id]}</span></button>)}</div>}
        <div className="tj-nb-scroll">
          {failed && !notes && !rows.length && <p className="tj-bell-empty">Admin messages are unavailable right now.</p>}
          {!rows.length && !failed && <div className="tj-nb-empty"><span><ShieldCheck size={20}/></span><b>All clear</b><small>Nothing needs you right now.</small></div>}
          {rows.length > 0 && !filtered.length && <div className="tj-nb-empty"><span><ShieldCheck size={20}/></span><b>Nothing here</b><small>No {filter === 'unread' ? 'unread notifications' : filter === 'trades' ? 'trade notifications' : 'messages from admin'} right now.</small></div>}
          {needNow.length > 0 && <><h5><span>Needs you now</span><span>{needNow.length}</span></h5><ul>{needNow.map(renderRow)}</ul></>}
          {earlier.length > 0 && <><h5><span>Earlier</span><span>{earlier.length}</span></h5><ul>{earlier.map((row, index) => renderRow(row, index + needNow.length))}</ul></>}
        </div>
        {phoneNotificationsAvailable() && onAction && <button type="button" className="tj-nb-phone" onClick={() => { setOpen(false); onAction('phone-settings'); }}><span><b>Phone notifications</b><small>Lock-screen alerts</small></span><ChevronRight size={16} aria-hidden="true"/></button>}
        <div className="tj-nb-foot"><span><b>App notifications</b><small>Admin messages always show.</small></span><button type="button" role="switch" aria-checked={on} aria-label="App notifications" className={`tj-nb-switch${on ? ' is-on' : ''}`} onClick={flip}><i/></button></div>
      </>}
    </div></>, mount)}
    {undo && createPortal(<div className="tj-nb-undo" role="status"><span>Cleared</span><button type="button" onClick={takeBack}>Undo</button></div>, mount)}
  </div>;
}
