import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowUp, GraduationCap, Mic, Pause, Play, Sparkles, X } from 'lucide-react';
import AAICharacter from './AAICharacter.jsx';
import AAICard from './AAICards.jsx';
import './aaiCards.css';
import { AAI_GUIDE } from './aaiGuide.js';
import { bestMatch } from './aaiMatcher.js';
import { parseAction, runAction } from './aaiActions.js';
import { AAIMomentBubble, useCoachMoments } from './AAICoach.jsx';
import AAIRoutine from './AAIRoutine.jsx';
import { isMarkupLine, isRoutineReport, isRoutineStart, isTradeLine, parseMarkupLine, parseTradeLine, routineTicksFromText } from './aaiQuick.js';
import { cachedTaughtAnswers, loadTaughtAnswers, loadWaitingQuestions, logUnansweredQuestion } from './aaiTeachStore.js';
import './aai.css';

// AAI, the journal's robot coach. Desktop: lives at the bottom of the sidebar and can be dragged
// anywhere; dropping it back on the sidebar docks it. Phone: a bubble above the tab bar that opens a
// glass sheet. Answers come from the journal guide, taught answers and live journal data; no internet AI.
const SUGGESTIONS = [
  'How did my trades go this week?', 'How much loss do I have left today?', 'Which trades still need a review?',
  'Where am I on my challenge?', 'Did I trade the plans I marked up today?', 'What’s my most common mistake lately?',
  'Is there high-impact news before my session today?', 'Which goals did I miss, and what’s coming up next?',
  'How much should I save this period?', 'Which case studies need work?', 'Have I been following my daily routine?',
  'How is my account doing, and what should I improve?', 'What’s in my notifications?',
];
// Three suggestions at a time, each shown in full; More shows the next three.
const CHIPS_PER_PAGE = 3;
const CHIP_PAGES = Math.ceil(SUGGESTIONS.length / CHIPS_PER_PAGE);
// Talk to AAI: the browser's own free speech-to-text. Hidden where the browser doesn't have it (e.g. Firefox).
const SpeechInput = typeof window !== 'undefined' ? (window.SpeechRecognition || window.webkitSpeechRecognition || null) : null;
const MALE_VOICES = ['Aaron', 'Daniel', 'Arthur', 'Reed', 'Eddy', 'Alex', 'Evan', 'Nathan', 'Tom', 'Oliver', 'Google UK English Male', 'Microsoft Guy', 'Microsoft David', 'Microsoft Mark'];
const posKey = userId => `tj:aai-position:${userId}`;
const readPos = userId => { try { const value = JSON.parse(localStorage.getItem(posKey(userId)) || 'null'); return value && typeof value === 'object' ? value : null; } catch { return null; } };
const writePos = (userId, value) => { try { localStorage.setItem(posKey(userId), JSON.stringify(value)); } catch { /* optional */ } };
let skillsModule = null;
const loadSkills = () => (skillsModule ||= import('./aaiSkills.js'));
let nextId = 1;

function guideAnswer(entry, phone) {
  return {
    mood: 'idle', lead: entry.what,
    items: entry.steps.map((step, index) => ({ text: `${index + 1}. ${step}`, tone: 'step' })),
    note: `Where: ${phone ? entry.where.phone : entry.where.desktop}`,
    source: `From the journal guide · ${entry.title}`,
    actions: entry.page && entry.page !== 'teach-aai' ? [{ label: `Open ${entry.title}`, open: entry.page }] : [],
  };
}

function speakable(block) {
  if (!block) return '';
  const parts = [block.lead, ...(block.stats || []).map(stat => `${stat.label}: ${stat.value}`), ...(block.items || []).map(item => [item.text, item.sub].filter(Boolean).join(', ')), block.note];
  return parts.filter(Boolean).join('. ').replace(/[→↑✦·•]/g, ' ').replace(/%/g, ' percent');
}

function Typed({ text, onDone }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    setShown(0);
    if (!text) { onDone?.(); return undefined; }
    const timer = setInterval(() => setShown(value => { const next = value + 3; if (next >= text.length) { clearInterval(timer); onDone?.(); } return next; }), 14);
    return () => clearInterval(timer);
  }, [text]); // eslint-disable-line react-hooks/exhaustive-deps
  return <>{text.slice(0, shown)}</>;
}

function Block({ block, onOpen, animate, cardStyle, onAsk, routine }) {
  const [ready, setReady] = useState(!animate);
  const act = action => action.ask ? onAsk?.(action.ask) : action.run ? action.run() : onOpen(action.open);
  if (block.card) return <div className="aai-bub">
    <AAICard card={block.card} cardStyle={cardStyle}/>
    {block.actions?.length > 0 && <div className="aai-acts">{block.actions.map(action => <button type="button" key={action.label} className="aai-btn" onClick={() => act(action)}>{action.label}</button>)}</div>}
    {block.source && <span className="aai-src">{block.source}</span>}
  </div>;
  return <div className="aai-bub">
    <div className={`aai-m${block.urgent ? ' is-urgent' : ''}`}>
      {block.urgent && <small className="aai-eyebrow">Do this first</small>}
      <span>{animate ? <Typed text={block.lead} onDone={() => setReady(true)}/> : block.lead}</span>
      {ready && block.stats?.length > 0 && <div className="aai-stats">{block.stats.map(stat => <div key={stat.label}><span>{stat.label}</span><b className={stat.tone ? `is-${stat.tone}` : ''}>{stat.value}</b></div>)}</div>}
      {ready && block.items?.length > 0 && <div className="aai-items">{block.items.map((item, index) => <div className={`aai-li${item.tone === 'step' ? ' is-step' : ''}`} key={index}>
        {item.tone !== 'step' && <i className={`aai-dot is-${item.tone || 'muted'}`}/>}
        <span><b>{item.text}</b>{item.sub && <small>{item.sub}</small>}</span>
        {item.open && <button type="button" className="aai-go" onClick={() => onOpen(item.open)}>Open →</button>}
      </div>)}</div>}
      {ready && block.note && <p className="aai-note">{block.note}</p>}
      {ready && block.routine && routine && <AAIRoutine items={block.routine.items} ticked={block.routine.ticked} onTick={routine.tick} onFinish={routine.finish}/>}
      {ready && block.actions?.length > 0 && <div className="aai-acts">{block.actions.map(action => <button type="button" key={action.label} className="aai-btn" onClick={() => act(action)}>{action.label}</button>)}</div>}
    </div>
    {ready && block.source && <span className="aai-src">{block.source}</span>}
  </div>;
}

export default function AAIAssistant({ userId, phone, dockTarget, rootEl, isOwner, getContext, handlers, onOpenTeach, cardStyle = 'glow', coach = true, coachSeen = null }) {
  const [open, setOpen] = useState(false);
  const [mood, setMood] = useState('idle');
  const [feed, setFeed] = useState([]);
  const [busy, setBusy] = useState(false);
  const [badge, setBadge] = useState(0);
  const [speaking, setSpeaking] = useState(false);
  const [text, setText] = useState('');
  const [pos, setPos] = useState(() => readPos(userId) || { docked: true, x: 120, y: 400, side: 'right', top: null });
  const [drag, setDrag] = useState(null);
  const taught = useRef(cachedTaughtAnswers());
  const feedRef = useRef(null), launcherRef = useRef(null), panelRef = useRef(null), inputRef = useRef(null);
  const greeted = useRef(false);
  const [waiting, setWaiting] = useState(0);
  const [notice, setNotice] = useState('');
  const [dockAt, setDockAt] = useState(null);
  const [waking, setWaking] = useState(false);
  const [origin, setOrigin] = useState('0% 100%');
  const [settle, setSettle] = useState(false);
  const [chipPage, setChipPage] = useState(0);
  const [confirmNew, setConfirmNew] = useState(false);
  const [listening, setListening] = useState(false);
  const recogniser = useRef(null);
  const stopListening = () => { try { recogniser.current?.stop(); } catch { /* none */ } };
  const toggleListening = () => {
    if (!SpeechInput) return;
    if (recogniser.current) { stopListening(); return; }
    let rec;
    try { rec = new SpeechInput(); } catch { return; }
    const base = text.trim() ? `${text.trim()} ` : '';
    rec.lang = navigator.language || 'en-US'; rec.interimResults = true; rec.continuous = false;
    rec.onresult = event => setText(base + Array.from(event.results).map(result => result[0]?.transcript || '').join('').trimStart());
    rec.onend = rec.onerror = () => { recogniser.current = null; setListening(false); };
    recogniser.current = rec;
    try { rec.start(); setListening(true); } catch { recogniser.current = null; setListening(false); }
  };
  useEffect(() => { if (!open) stopListening(); }, [open]);
  useEffect(() => () => stopListening(), []);
  const wasOpen = useRef(false);
  const holdTimer = useRef(null);
  const seenKey = `tj:aai-questions-seen:${userId}`;

  // Owners only: questions members asked that AAI couldn't answer. A quiet pop-up when new ones arrive.
  useEffect(() => {
    if (!isOwner) return undefined;
    let alive = true;
    const check = () => loadWaitingQuestions().then(result => {
      if (!alive || result.unavailable) return;
      const rows = result.rows || [];
      setWaiting(rows.length);
      let seen = 0; try { seen = Number(localStorage.getItem(seenKey)) || 0; } catch { /* none */ }
      const newest = rows.length ? Date.parse(rows[0].created_at) || 0 : 0;
      const fresh = rows.filter(row => (Date.parse(row.created_at) || 0) > seen).length;
      if (fresh) setNotice(`${fresh} new ${fresh === 1 ? 'question' : 'questions'} for you to teach`);
      if (newest) { try { localStorage.setItem(seenKey, String(newest)); } catch { /* none */ } }
    });
    check();
    const timer = setInterval(check, 5 * 60 * 1000);
    return () => { alive = false; clearInterval(timer); };
  }, [isOwner, seenKey]);
  useEffect(() => { if (!notice) return undefined; const timer = setTimeout(() => setNotice(''), 12000); return () => clearTimeout(timer); }, [notice]);

  // Docked: AAI stays one element on the page (so it can be picked up and dragged) and simply sits over its spot in the sidebar.
  useLayoutEffect(() => {
    if (phone || !dockTarget) { setDockAt(null); return undefined; }
    const place = () => { const rect = dockTarget.getBoundingClientRect(); setDockAt(rect.width ? { left: Math.round(rect.left + rect.width / 2 - 28), top: Math.round(rect.top + 4) } : null); };
    place();
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(place) : null;
    observer?.observe(dockTarget); const side = dockTarget.closest('.tj-sidebar'); if (side) observer?.observe(side);
    window.addEventListener('resize', place);
    const settle = setInterval(place, 400);
    const stop = setTimeout(() => clearInterval(settle), 4000);
    return () => { observer?.disconnect(); window.removeEventListener('resize', place); clearInterval(settle); clearTimeout(stop); };
  }, [phone, dockTarget, pos.docked]);

  useEffect(() => { writePos(userId, pos); }, [userId, pos]);
  useEffect(() => { feedRef.current?.scrollTo?.({ top: 1e6, behavior: 'smooth' }); }, [feed, busy]);
  useEffect(() => () => { try { window.speechSynthesis?.cancel(); } catch { /* none */ } }, []);

  // A quiet count on the launcher: how many things need attention right now.
  useEffect(() => {
    let alive = true;
    const refresh = () => loadSkills().then(module => { if (!alive) return; try { const brief = module.aaiBriefing(getContext()); setBadge(brief.count); if (!open) setMood(brief.urgent ? 'alert' : 'idle'); } catch { /* keep last */ } });
    refresh();
    const timer = setInterval(refresh, 60000);
    return () => { alive = false; clearInterval(timer); };
  }, [getContext, open]);

  const push = useCallback(entry => setFeed(list => [...list.slice(-40), { id: nextId++, ...entry }]), []);
  const greet = useCallback(async () => {
    const module = await loadSkills();
    let brief = { urgent: null, items: [], count: 0 };
    try { brief = module.aaiBriefing(getContext()); } catch { /* empty briefing */ }
    const hour = new Date().getHours();
    const hello = `${hour < 12 ? 'Morning' : hour < 18 ? 'Afternoon' : 'Evening'}${getContext().firstName ? `, ${getContext().firstName}` : ''}.`;
    setMood(brief.urgent ? 'alert' : 'idle');
    push({ role: 'aai', animate: true, block: { mood: 'idle', lead: brief.count ? `${hello} I checked your journal. ${brief.count} ${brief.count === 1 ? 'thing needs' : 'things need'} you today.` : `${hello} I checked your journal. Nothing needs you right now. Ask me anything.`, source: 'From your journal' } });
    if (brief.urgent) push({ role: 'aai', block: { urgent: true, mood: 'alert', lead: brief.urgent.text, source: 'From risk guards', actions: brief.urgent.open ? [{ label: 'Open Challenge', open: brief.urgent.open }] : [] } });
    if (brief.items.length) push({ role: 'aai', block: { mood: 'idle', lead: 'Also on your list:', items: brief.items, source: 'From Trade Logs, Markups, Routine and Case Studies' } });
    try {
      const status = handlers.routine?.status?.();
      if (status && !status.completed && !status.skipped && status.total && hour < 12 && ![0, 6].includes(new Date().getDay())) push({ role: 'aai', block: { mood: 'idle', lead: 'Your Start Day routine isn’t done yet. Want me to walk you through it?', source: 'From Daily routine', actions: [{ label: 'Walk me through it', ask: 'start my routine' }] } });
    } catch { /* optional */ }
    if (isOwner && waiting) push({ role: 'aai', block: { mood: 'alert', lead: `Members asked ${waiting} ${waiting === 1 ? 'question' : 'questions'} I couldn’t answer yet.`, source: 'Only you can see this', actions: [{ label: 'Teach AAI', open: 'teach-aai' }] } });
  }, [getContext, push, isOwner, waiting, handlers]);

  useEffect(() => {
    if (!open) return undefined;
    setWaking(true);
    const timer = setTimeout(() => setWaking(false), 1100);
    return () => clearTimeout(timer);
  }, [open, phone]);

  useEffect(() => {
    if (open) { wasOpen.current = true; return undefined; }
    if (!wasOpen.current) return undefined;
    wasOpen.current = false; setConfirmNew(false);
    const start = setTimeout(() => setSettle(true), phone ? 220 : 240);
    const stop = setTimeout(() => setSettle(false), phone ? 640 : 660);
    return () => { clearTimeout(start); clearTimeout(stop); };
  }, [open, phone]);

  useEffect(() => {
    if (!open) return;
    setNotice('');
    loadTaughtAnswers().then(result => { if (result.rows) taught.current = result.rows; });
    if (!greeted.current) { greeted.current = true; greet(); }
    if (!phone) setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 220);
  }, [open, greet, phone]);

  const openPage = useCallback(page => {
    if (page === 'teach-aai') { setOpen(false); onOpenTeach?.(); return true; }
    const ok = handlers.openPage?.(page);
    if (phone && ok !== false) setOpen(false);
    return ok;
  }, [handlers, phone, onOpenTeach]);

  // Quick tools: one sentence fills in Log trade or a markup (the member saves), or ticks Start Day steps.
  const routineBlock = useCallback(() => {
    const routine = handlers.routine;
    const items = routine?.items?.() || [];
    if (!items.length) return { mood: 'calm', lead: 'Your Start Day routine is turned off or has no steps.', source: 'From Daily routine', actions: [{ label: 'Open Journal Setup', open: 'management' }] };
    const status = routine.status?.() || {};
    if (status.completed) return { mood: 'win', lead: 'Your Start Day routine is already done today. Have a good session.', source: 'From Daily routine' };
    return { mood: 'idle', lead: status.ticked ? `Let’s finish your Start Day routine. ${status.ticked} of ${items.length} done.` : 'Let’s do your Start Day routine, one step at a time.', routine: { items, ticked: status.tickedIds || [] }, source: 'Each Yes ticks that step in your routine' };
  }, [handlers]);
  // Start Day not started on a trading day: the journal shows the routine before Log trade or a markup.
  const routineFirst = () => { try { const status = handlers.routine?.status?.(); return !!status && !status.started && !status.skipped && status.total > 0 && ![0, 6].includes(new Date().getDay()); } catch { return false; } };
  const quickTool = question => {
    const instruments = handlers.instruments?.() || [];
    if (isRoutineStart(question)) return routineBlock();
    const routine = handlers.routine;
    if (routine && isRoutineReport(question)) {
      const ids = routineTicksFromText(question, routine.items?.() || []);
      if (ids.length) {
        const items = routine.items(); const names = items.filter(item => ids.includes(item.id)).map(item => item.label);
        const before = routine.status?.() || {};
        return Promise.resolve(routine.tick(ids)).then(ok => {
          if (!ok) return { mood: 'calm', lead: 'I couldn’t tick those steps right now. Try again in a moment.', source: 'From Daily routine' };
          const total = before.total || items.length;
          const status = { total, ticked: new Set([...(before.tickedIds || []), ...ids]).size };
          status.completed = status.ticked >= total;
          if (status.completed) return { mood: 'win', lead: `Ticked: ${names.join(', ')}. Routine done, have a good session.`, source: 'Saved to your Start Day routine' };
          return { mood: 'idle', lead: `Ticked: ${names.join(', ')}.`, note: status.total ? `${status.ticked} of ${status.total} steps done.` : undefined, source: 'Saved to your Start Day routine', actions: [{ label: 'Do the rest', ask: 'start my routine' }] };
        });
      }
    }
    if (isTradeLine(question) && handlers.openTrade) {
      const parsed = parseTradeLine(question, instruments);
      const opened = handlers.openTrade(parsed.draft);
      if (opened === 'locked') return { mood: 'alert', lead: 'Trading is locked by your loss limit right now, so I didn’t open Log trade.', source: 'From risk guards', actions: [{ label: 'See your limits', open: 'challenge' }] };
      if (opened === false) return { mood: 'calm', lead: 'I can’t open Log trade right now. Try again from Trade Logs.', source: 'AAI' };
      if (phone) setTimeout(() => setOpen(false), 900);
      const show = value => value || 'not found';
      const missing = parsed.missing.length ? parsed.missing.join(', ').replace(/, ([^,]*)$/, ' or $1') : '';
      const gateFirst = routineFirst();
      return { mood: 'idle', lead: `${gateFirst ? 'Your Start Day routine comes first. When you finish it, Log trade opens with this filled in.' : 'I filled in Log trade for you. Check it, then save.'}${missing ? ` I couldn’t read the ${missing}, so ${parsed.missing.length === 1 ? 'that field is' : 'those fields are'} empty.` : ''}`,
        stats: [['Direction', parsed.direction ? (parsed.direction === 'BUY' ? 'Buy' : 'Sell') : ''], ['Pair', parsed.asset], ['Entry', parsed.entryPrice], ['Stop', parsed.stopLossPrice], ['Target', parsed.takeProfitPrice]].map(([label, value]) => ({ label, value: show(value), tone: value ? undefined : 'missing' })),
        source: 'Nothing is saved until you tap Save', actions: [{ label: 'Open Log trade', run: () => handlers.openTrade(parsed.draft) }] };
    }
    if (isMarkupLine(question, instruments) && handlers.openMarkup) {
      const parsed = parseMarkupLine(question, instruments);
      const opened = handlers.openMarkup(parsed.draft);
      if (opened === false) return { mood: 'calm', lead: 'I can’t open Markups right now. Try again from the Markups page.', source: 'AAI' };
      if (phone) setTimeout(() => setOpen(false), 900);
      const gateFirst = routineFirst();
      return { mood: 'idle', lead: `${gateFirst ? 'Your Start Day routine comes first. When you finish it, the markup opens with this filled in.' : 'I filled in a new markup. Add your chart, then save.'}${parsed.missing.length ? ` I couldn’t read the ${parsed.missing.join(', ')}, so ${parsed.missing.length === 1 ? 'that field is' : 'those fields are'} empty.` : ''}`,
        stats: [['Pair', parsed.instrument], ['Bias', parsed.bias], ['Levels', parsed.levels], ['Note', parsed.notes]].filter(([label, value]) => value || label !== 'Note').map(([label, value]) => ({ label, value: value || 'not found', tone: value ? undefined : 'missing' })),
        source: 'Nothing is saved until you tap Save', actions: [{ label: 'Open the markup', run: () => handlers.openMarkup(parsed.draft) }] };
    }
    return null;
  };

  const ask = useCallback(async question => {
    const q = String(question || '').trim();
    if (!q || busy) return;
    push({ role: 'me', text: q });
    setBusy(true); setMood('think');
    const wait = new Promise(resolve => setTimeout(resolve, 450));
    let block = null;
    try {
      block = await quickTool(q);
      const action = block ? null : parseAction(q);
      if (action) block = runAction(action, { ...handlers, openPage });
      if (!block) {
        const module = await loadSkills();
        const candidates = [
          ...taught.current.map(row => ({ kind: 'taught', id: row.id, keywords: row.keywords || [], phrasings: [row.question], weight: 1.25, row })),
          ...module.AAI_SKILLS.map(skill => ({ kind: 'skill', id: skill.id, keywords: skill.keywords, phrasings: skill.phrasings, weight: 1.1, skill })),
          ...AAI_GUIDE.filter(entry => isOwner || entry.id !== 'teach-aai').map(entry => ({ kind: 'guide', id: entry.id, keywords: entry.keywords, phrasings: entry.phrasings, entry })),
        ];
        const hit = bestMatch(q, candidates);
        if (hit?.kind === 'taught') block = { mood: 'idle', lead: hit.row.answer, source: 'From AAI' };
        else if (hit?.kind === 'skill') block = await hit.skill.run(getContext());
        else if (hit?.kind === 'guide') block = guideAnswer(hit.entry, phone);
      }
      if (!block) {
        logUnansweredQuestion(q);
        block = isOwner
          ? { mood: 'calm', lead: 'I don’t know that one yet. It’s waiting for you in Teach AAI.', source: 'Only you can see this', actions: [{ label: 'Teach AAI', open: 'teach-aai' }] }
          : { mood: 'calm', lead: 'I’m still learning about that. I’ll be able to answer it once I know more about you.', source: 'AAI is learning' };
      }
    } catch {
      block = { mood: 'calm', lead: 'Something went wrong while I was checking. Please try again.', source: 'AAI' };
    }
    await wait;
    setBusy(false); setMood(block.mood || 'idle');
    push({ role: 'aai', animate: true, block });
  }, [busy, push, handlers, openPage, getContext, phone, isOwner, quickTool]); // eslint-disable-line react-hooks/exhaustive-deps

  const send = () => { stopListening(); const value = text; setText(''); ask(value); };
  const routineApi = { tick: id => handlers.routine?.tick?.([id]), finish: ({ ticked, total }) => push({ role: 'aai', animate: true, block: ticked === total ? { mood: 'win', lead: 'Routine done, have a good session.', source: 'Saved to your Start Day routine' } : { mood: 'idle', lead: `Routine saved: ${ticked} of ${total} steps ticked. Have a good session.`, source: 'Saved to your Start Day routine' } }) };
  // New chat clears only the conversation on screen; journal data and taught answers are untouched.
  const reset = () => { try { window.speechSynthesis?.cancel(); } catch { /* none */ } setSpeaking(false); setConfirmNew(false); setChipPage(0); setFeed([]); greet(); };
  const speak = () => {
    const synth = window.speechSynthesis;
    if (!synth) return;
    if (speaking) { synth.cancel(); setSpeaking(false); return; }
    const last = [...feed].reverse().find(entry => entry.role === 'aai');
    const words = speakable(last?.block);
    if (!words) return;
    const utterance = new SpeechSynthesisUtterance(words);
    const voices = synth.getVoices();
    const voice = MALE_VOICES.map(name => voices.find(item => item.name.startsWith(name) && item.lang.startsWith('en'))).find(Boolean);
    if (voice) { utterance.voice = voice; utterance.lang = voice.lang; }
    utterance.rate = 0.98; utterance.pitch = 0.95;
    utterance.onend = utterance.onerror = () => setSpeaking(false);
    synth.cancel(); synth.speak(utterance); setSpeaking(true);
  };

  // ---- dragging ----
  const onPointerDown = event => {
    if (event.button !== undefined && event.button !== 0) return;
    const rect = launcherRef.current.getBoundingClientRect();
    const touch = event.pointerType === 'touch';
    setDrag({ startX: event.clientX, startY: event.clientY, dx: event.clientX - rect.left, dy: event.clientY - rect.top, moved: false, x: rect.left, y: rect.top, armed: !touch, touch });
    event.currentTarget.setPointerCapture?.(event.pointerId);
    // On a phone, hold for a moment to pick AAI up, so a quick swipe still scrolls the page.
    clearTimeout(holdTimer.current);
    if (touch) holdTimer.current = setTimeout(() => { setDrag(current => current ? { ...current, armed: true, held: true } : current); try { navigator.vibrate?.(12); } catch { /* none */ } }, 280);
  };
  const onPointerMove = event => {
    if (!drag) return;
    if (!drag.armed) { if (Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) > 10) { clearTimeout(holdTimer.current); setDrag(null); } return; }
    if (!drag.moved && Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < 6) return;
    event.preventDefault?.();
    if (!drag.moved) setOpen(false);
    const size = phone ? 58 : 54;
    setDrag(current => ({ ...current, moved: true, x: Math.min(window.innerWidth - size - 4, Math.max(4, event.clientX - current.dx)), y: Math.min(window.innerHeight - size - 4, Math.max(4, event.clientY - current.dy)) }));
  };
  const overDock = x => { const rect = dockTarget?.closest?.('.tj-sidebar')?.getBoundingClientRect?.() || dockTarget?.getBoundingClientRect?.(); return !!rect && x <= rect.right + 16; };
  const onPointerUp = event => {
    clearTimeout(holdTimer.current);
    if (!drag) return;
    if (!drag.moved) { setDrag(null); if (!drag.held) setOpen(value => !value); return; }
    if (phone) setPos(current => ({ ...current, side: drag.x + 29 < window.innerWidth / 2 ? 'left' : 'right', top: Math.round(drag.y) }));
    else if (dockTarget && overDock(event.clientX)) setPos(current => ({ ...current, docked: true }));
    else setPos({ docked: false, x: Math.round(drag.x), y: Math.round(drag.y) });
    setDrag(null);
  };

  // ---- panel placement (desktop): beside AAI, kept on screen ----
  const [panelAt, setPanelAt] = useState(null);
  useLayoutEffect(() => {
    if (phone || !open) return undefined;
    const place = () => {
      const rect = launcherRef.current?.getBoundingClientRect();
      if (!rect) return;
      // Docked: open beside the sidebar, never over it.
      const side = docked ? dockTarget?.closest('.tj-sidebar')?.getBoundingClientRect() : null;
      const width = Math.min(392, window.innerWidth - 24), height = Math.min(620, window.innerHeight - 32);
      let left = (side ? side.right : rect.right) + 14; if (left + width > window.innerWidth - 12) left = rect.left - width - 14; left = Math.max(12, left);
      let top = side ? rect.bottom - height + 8 : rect.top + rect.height / 2 - height / 2; top = Math.min(window.innerHeight - height - 16, Math.max(16, top));
      setPanelAt({ left, top, width, height });
      // Grow out of (and shrink back into) the AAI button itself.
      setOrigin(`${Math.round(rect.left + rect.width / 2 - left)}px ${Math.round(rect.top + rect.height / 2 - top)}px`);
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [open, phone, pos, drag]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = event => { if (event.key === 'Escape') setOpen(false); };
    const onDown = event => { if (phone) return; if (panelRef.current?.contains(event.target) || launcherRef.current?.contains(event.target)) return; setOpen(false); };
    window.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => { window.removeEventListener('keydown', onKey); document.removeEventListener('pointerdown', onDown); };
  }, [open, phone]);

  const docked = !phone && pos.docked && !!dockTarget && !!dockAt && !drag?.moved;
  // Coach moments: short tips in a bubble beside AAI. They wait while the chat is open or AAI is being moved.
  const coachRun = useCoachMoments({ userId, enabled: coach, seenFromAccount: coachSeen, getContext, paused: open || !!notice || !!drag });
  const launcherStyle = drag?.moved ? { left: drag.x, top: drag.y }
    : phone ? { [pos.side === 'left' ? 'left' : 'right']: 16, ...(pos.top != null ? { top: Math.min(pos.top, window.innerHeight - 180) } : {}) }
    : docked ? { left: dockAt.left, top: dockAt.top } : { left: Math.min(pos.x, window.innerWidth - 58), top: Math.min(pos.y, window.innerHeight - 58) };

  const launcher = <button type="button" ref={launcherRef} className={`aai-launch is-floating${docked ? ' is-docked' : ''}${waking ? ' is-hop' : ''}${settle ? ' is-settle' : ''}${phone ? ' is-phone' : ''}${drag?.moved ? ' is-dragging' : ''}${open ? ' is-open' : ''}${coachRun.current ? ' is-talking' : ''} aai-tone-${mood}`}
    style={launcherStyle} aria-label={open ? 'Close AAI' : `Open AAI${badge ? `, ${badge} things need you` : ''}`} aria-expanded={open}
    onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={() => setDrag(null)}>
    <span className="aai-ring" aria-hidden="true"/>
    <AAICharacter mood={open ? mood : (badge && mood === 'alert' ? 'alert' : 'idle')} size={phone ? 54 : 46}/>
    {badge + waiting > 0 && !open && <span className="aai-badge">{badge + waiting > 9 ? '9+' : badge + waiting}</span>}
    {docked && <span className="aai-launch-label">AAI</span>}
  </button>;

  const panel = <div ref={panelRef} className={`aai-panel${phone ? ' is-sheet' : ''}${open ? ' is-open' : ''} aai-tone-${mood}`} role="dialog" aria-label="AAI, your journal coach" aria-hidden={!open}
    style={!phone && panelAt ? { ...panelAt, transformOrigin: origin } : undefined}>
    {phone && <button type="button" className="aai-grab" aria-label="Close AAI" onClick={() => setOpen(false)}><i aria-hidden="true"/></button>}
    <header className="aai-head">
      <span className={`aai-head-bot${waking ? ' is-waking' : ''}`}><AAICharacter mood={busy ? 'think' : waking ? 'win' : mood} size={40}/></span>
      <div className="aai-title"><b>AAI</b><small><i/>{busy ? 'Checking your journal…' : 'Knows your journal'}</small></div>
      <div className="aai-tools">
        {isOwner && <button type="button" className="aai-rb" title="Teach AAI" aria-label="Teach AAI" onClick={() => { setOpen(false); onOpenTeach?.(); }}><GraduationCap size={15}/></button>}
        <button type="button" className={`aai-rb${speaking ? ' is-on' : ''}`} title={speaking ? 'Stop reading' : 'Read aloud'} aria-label={speaking ? 'Stop reading' : 'Read aloud'} onClick={speak}>{speaking ? <Pause size={14}/> : <Play size={14}/>}</button>
        <button type="button" className="aai-rb" title="Close" aria-label="Close" onClick={() => setOpen(false)}><X size={15}/></button>
      </div>
    </header>
    <div className="aai-feed" ref={feedRef}>
      {feed.some(entry => entry.role === 'me') && <div className="aai-newchat">{confirmNew
        ? <>Start a new chat?<button type="button" className="is-yes" onClick={reset}>Start</button><button type="button" onClick={() => setConfirmNew(false)}>Cancel</button></>
        : <button type="button" onClick={() => setConfirmNew(true)}>New chat</button>}</div>}
      {feed.map(entry => entry.role === 'me'
        ? <div className="aai-me" key={entry.id}>{entry.text}</div>
        : <div className="aai-grp" key={entry.id} style={{ '--aai-i': feed.indexOf(entry) < 3 ? feed.indexOf(entry) : 0 }}><AAICharacter mood={entry.block.mood} size={26} still/><Block block={entry.block} onOpen={openPage} animate={entry.animate} cardStyle={cardStyle} onAsk={ask} routine={routineApi}/></div>)}
      {busy && <div className="aai-grp"><AAICharacter mood="think" size={26} still/><div className="aai-bub"><span className="aai-thinking">AAI is checking your journal…</span></div></div>}
    </div>
    <div className="aai-chips" role="list">{SUGGESTIONS.slice(chipPage * CHIPS_PER_PAGE, chipPage * CHIPS_PER_PAGE + CHIPS_PER_PAGE).map(suggestion => <button type="button" role="listitem" key={suggestion} className="aai-chip" disabled={busy} onClick={() => ask(suggestion)}>{suggestion}</button>)}
      <button type="button" className="aai-chip is-more" aria-label="More suggestions" onClick={() => setChipPage(page => (page + 1) % CHIP_PAGES)}>More <small>{chipPage + 1}/{CHIP_PAGES}</small></button></div>
    {listening && <div className="aai-listening" role="status">Listening… tap the mic to stop</div>}
    <form className="aai-ask" onSubmit={event => { event.preventDefault(); send(); }}>
      <Sparkles size={15} className="aai-spark-icon" aria-hidden="true"/>
      <input ref={inputRef} value={text} onChange={event => setText(event.target.value)} placeholder="Ask AAI about your journal…" aria-label="Ask AAI" maxLength={300} enterKeyHint="send"/>
      {SpeechInput && <button type="button" className={`aai-mic${listening ? ' is-on' : ''}`} aria-label={listening ? 'Stop listening' : 'Talk to AAI'} aria-pressed={listening} title={listening ? 'Stop listening' : 'Talk'} onClick={toggleListening}><Mic size={15}/></button>}
      <button type="submit" className="aai-send" aria-label="Send" disabled={!text.trim() || busy}><ArrowUp size={16}/></button>
    </form>
  </div>;

  const floatingRoot = rootEl || document.body;
  return <>
    {(phone || docked || !pos.docked || drag?.moved || !dockTarget) && createPortal(launcher, floatingRoot)}
    {notice && !open && isOwner && createPortal(<button type="button" className={`aai-notice${phone ? ' is-phone' : ''}`} style={launcherRef.current ? (() => { const rect = launcherRef.current.getBoundingClientRect(); return phone ? { right: 16, bottom: window.innerHeight - rect.top + 10 } : { left: rect.right + 12, top: rect.top + 6 }; })() : undefined} onClick={() => { setNotice(''); onOpenTeach?.(); }}><b>{notice}</b><small>Only you can see this · Open Teach AAI</small></button>, floatingRoot)}
    {phone && open && createPortal(<div className="aai-scrim" onClick={() => setOpen(false)}/>, floatingRoot)}
    {createPortal(panel, floatingRoot)}
    {coachRun.current && <AAIMomentBubble key={coachRun.current.key} moment={coachRun.current} launcherRef={launcherRef} phone={phone} rootEl={floatingRoot} onOpen={openPage} onDone={coachRun.done}/>}
  </>;
}
