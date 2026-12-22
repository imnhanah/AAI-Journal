import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { createSeenStore, loadActiveAnnouncements } from './aaiTeachStore.js';
import { playPopSound } from './aaiSounds.js';
import { MOMENT_EVENT, canTradeMoment, challengeMoment, challengeSig, eveningMoment, greetingMoment, reviewMoment, weeklyPattern, weekKey } from './aaiMoments.js';

// AAI coach moments: decides when a moment plays (once per trigger) and shows it in the small
// talking bubble beside the AAI button. Never opens the chat; each moment links to the right page.
const reduced = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

// Moment text carries only <strong> and <span class="p|l"> marks; turn it into safe pieces, word by word.
export function momentWords(text) {
  const out = []; const re = /<strong>(.*?)<\/strong>|<span class="(p|l)">(.*?)<\/span>/g;
  let last = 0, match;
  const add = (chunk, mark) => String(chunk).split(/(\s+)/).filter(Boolean).forEach(word => out.push({ word, mark }));
  while ((match = re.exec(text))) { add(text.slice(last, match.index), null); if (match[1] != null) add(match[1], 'b'); else add(match[3], match[2]); last = re.lastIndex; }
  add(text.slice(last), null);
  return out;
}

export function useCoachMoments({ userId, enabled, seenFromAccount, getContext, paused }) {
  const [queue, setQueue] = useState([]);
  const seen = useRef(null);
  if (!seen.current) seen.current = createSeenStore(userId, seenFromAccount);
  const enqueue = useCallback(moment => {
    if (!moment || !moment.steps?.length || seen.current.has(moment.key)) return;
    setQueue(list => list.some(item => item.key === moment.key) ? list : [...list, moment]);
  }, []);
  const checkChallenges = useCallback(() => {
    let list = []; try { list = getContext().challenges || []; } catch { list = []; }
    list.forEach(item => {
      if (!item?.state || !item.name) return;
      const before = seen.current.sig(item.name);
      const moment = challengeMoment(getContext(), item, before);
      if (before !== challengeSig(item)) seen.current.setSig(item.name, challengeSig(item));
      enqueue(moment);
    });
  }, [enqueue, getContext]);

  useEffect(() => {
    if (!enabled) { setQueue(list => list.filter(item => item.announcement)); return undefined; }
    let alive = true;
    const start = setTimeout(async () => {
      if (!alive) return;
      const ctx = getContext(); const now = ctx.now || new Date();
      const evening = now.getHours() >= 17;
      try { enqueue(await greetingMoment(ctx, { evening })); } catch { /* skip */ }
      if (evening) enqueue(eveningMoment(ctx));
      if (!seen.current.has(`week:${weekKey(now)}`)) enqueue(weeklyPattern(ctx));
      checkChallenges();
    }, 2500);
    const timer = setInterval(() => { enqueue(eveningMoment(getContext())); checkChallenges(); }, 60000);
    const onMoment = event => {
      const ctx = getContext(); const { kind } = event.detail || {};
      if (kind === 'log-open') { const moment = canTradeMoment(ctx); if (moment && !seen.current.has(moment.key)) setQueue(list => [moment, ...list.filter(item => item.key !== moment.key)]); }
      if (kind === 'review') setTimeout(() => enqueue(reviewMoment(getContext(), event.detail.review)), 600);
    };
    window.addEventListener(MOMENT_EVENT, onMoment);
    return () => { alive = false; clearTimeout(start); clearInterval(timer); window.removeEventListener(MOMENT_EVENT, onMoment); };
  }, [enabled, enqueue, checkChallenges, getContext]);

  // Announcements from an Owner: shown once per member, first, even when coach moments are switched off.
  useEffect(() => {
    let alive = true;
    const timer = setTimeout(() => {
      loadActiveAnnouncements().then(result => {
        if (!alive || !result.rows?.length) return;
        const fresh = [...result.rows].reverse().filter(row => !seen.current.has(`ann:${row.id}`))
          .map(row => ({ key: `ann:${row.id}`, announcement: true, hold: 9000, label: `From ${row.author_name || 'Admin'}`, steps: [{ text: String(row.body || '').replace(/</g, '‹') }] }));
        if (fresh.length) setQueue(list => [...fresh.filter(item => !list.some(other => other.key === item.key)), ...list]);
      });
    }, 2000);
    return () => { alive = false; clearTimeout(timer); };
  }, [userId]);
  const current = !paused ? queue[0] || null : null;
  // Shown once: remembered as soon as it starts, so a reload never repeats it.
  const shownKey = useRef(null);
  // A soft pop-up sound as each new moment appears (AAI pops up by itself; never in the chat).
  useEffect(() => { if (current) { if (shownKey.current !== current.key) playPopSound(); seen.current.add(current.key); shownKey.current = current.key; } }, [current]);
  // Opening the chat ends a moment that was already showing; it doesn't come back afterwards.
  useEffect(() => { if (paused && shownKey.current) { const key = shownKey.current; shownKey.current = null; setQueue(list => list.filter(item => item.key !== key)); } }, [paused]);
  const done = useCallback(key => { seen.current.add(key); setQueue(list => list.filter(item => item.key !== key)); }, []);
  return { current, done };
}

export function AAIMomentBubble({ moment, launcherRef, phone, rootEl, onOpen, onDone }) {
  const [step, setStep] = useState(0);
  const [phase, setPhase] = useState('hidden'); // typing → words → hold → fade
  const [shown, setShown] = useState(0);
  const [at, setAt] = useState(null);
  const hover = useRef(false);
  const run = useRef(0);

  useLayoutEffect(() => {
    if (!moment) return undefined;
    const place = () => {
      const rect = launcherRef.current?.getBoundingClientRect(); if (!rect) return;
      if (phone) { setAt({ left: 16, right: 16, bottom: Math.round(window.innerHeight - rect.top + 12), side: rect.left + rect.width / 2 < window.innerWidth / 2 ? 'left' : 'right' }); return; }
      const right = rect.left + rect.width / 2 > window.innerWidth * 0.6;
      // Docked in the sidebar: open just outside it, never over the menu.
      const side = document.querySelector('.tj-sidebar')?.getBoundingClientRect();
      const inSide = side && rect.left >= side.left && rect.right <= side.right + 2;
      const bottom = Math.max(12, Math.round(window.innerHeight - rect.bottom));
      setAt(right ? { right: Math.round(window.innerWidth - rect.left + 14), bottom, side: 'right' } : { left: Math.round((inSide ? side.right : rect.right) + 14), bottom, side: 'left' });
    };
    place(); window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [moment, phone, launcherRef]);

  useEffect(() => {
    if (!moment) return undefined;
    const id = ++run.current; const live = () => id === run.current;
    const calm = reduced();
    const hold = async ms => { await wait(ms); while (hover.current && live()) await wait(150); };
    (async () => {
      for (let i = 0; i < moment.steps.length; i++) {
        if (!live()) return;
        setStep(i); setShown(0);
        if (!calm) { setPhase('typing'); await wait(850); if (!live()) return; }
        const words = momentWords(moment.steps[i].text).length;
        setPhase('words');
        if (calm) setShown(words); else for (let w = 1; w <= words; w++) { if (!live()) return; setShown(w); await wait(48); }
        setPhase('hold');
        await hold(moment.hold || (moment.tone === 'stop' || moment.steps[i].tone === 'stop' ? 7000 : 4600)); if (!live()) return;
        setPhase('fade'); await hold(480); if (!live()) return;
        setPhase('hidden'); await wait(320);
      }
      if (live()) onDone(moment.key);
    })();
    return () => { run.current++; };
  }, [moment]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!moment || !at || phase === 'hidden') return null;
  const s = moment.steps[step] || {};
  const stop = s.tone === 'stop' || (moment.tone === 'stop' && step === moment.steps.length - 1);
  const words = momentWords(s.text || '');
  const style = { left: at.left, right: at.right, bottom: at.bottom };
  return createPortal(<div role="status" aria-live="polite" className={`aai-moment${phone ? ' is-phone' : ''} is-${at.side}${stop ? ' is-stop' : ''}${moment.announcement ? ' is-announce' : ''}${phase === 'fade' ? ' is-fading' : ''}`} style={style}
    onMouseEnter={() => { hover.current = true; }} onMouseLeave={() => { hover.current = false; }}>
    <span className="aai-moment-label"><i aria-hidden="true"/>{s.label || moment.label}</span>
    <p className="aai-moment-text">{phase === 'typing'
      ? <span className="aai-dots" aria-label="AAI is typing"><i/><i/><i/></span>
      : words.map((item, index) => <span key={index} className={`aai-w${index < shown ? ' is-on' : ''}${item.mark ? ` is-${item.mark}` : ''}`}>{item.word}</span>)}</p>
    {s.link && (phase === 'hold' || phase === 'fade') && <button type="button" className="aai-moment-link" onClick={() => { run.current++; onOpen(s.link.open); onDone(moment.key); }}>{s.link.label} →</button>}
  </div>, rootEl || document.body);
}
