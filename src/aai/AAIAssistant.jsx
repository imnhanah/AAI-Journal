import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertCircle, ArrowLeft, ArrowUp, Bell, History, MessageSquarePlus, MoreHorizontal, Search, BookOpen, CalendarDays, ChevronRight, ChevronUp, CircleDot, ClipboardCheck, Clock, GraduationCap, Mic, Newspaper, Pause, PenLine, PiggyBank, Play, ShieldAlert, Sparkles, Sunrise, Target, Trophy, Wallet, X } from 'lucide-react';
import AAICharacter from './AAICharacter.jsx';
import AAICard from './AAICards.jsx';
import './aaiCards.css';
import { AAI_GUIDE } from './aaiGuide.js';
import { bestMatch } from './aaiMatcher.js';
import { parseAction, runAction } from './aaiActions.js';
import { AAIMomentBubble, useCoachMoments } from './AAICoach.jsx';
import { playPopSound } from './aaiSounds.js';
import AAIRoutine from './AAIRoutine.jsx';
import { WORKSPACE_SKILLS, allWorkspacesAnswer, matchWorkspace, scopeContext } from './aaiWorkspaces.js';
import { tradesToReview } from '../tradeNotices.js';
import { parseMoreAction, runMoreAction } from './aaiMoreActions.js';
import { currentChat, greetedSession, groupChats, markGreeted, readHistory, saveChat, setCurrentChat } from './aaiChatHistory.js';
import { isMarkupLine, isRoutineReport, isRoutineStart, isTradeLine, parseMarkupLine, parseTradeLine, routineTicksFromText } from './aaiQuick.js';
import { cachedTaughtAnswers, createAnnouncement, loadActiveAnnouncements, loadMemberActivity, loadTaughtAnswers, loadTopTopics, loadWaitingQuestions, logAAIUse, logUnansweredQuestion, removeAnnouncement } from './aaiTeachStore.js';
import { activityCard, findMembers, parseOwnerQuestion, questionsCard } from './aaiOwner.js';
import './aai.css';

// AAI, the journal's robot coach. Desktop: lives at the bottom of the sidebar and can be dragged
// anywhere; dropping it back on the sidebar docks it. Phone: a bubble above the tab bar that opens a
// glass sheet. Answers come from the journal guide, taught answers and live journal data; no internet AI.
// Suggestions: a short chip name and the question it asks.
const SUGGESTIONS = [
  ['My day', 'What do I need to do today?'], ['My week', 'How did my trades go this week?'], ['Loss left today', 'How much loss do I have left today?'], ['To review', 'Which trades still need a review?'],
  ['My challenge', 'Where am I on my challenge?'], ['Today’s plans', 'Did I trade the plans I marked up today?'], ['Top mistake', 'What’s my most common mistake lately?'],
  ['News today', 'Is there high-impact news before my session today?'], ['My goals', 'Which goals did I miss, and what’s coming up next?'],
  ['Savings', 'How much should I save this period?'], ['Case studies', 'Which case studies need work?'], ['My routine', 'Have I been following my daily routine?'],
  ['My account', 'How is my account doing, and what should I improve?'], ['Notifications', 'What’s in my notifications?'],
].map(([label, question]) => ({ label, question }));
const SUGGESTION_ICONS = { 'My day': Sunrise, 'My week': CalendarDays, 'Loss left today': ShieldAlert, 'To review': ClipboardCheck, 'My challenge': Trophy, 'Today’s plans': PenLine, 'Top mistake': AlertCircle, 'News today': Newspaper, 'My goals': Target, Savings: PiggyBank, 'Case studies': BookOpen, 'My routine': Clock, 'My account': Wallet, Notifications: Bell };
// One row only: two chips that fit the time of day, then More.
// Short names for the topics AAI counts (Owners see these in "What are members asking most?").
const TOPIC_LABELS = { today: 'My day', week: 'My week', 'loss-left': 'Loss left today', 'needs-review': 'To review', challenge: 'My challenge', 'markups-today': 'Today’s plans', mistake: 'Top mistake', news: 'News today', goals: 'My goals', savings: 'Savings', 'case-studies': 'Case studies', routine: 'My routine', account: 'My account', notifications: 'Notifications', 'quick-trade': 'Log a trade by typing', 'quick-markup': 'Markup by typing', 'routine-walk': 'Routine walk-through' };
const chipsFor = hour => {
  const pick = names => names.map(name => SUGGESTIONS.find(item => item.label === name));
  return hour < 12 ? pick(['My day', 'News today']) : hour < 17 ? pick(['My day', 'Loss left today']) : pick(['My week', 'To review']);
};
// Talk to AAI: the browser's own free speech-to-text. Hidden where the browser doesn't have it (e.g. Firefox).
const SpeechInput = typeof window !== 'undefined' ? (window.SpeechRecognition || window.webkitSpeechRecognition || null) : null;
// The browser's own language when it's English (e.g. en-GB, en-US); otherwise en-GB.
const MIC_LANG = (() => { const lang = typeof navigator !== 'undefined' ? navigator.language || '' : ''; return /^en(-|$)/i.test(lang) ? lang : 'en-GB'; })();
const MIC_LANG_NAME = (() => { try { return new Intl.DisplayNames(['en'], { type: 'language' }).of(MIC_LANG); } catch { return 'English'; } })();
const MALE_VOICES = ['Aaron', 'Daniel', 'Arthur', 'Reed', 'Eddy', 'Alex', 'Evan', 'Nathan', 'Tom', 'Oliver', 'Google UK English Male', 'Microsoft Guy', 'Microsoft David', 'Microsoft Mark'];
const posKey = userId => `tj:aai-position:${userId}`;
const readPos = userId => { try { const value = JSON.parse(localStorage.getItem(posKey(userId)) || 'null'); return value && typeof value === 'object' ? value : null; } catch { return null; } };
const writePos = (userId, value) => { try { localStorage.setItem(posKey(userId), JSON.stringify(value)); } catch { /* optional */ } };
let skillsModule = null;
const loadSkills = () => (skillsModule ||= import('./aaiSkills.js'));
let nextId = Date.now(); // unique even after a hot reload, so restored and new messages never share a key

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

// What needs you today: a short list inside AAI's bubble, one row each, with a small Open/Start at the end.
const TODAY_ICONS = { reviews: ClipboardCheck, markups: PenLine, 'case-studies': BookOpen, challenge: ShieldAlert };
function TodayList({ items, onGo, onAsk }) {
  return <div className="aai-tl" role="list">{items.map((item, index) => {
    const Icon = TODAY_ICONS[item.open] || (/routine/i.test(item.text) ? Sunrise : item.tone === 'warn' ? AlertCircle : CircleDot);
    return <div className={`aai-tl-row is-${item.tone || 'muted'}`} role="listitem" key={index}>
      <span className="aai-tl-ic"><Icon size={15} aria-hidden="true"/></span>
      <span className="aai-tl-tx"><b>{item.text}</b>{item.sub && <small>{item.sub}</small>}</span>
      {(item.open || item.ask) && <button type="button" className="aai-tl-go" onClick={() => item.ask ? onAsk?.(item.ask) : onGo(item.open)}>{item.go || 'Open'}<ChevronRight size={13} aria-hidden="true"/></button>}
    </div>;
  })}</div>;
}

// Day divider and time stamps, like a messaging app.
const dayLabel = at => { const day = new Date(at); const today = new Date(); const yesterday = new Date(); yesterday.setDate(today.getDate() - 1);
  return day.toDateString() === today.toDateString() ? 'Today' : day.toDateString() === yesterday.toDateString() ? 'Yesterday' : day.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' }); };
const countWords = n => (['', 'One thing', 'Two things', 'Three things', 'Four things', 'Five things'][n] || `${n} things`);
const clock = at => new Date(at).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });

function Block({ block, onOpen, animate, cardStyle, onAsk, routine, phone }) {
  const [ready, setReady] = useState(!animate);
  const go = page => onOpen(page, block.workspaceId);
  const act = action => action.ask ? onAsk?.(action.ask) : action.run ? action.run() : go(action.open);
  if (block.today && block.items?.length) return <div className="aai-bub is-list"><div className="aai-m">{block.lead && <span>{block.lead}</span>}<TodayList items={block.items} onGo={go} onAsk={onAsk}/></div></div>;
  if (phone && block.owner) return <div className="aai-bub"><div className="aai-own"><Sparkles size={16} aria-hidden="true"/><span>{block.lead}</span>{block.actions?.map(action => <button type="button" key={action.label} onClick={() => act(action)}>{action.label}</button>)}</div>{block.source && <span className="aai-src">{block.source}</span>}</div>;
  if (block.card) return <div className="aai-bub">
    <AAICard card={block.card} cardStyle={cardStyle} workspace={block.workspace} onOpen={onOpen}/>
    {block.actions?.length > 0 && <div className="aai-acts">{block.actions.map(action => <button type="button" key={action.label} className="aai-btn" onClick={() => act(action)}>{action.label}</button>)}</div>}
    {block.source && <span className="aai-src">{block.source}</span>}
  </div>;
  return <div className="aai-bub">
    <div className={`aai-m${block.urgent ? ' is-urgent' : ''}`}>
      {block.workspace && <span className="aai-ws">{block.workspace}</span>}
      {block.urgent && <small className="aai-eyebrow">Do this first</small>}
      <span>{animate ? <Typed text={block.lead} onDone={() => setReady(true)}/> : block.lead}</span>
      {ready && block.quote && <blockquote className="aai-quote">{block.quote}</blockquote>}
      {ready && block.stats?.length > 0 && <div className="aai-stats">{block.stats.map(stat => <div key={stat.label}><span>{stat.label}</span><b className={stat.tone ? `is-${stat.tone}` : ''}>{stat.value}</b></div>)}</div>}
      {ready && block.items?.length > 0 && <div className="aai-items">{block.items.map((item, index) => <div className={`aai-li${item.tone === 'step' ? ' is-step' : ''}`} key={index}>
        {item.tone !== 'step' && <i className={`aai-dot is-${item.tone || 'muted'}`}/>}
        <span><b>{item.text}</b>{item.sub && <small>{item.sub}</small>}</span>
        {item.open && <button type="button" className="aai-go" onClick={() => go(item.open)}>Open<ChevronRight size={13} aria-hidden="true"/></button>}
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
  // The chat carries on where you left it (kept on this device); New chat and View history live in the ⋯ menu.
  const [feed, setFeed] = useState(() => (currentChat(userId)?.feed || []).map(entry => ({ ...entry, id: nextId++ })));
  const chatRef = useRef({ id: currentChat(userId)?.id || `c${Date.now()}`, at: currentChat(userId)?.at || Date.now() });
  const [view, setView] = useState('chat');
  const [menuOpen, setMenuOpen] = useState(false);
  const [histQuery, setHistQuery] = useState('');
  const [alertNote, setAlertNote] = useState(null);
  const greetRef = useRef(() => {});
  const [busy, setBusy] = useState(false);
  const [badge, setBadge] = useState(0);
  const [speaking, setSpeaking] = useState(false);
  const [text, setText] = useState('');
  // AAI floats; a saved docked spot (from when it lived in the sidebar) starts it bottom-right instead.
  const [pos, setPos] = useState(() => {
    const saved = readPos(userId);
    if (saved && !saved.docked && Number.isFinite(saved.x) && Number.isFinite(saved.y)) return saved;
    const width = typeof window === 'undefined' ? 1280 : window.innerWidth, height = typeof window === 'undefined' ? 800 : window.innerHeight;
    return { ...(saved || {}), docked: false, x: Math.max(12, width - 84), y: Math.max(12, height - 100), side: 'right', top: null };
  });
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
  const [showChips, setShowChips] = useState(true);
  const [moreOpen, setMoreOpen] = useState(false);
  const [confirmNew, setConfirmNew] = useState(false);
  const [listening, setListening] = useState(false);
  const [micError, setMicError] = useState('');
  const recogniser = useRef(null);
  const wantListening = useRef(false);
  const quickEnds = useRef(0);
  const textNow = useRef('');
  textNow.current = text;
  const stopListening = () => { wantListening.current = false; try { recogniser.current?.stop(); } catch { /* none */ } };
  const micUnavailable = () => { wantListening.current = false; recogniser.current = null; setListening(false); setMicError('Mic isn’t available here. You can type instead.'); };
  useEffect(() => { if (!micError) return undefined; const timer = setTimeout(() => setMicError(''), 5000); return () => clearTimeout(timer); }, [micError]);
  // Talk to AAI: words fill in live while the member speaks, and it keeps listening until they tap the mic again.
  const startRecogniser = () => {
    let rec;
    try { rec = new SpeechInput(); } catch { micUnavailable(); return; }
    const base = textNow.current.trim() ? `${textNow.current.trim()} ` : '';
    rec.lang = MIC_LANG; rec.interimResults = true; rec.continuous = true;
    rec.onresult = event => {
      let heard = '';
      for (let i = 0; i < event.results.length; i++) heard += event.results[i][0]?.transcript || '';
      setText((base + heard).replace(/\s+/g, ' ').trimStart());
    };
    rec.onerror = event => { if (['not-allowed', 'service-not-allowed', 'audio-capture', 'network', 'language-not-supported'].includes(event?.error)) micUnavailable(); };
    // Some browsers end a session after a long quiet spell; carry on until the member taps the mic.
    const startedAt = Date.now();
    rec.onend = () => {
      if (recogniser.current !== rec) return;
      recogniser.current = null;
      if (!wantListening.current) { setListening(false); return; }
      // A browser that keeps cutting the mic off straight away: stop and say so, instead of looping.
      quickEnds.current = Date.now() - startedAt < 1000 ? quickEnds.current + 1 : 0;
      if (quickEnds.current >= 3) { quickEnds.current = 0; micUnavailable(); return; }
      startRecogniser();
    };
    recogniser.current = rec;
    try { rec.start(); setListening(true); } catch { micUnavailable(); }
  };
  const toggleListening = () => {
    if (!SpeechInput) return;
    if (recogniser.current || wantListening.current) { stopListening(); setListening(false); return; }
    setMicError(''); wantListening.current = true; quickEnds.current = 0; startRecogniser();
  };
  useEffect(() => { if (!open) { stopListening(); setMoreOpen(false); } }, [open]);
  useEffect(() => {
    if (!moreOpen) return undefined;
    const onDown = event => { if (!event.target.closest?.('.aai-more, .aai-chip.is-more, .aai-spark')) setMoreOpen(false); };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [moreOpen]);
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
    window.addEventListener('tj:aai-questions-changed', check);
    return () => { alive = false; clearInterval(timer); window.removeEventListener('tj:aai-questions-changed', check); };
  }, [isOwner, seenKey]);
  useEffect(() => { if (!notice) return undefined; const timer = setTimeout(() => setNotice(''), 12000); return () => clearTimeout(timer); }, [notice]);
  // An urgent pop-up fades by itself after a while, with the soft AAI sound when it appears.
  useEffect(() => { if (!alertNote) return undefined; if (!open) playPopSound(); const timer = setTimeout(() => setAlertNote(null), 15000); return () => clearTimeout(timer); }, [alertNote]); // eslint-disable-line react-hooks/exhaustive-deps
  // The owner's notice is an AAI pop-up too: soft sound when it appears, never while the chat is open.
  useEffect(() => { if (notice && !open) playPopSound(); }, [notice]); // eslint-disable-line react-hooks/exhaustive-deps

  // Docked: AAI stays one element on the page (so it can be picked up and dragged) and simply sits over its spot in the sidebar.
  useLayoutEffect(() => {
    if (phone || !dockTarget) { setDockAt(null); return undefined; }
    // Measuring forces a full page layout, so it runs at most once a frame, and while the sidebar
    // slides only once more when the slide ends. Unchanged positions don't re-render AAI.
    const side = dockTarget.closest('.tj-sidebar');
    let frame = 0, sliding = false, last = '';
    const measure = () => { frame = 0; const rect = dockTarget.getBoundingClientRect(); const collapsed = !!side?.classList.contains('tj-sidebar-collapsed'); const next = rect.width ? { left: Math.round(rect.left + rect.width / 2 - 28), top: Math.round(rect.top + 4), slotLeft: Math.round(rect.left), width: Math.round(rect.width), collapsed } : null; const key = JSON.stringify(next); if (key !== last) { last = key; setDockAt(next); } };
    const place = () => { if (!sliding && !frame) frame = window.requestAnimationFrame(measure); };
    measure();
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(place) : null;
    observer?.observe(dockTarget); if (side) observer?.observe(side);
    let slideTimer = 0;
    const endSlide = (event) => { if (event && event.target !== side) return; window.clearTimeout(slideTimer); sliding = false; place(); };
    // Class change on the sidebar: skip measuring until the slide ends (or shortly after, if nothing slides).
    const startSlide = () => { sliding = true; if (frame) { window.cancelAnimationFrame(frame); frame = 0; } window.clearTimeout(slideTimer); slideTimer = window.setTimeout(() => endSlide(), 450); };
    const classes = typeof MutationObserver === 'function' && side ? new MutationObserver(startSlide) : null;
    classes?.observe(side, { attributes: true, attributeFilter: ['class'] });
    side?.addEventListener('transitionend', endSlide);
    window.addEventListener('resize', place);
    // Fonts and late layout after mount: check again for a few seconds.
    const settle = setInterval(place, 600);
    const stop = setTimeout(() => clearInterval(settle), 4000);
    return () => { observer?.disconnect(); classes?.disconnect(); side?.removeEventListener('transitionend', endSlide); window.removeEventListener('resize', place); clearInterval(settle); clearTimeout(stop); window.clearTimeout(slideTimer); if (frame) window.cancelAnimationFrame(frame); };
  }, [phone, dockTarget, pos.docked]);

  useEffect(() => { writePos(userId, pos); }, [userId, pos]);
  useEffect(() => { const timer = setTimeout(() => saveChat(userId, { ...chatRef.current, feed }), 400); return () => clearTimeout(timer); }, [userId, feed]);
  useEffect(() => { if (!menuOpen) return undefined; const onDown = event => { if (!event.target.closest?.('.aai-menu, .aai-more-btn')) setMenuOpen(false); }; document.addEventListener('pointerdown', onDown); return () => document.removeEventListener('pointerdown', onDown); }, [menuOpen]);
  useEffect(() => { if (!open) { setMenuOpen(false); setView('chat'); } }, [open]);
  useEffect(() => { feedRef.current?.scrollTo?.({ top: 1e6, behavior: 'smooth' }); }, [feed, busy]);
  useEffect(() => () => { try { window.speechSynthesis?.cancel(); } catch { /* none */ } }, []);

  // A quiet count on the launcher: how many things need attention right now.
  useEffect(() => {
    let alive = true;
    const refresh = () => loadSkills().then(module => { if (!alive) return; try { const brief = module.aaiBriefing(getContext()); setBadge(brief.count); if (!open) setMood(brief.urgent ? 'alert' : 'idle');
      // Urgent things pop up beside AAI by themselves, once each per day; tapping opens the chat.
      if (brief.urgent && !open) { const key = `tj:aai-alerted:${userId}:${new Date().toDateString()}:${brief.urgent.text.replace(/[\d.,$£€]+/g, '#')}`; let seen = false; try { seen = !!localStorage.getItem(key); } catch { seen = false; } if (!seen) { try { localStorage.setItem(key, '1'); } catch { /* optional */ } setAlertNote(brief.urgent.text); } }
    } catch { /* keep last */ } });
    refresh();
    // Checked often (it's all local), so the count drops soon after something is done.
    const timer = setInterval(refresh, 10000);
    return () => { alive = false; clearInterval(timer); };
  }, [getContext, open]);

  // What needs you: today's list, plus (owners) the member questions waiting to be taught.
  const withQuestions = useCallback(block => {
    if (!isOwner || !waiting) return block;
    const items = [...(block?.today ? block.items : []), { text: `${waiting} member ${waiting === 1 ? 'question' : 'questions'} to teach`, tone: 'accent', open: 'teach-aai', go: 'Teach' }];
    return { mood: block?.mood === 'alert' ? 'alert' : 'idle', lead: `${countWords(items.length)} today:`, today: true, items };
  }, [isOwner, waiting]);
  // The count on AAI matches the list: each thing to do, plus one line for any member questions.
  const needCount = badge + (isOwner && waiting ? 1 : 0);
  const countRef = useRef(0); countRef.current = needCount;
  const listRef = useRef(() => {});
  const push = useCallback(entry => setFeed(list => [...list.slice(-40), { id: nextId++, at: Date.now(), ...entry }]), []);
  // A fresh chat or a new trading session: just the greeting. What needs you today comes only when you ask.
  const greet = useCallback(async (full = true) => {
    const module = await loadSkills();
    let brief = { urgent: null };
    try { brief = module.aaiBriefing(getContext()); } catch { /* empty briefing */ }
    setMood(brief.urgent ? 'alert' : 'idle');
    setFeed(list => list.filter(entry => !entry.block?.todo));
    if (!full) return;
    const hour = new Date().getHours();
    const hello = `${hour < 12 ? 'Morning' : hour < 18 ? 'Afternoon' : 'Evening'}${getContext().firstName ? `, ${getContext().firstName}` : ''}.`;
    let soon = ''; try { soon = module.sessionLine?.(getContext()) || ''; } catch { soon = ''; }
    push({ role: 'aai', animate: true, block: { mood: 'idle', lead: `${hello}${soon ? ` ${soon}` : ''} Ask me anything about your journal.` } });
  }, [getContext, push]);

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
    setAlertNote(null);
    // The greeting once per trading session; nothing else until you ask.
    loadSkills().then(module => {
      let key = 'closed';
      try { const now = new Date(); const live = module.currentSession?.(now); key = `${now.toISOString().slice(0, 10)}:${live?.name || 'closed'}`; } catch { key = String(Date.now()); }
      const full = greetedSession(userId) !== key;
      if (full) markGreeted(userId, key);
      // Opening AAI only greets you. What needs you today comes when you ask (or tap "My day").
      // Old to-do lists are cleared on open, so things already done don't linger in the chat.
      greetRef.current(full || feed.length === 0);
    });
    if (!phone) setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 220);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps -- runs only when AAI opens

  const openPage = useCallback((page, workspaceId) => {
    if (page === 'teach-aai') { setOpen(false); onOpenTeach?.(); return true; }
    // An answer about another workspace: switch to it first, then open the page there.
    if (workspaceId && workspaceId !== getContext().currentWorkspaceId) handlers.switchWorkspace?.(workspaceId);
    const ok = handlers.openPage?.(page);
    if (phone && ok !== false) setOpen(false);
    return ok;
  }, [handlers, phone, onOpenTeach, getContext]);

  // Quick tools: one sentence fills in Log trade or a markup (the member saves), or ticks Start Day steps.
  const routineBlock = useCallback(() => {
    const routine = handlers.routine;
    const items = routine?.items?.() || [];
    if (!items.length) return { mood: 'calm', lead: 'Your Start Day routine is turned off or has no steps.', source: 'From Daily routine', actions: [{ label: 'Open Journal Setup', open: 'management' }] };
    const status = routine.status?.() || {};
    if (status.completed) return { mood: 'win', lead: 'Your Start Day routine is already done today. Have a good session.', source: 'From Daily routine' };
    return { mood: 'idle', lead: status.ticked ? `Let’s finish your Start Day routine. ${status.ticked} of ${items.length} done.` : 'Let’s do your Start Day routine, one step at a time.', routine: { items, ticked: status.tickedIds || [] }, source: 'Each Yes ticks that step in your routine' };
  }, [handlers]);
  // ---- Owner tools: only reached when the person asking is an Owner ----
  const OWNER_SRC = 'Only you can see this';
  const needsUpdate = what => ({ mood: 'calm', lead: `${what} needs the Owner database update (supabase/aai_owner_migration.sql). Once it’s applied, I can show you this.`, source: OWNER_SRC });
  const startControl = (parsed, row) => {
    const who = row?.name || parsed.name.replace(/\b\w/g, c => c.toUpperCase());
    const ok = handlers.adminIntent?.({ kind: 'member', userId: row?.user_id || null, email: row?.email || '', name: parsed.name, displayName: who, field: parsed.field, label: parsed.label, on: parsed.on });
    if (!ok) return { mood: 'calm', lead: 'The Administration Center isn’t switched on for this journal, so I can’t change member access from here.', source: OWNER_SRC };
    if (phone) setTimeout(() => setOpen(false), 700); else setTimeout(() => setOpen(false), 1400);
    const what = parsed.on ? (parsed.label === 'AAI' ? 'Turn AAI on' : `Give access to ${parsed.label}`) : `Turn ${parsed.label} off`;
    return { mood: 'idle', lead: `Opening the Administration Center. Unlock it with your code and PIN, then confirm “${what} for ${who}?”.`, note: 'I never skip the office door or its PIN.', source: OWNER_SRC };
  };
  const ownerTool = async question => {
    if (!isOwner) return null;
    const parsed = parseOwnerQuestion(question);
    if (!parsed) return null;
    if (parsed.kind === 'activity') {
      const result = await loadMemberActivity();
      if (result.unavailable) return needsUpdate('Member activity');
      if (result.error) return { mood: 'calm', lead: 'I couldn’t load member activity right now. Try again in a moment.', source: OWNER_SRC };
      return { mood: 'idle', card: activityCard(result.rows, parsed.mode, { selfId: userId }), source: 'From member activity · Owners only', actions: [{ label: 'Open Administration Center', run: () => handlers.adminIntent?.({ kind: 'open' }) }] };
    }
    if (parsed.kind === 'top') {
      const [topics, waitingRows] = await Promise.all([loadTopTopics(30), loadWaitingQuestions()]);
      if (topics.unavailable && waitingRows.unavailable) return needsUpdate('Question counts');
      return { mood: 'idle', card: questionsCard(topics.rows, waitingRows.rows, topic => TOPIC_LABELS[topic] || topic), source: 'Counts only: which topic, never who asked or their words' };
    }
    if (parsed.kind === 'announce') {
      let used = false;
      const body = parsed.body.slice(0, 240);
      const once = fn => () => { if (used) return; used = true; fn(); };
      return { mood: 'idle', lead: 'Send this to every member? It shows once in their AAI greeting the next time they open the journal.', quote: body, source: OWNER_SRC,
        actions: [
          { label: 'Confirm', run: once(async () => {
            const result = await createAnnouncement(body, getContext().firstName);
            push({ role: 'aai', animate: true, block: result.unavailable ? needsUpdate('AAI announcements') : result.error ? { mood: 'calm', lead: 'I couldn’t send that. Try again in a moment.', source: OWNER_SRC }
              : { mood: 'win', lead: 'Sent. Members see it once in their AAI greeting.', source: 'Active until you remove it · say “show announcements”', actions: [{ label: 'Also send to the bell', run: () => handlers.adminIntent?.({ kind: 'announce', body }) }] } });
          }) },
          { label: 'Send through Administration Center too', run: once(async () => {
            const result = await createAnnouncement(body, getContext().firstName);
            if (!result.error) push({ role: 'aai', block: { mood: 'win', lead: 'Sent to AAI greetings. Now the Administration Center opens with it ready for the bell; confirm there with your PIN.', source: OWNER_SRC } });
            else push({ role: 'aai', block: result.unavailable ? needsUpdate('AAI announcements') : { mood: 'calm', lead: 'I couldn’t send it to AAI greetings, but the Administration Center will still open with it.', source: OWNER_SRC } });
            if (handlers.adminIntent?.({ kind: 'announce', body })) setTimeout(() => setOpen(false), 1200);
          }) },
          { label: 'Cancel', run: once(() => push({ role: 'aai', block: { mood: 'calm', lead: 'Not sent.', source: OWNER_SRC } })) },
        ] };
    }
    if (parsed.kind === 'announcements') {
      const result = await loadActiveAnnouncements();
      if (result.unavailable) return needsUpdate('AAI announcements');
      if (!result.rows.length) return { mood: 'idle', lead: 'No active announcements. Say “Announce: …” to send one.', source: OWNER_SRC };
      return { mood: 'idle', lead: `${result.rows.length} active ${result.rows.length === 1 ? 'announcement' : 'announcements'}:`, items: result.rows.map(row => ({ text: row.body, sub: new Date(row.created_at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }), tone: 'accent' })), source: OWNER_SRC,
        actions: result.rows.map(row => ({ label: `Remove “${row.body.length > 24 ? `${row.body.slice(0, 24)}…` : row.body}”`, run: async () => { const done = await removeAnnouncement(row.id); push({ role: 'aai', block: done.ok ? { mood: 'idle', lead: 'Removed. Members who haven’t seen it won’t get it now.', source: OWNER_SRC } : { mood: 'calm', lead: 'I couldn’t remove it. Try again.', source: OWNER_SRC } }); } })) };
    }
    if (parsed.kind === 'control') {
      const result = await loadMemberActivity();
      const matches = result.rows?.length ? findMembers(result.rows, parsed.name) : null;
      if (matches && !matches.length) return { mood: 'calm', lead: `I couldn’t find a member called ${parsed.name}.`, source: OWNER_SRC };
      if (matches && matches.length > 1) return { mood: 'idle', lead: `There are ${matches.length} members called ${parsed.name}. Which one?`, source: OWNER_SRC,
        actions: matches.slice(0, 6).map(row => ({ label: `${row.name} · ${row.email}`, run: () => push({ role: 'aai', block: startControl(parsed, row) }) })) };
      return startControl(parsed, matches?.[0] || null);
    }
    return null;
  };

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
    setShowChips(false); setMoreOpen(false);
    setBusy(true); setMood('think');
    const wait = new Promise(resolve => setTimeout(resolve, 450));
    let block = null;
    let extra = [];
    let topic = null;
    try {
      block = await ownerTool(q);
      const owned = !!block;
      if (!block) { block = await quickTool(q); if (block) topic = block.routine ? 'routine-walk' : 'quick'; }
      // Review last trade, switch account, deposit/withdraw, goals. Checked before themes so "switch to 3R" means the account.
      if (!block) { const ctx = getContext(); const more = parseMoreAction(q, ctx); if (more) { block = runMoreAction(more, ctx, { ...handlers, openPage }); topic = 'action'; } }
      const action = block ? null : parseAction(q);
      if (action) { block = runAction(action, { ...handlers, openPage }); topic = 'action'; }
      if (owned) topic = null;
      if (!block) {
        const module = await loadSkills();
        const candidates = [
          ...taught.current.map(row => ({ kind: 'taught', id: row.id, keywords: row.keywords || [], phrasings: [row.question], weight: 1.25, row })),
          ...module.AAI_SKILLS.map(skill => ({ kind: 'skill', id: skill.id, keywords: skill.keywords, phrasings: skill.phrasings, weight: 1.1, skill })),
          ...AAI_GUIDE.filter(entry => isOwner || entry.id !== 'teach-aai').map(entry => ({ kind: 'guide', id: entry.id, keywords: entry.keywords, phrasings: entry.phrasings, entry })),
        ];
        const base = getContext();
        const scope = matchWorkspace(q, base.workspaces || []);
        const hit = bestMatch(scope?.question || q, candidates) || (scope ? bestMatch(q, candidates) : null);
        topic = hit?.kind === 'skill' ? hit.skill.id : hit?.kind || null;
        if (hit?.kind === 'taught') block = { mood: 'idle', lead: hit.row.answer, source: 'From AAI' };
        else if (hit?.kind === 'skill') {
          const scoped = WORKSPACE_SKILLS.has(hit.skill.id);
          if (scope?.all && scoped) {
            block = allWorkspacesAnswer(hit.skill.id, base, { tradesToReview });
            if (!block) {
              // One answer per workspace, each labelled.
              const answers = [];
              for (const workspace of base.workspaces || []) { const ctx = { ...scopeContext(base, workspace), question: scope?.question || q }; try { answers.push({ ...(await hit.skill.run(ctx)), workspace: workspace.name, workspaceId: workspace.id }); } catch { /* skip */ } }
              block = answers.shift() || null; extra = answers;
            }
          } else {
            const ctx = { ...(scope?.workspace ? scopeContext(base, scope.workspace) : base), question: scope?.question || q };
            if (ctx.otherWorkspace && hit.skill.id === 'loss-left') block = { mood: 'calm', lead: `Loss limits are checked in the workspace you’re in. Switch to ${ctx.accountName} to see them.`, source: 'From risk guards', actions: [{ label: `Open ${ctx.accountName}`, open: 'dashboard' }] };
            else block = await hit.skill.run(ctx);
            if (block && hit.skill.id === 'today') block = withQuestions(block);
            if (block && scoped) block = { ...block, workspace: ctx.accountName, workspaceId: ctx.account?.id };
          }
        }
        else if (hit?.kind === 'guide') block = guideAnswer(hit.entry, phone);
      }
      if (!block) {
        topic = 'unanswered';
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
    extra.forEach(more => push({ role: 'aai', block: more }));
    if (topic) logAAIUse(topic);
  }, [busy, push, handlers, openPage, getContext, phone, isOwner, quickTool, ownerTool, withQuestions]); // eslint-disable-line react-hooks/exhaustive-deps

  const send = () => { stopListening(); const value = text; setText(''); ask(value); };
  const routineApi = { tick: id => handlers.routine?.tick?.([id]), finish: ({ ticked, total }) => push({ role: 'aai', animate: true, block: ticked === total ? { mood: 'win', lead: 'Routine done, have a good session.', source: 'Saved to your Start Day routine' } : { mood: 'idle', lead: `Routine saved: ${ticked} of ${total} steps ticked. Have a good session.`, source: 'Saved to your Start Day routine' } }) };
  // New chat clears only the conversation on screen; journal data and taught answers are untouched.
  greetRef.current = greet;
  listRef.current = async () => {
    const module = await loadSkills();
    const skill = module.AAI_SKILLS.find(item => item.id === 'today');
    let block = null; try { block = await skill?.run(getContext()); } catch { return; }
    block = withQuestions(block);
    if (block?.today) push({ role: 'aai', block: { ...block, todo: true } });
  };
  const reset = () => { try { window.speechSynthesis?.cancel(); } catch { /* none */ } setSpeaking(false); setConfirmNew(false); setShowChips(true); setMoreOpen(false); setMenuOpen(false); setView('chat');
    chatRef.current = { id: `c${Date.now()}`, at: Date.now() }; setCurrentChat(userId, chatRef.current.id); setFeed([]); greet(true); };
  const openChat = chat => { setMenuOpen(false); setView('chat'); chatRef.current = { id: chat.id, at: chat.at }; setCurrentChat(userId, chat.id); setFeed(chat.feed.map(entry => ({ ...entry, id: nextId++ }))); };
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
    setDrag({ startX: event.clientX, startY: event.clientY, dx: event.clientX - rect.left, dy: event.clientY - rect.top, moved: false, x: rect.left, y: rect.top, armed: !touch, touch, at: Date.now() });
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
  // Android can cancel a quick tap when the finger wobbles (it thinks a scroll is starting). A short, unmoved press that gets cancelled still counts as a tap.
  const onPointerCancel = () => {
    clearTimeout(holdTimer.current);
    if (drag && !drag.moved && !drag.held && Date.now() - (drag.at || 0) < 400) setOpen(value => !value);
    setDrag(null);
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
      const width = Math.min(392, window.innerWidth - 24), height = Math.min(640, window.innerHeight - 32);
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
  // Open sidebar: AAI fills the bottom as a wide tile (sonar + live bars, no words). Collapsed: just the robot.
  const wide = docked && !dockAt?.collapsed && (dockAt?.width || 0) >= 150;
  // Coach moments: short tips in a bubble beside AAI. They wait while the chat is open or AAI is being moved.
  const coachRun = useCoachMoments({ userId, enabled: coach, seenFromAccount: coachSeen, getContext, paused: open || !!notice || !!drag });
  const launcherStyle = drag?.moved ? { left: drag.x, top: drag.y }
    : phone ? { [pos.side === 'left' ? 'left' : 'right']: 16, ...(pos.top != null ? { top: Math.min(pos.top, window.innerHeight - 180) } : {}) }
    : docked && wide ? { left: dockAt.slotLeft, top: dockAt.top - 2, width: dockAt.width }
    : docked ? { left: dockAt.left, top: dockAt.top } : { left: Math.min(pos.x, window.innerWidth - 58), top: Math.min(pos.y, window.innerHeight - 58) };

  const launcher = <button type="button" ref={launcherRef} className={`aai-launch is-floating${docked ? ' is-docked' : ''}${wide ? ' is-wide' : ''}${waking ? ' is-hop' : ''}${settle ? ' is-settle' : ''}${phone ? ' is-phone' : ''}${drag?.moved ? ' is-dragging' : ''}${open ? ' is-open' : ''}${coachRun.current ? ' is-talking' : ''} aai-tone-${mood}`}
    style={launcherStyle} aria-label={open ? 'Close AAI' : `Open AAI${badge ? `, ${badge} things need you` : ''}`} aria-expanded={open}
    onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerCancel}>
    <span className="aai-ring" aria-hidden="true"/>
    <AAICharacter mood={open ? mood : (badge && mood === 'alert' ? 'alert' : 'idle')} size={phone ? 54 : 46}/>
    {needCount > 0 && !open && <span className="aai-badge">{needCount > 9 ? '9+' : needCount}</span>}
    {docked && <span className="aai-launch-label">AAI</span>}
    {/* Docked in the open sidebar: a slim card with AAI, its unread count and a chevron. Collapsed: AAI alone, with a tooltip. */}
    {wide && <span className="aai-dc" aria-hidden="true"><b>AAI</b><small>Your coach{needCount > 0 ? ` · ${needCount} need${needCount === 1 ? 's' : ''} you` : ''}</small></span>}
    {wide && <ChevronRight className="aai-dc-chev" size={16} strokeWidth={1.8} aria-hidden="true"/>}
    {docked && !wide && !open && <span className="aai-dock-tip" aria-hidden="true">AAI{needCount > 0 ? ` · ${needCount} need${needCount === 1 ? 's' : ''} you` : ''}</span>}
  </button>;

  const panel = <div ref={panelRef} className={`aai-panel${phone ? ' is-sheet is-full' : ''}${open ? ' is-open' : ''} aai-tone-${mood}`} role="dialog" aria-label="AAI, your journal coach" aria-hidden={!open}
    style={!phone && panelAt ? { ...panelAt, transformOrigin: origin } : undefined}>
    <header className="aai-head">
      {phone && <button type="button" className="aai-rb aai-back" aria-label="Close AAI" title="Back" onClick={() => setOpen(false)}><ArrowLeft size={18}/></button>}
      {view === 'history' ? <><button type="button" className="aai-rb" aria-label="Back to chat" title="Back" onClick={() => setView('chat')}><ArrowLeft size={17}/></button><div className="aai-title"><b>Chat history</b></div></> : <>
      <span className={`aai-head-bot${waking ? ' is-waking' : ''}`}><AAICharacter mood={busy ? 'think' : waking ? 'win' : mood} size={40}/><i className="aai-online" aria-hidden="true"/></span>
      <div className="aai-title"><b>AAI</b><small>{busy ? 'Checking your journal…' : 'Online'}</small></div></>}
      <div className="aai-tools">
        {view === 'chat' && <>{isOwner && <button type="button" className="aai-rb" title="Teach AAI" aria-label="Teach AAI" onClick={() => { setOpen(false); onOpenTeach?.(); }}><GraduationCap size={15}/></button>}
        <button type="button" className={`aai-rb aai-more-btn${menuOpen ? ' is-on' : ''}`} title="More" aria-label="More" aria-haspopup="menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(value => !value)}><MoreHorizontal size={17}/></button></>}
        {!phone && <button type="button" className="aai-rb" title="Close" aria-label="Close" onClick={() => setOpen(false)}><X size={15}/></button>}
      </div>
    </header>
    {menuOpen && <div className="aai-menu" role="menu"><button type="button" role="menuitem" onClick={reset}><MessageSquarePlus size={16}/>New chat</button><button type="button" role="menuitem" onClick={() => { setMenuOpen(false); setHistQuery(''); setView('history'); }}><History size={16}/>View history</button></div>}
    {view === 'history' ? <div className="aai-hist">
      <label className="aai-hist-search"><Search size={15} aria-hidden="true"/><input value={histQuery} onChange={event => setHistQuery(event.target.value)} placeholder="Search your chats" aria-label="Search your chats"/></label>
      {(() => { const groups = groupChats(readHistory(userId).chats, { query: histQuery }); if (!groups.length) return <p className="aai-hist-empty">{histQuery ? 'No chats match that.' : 'Your chats will show here.'}</p>;
        return groups.map(([day, list]) => <Fragment key={day}><div className="aai-hist-day">{day}</div>{list.map(chat => <button type="button" key={chat.id} className={`aai-hist-item${chat.id === chatRef.current.id ? ' is-on' : ''}`} onClick={() => openChat(chat)}><b>{chat.title}</b><small>{chat.count} {chat.count === 1 ? 'question' : 'questions'} · {new Date(chat.updated).toLocaleString(undefined, day === 'Earlier' ? { weekday: 'short', day: 'numeric', month: 'short' } : { hour: 'numeric', minute: '2-digit' })}</small></button>)}</Fragment>); })()}
    </div> : <>
    <div className="aai-feed" ref={feedRef}>
      {feed.length > 0 && <div className="aai-day">{dayLabel(feed[0].at || chatRef.current.at || Date.now())}</div>}
      {feed.map((entry, index) => {
        const next = feed[index + 1];
        const last = !next || next.role !== entry.role;
        const time = last && entry.at ? <div className={`aai-time${entry.role === 'me' ? ' is-me' : ''}`}>{clock(entry.at)}</div> : null;
        if (entry.role === 'me') return <Fragment key={entry.id}><div className="aai-me">{entry.text}</div>{time}</Fragment>;
        return <Fragment key={entry.id}><div className="aai-grp" data-first={index === 0 || feed[index - 1].role === 'me' ? '' : undefined} data-last={last ? '' : undefined} style={{ '--aai-i': index < 3 ? index : 0 }}><AAICharacter mood={entry.block.mood} size={26} still/><Block block={entry.block} onOpen={openPage} animate={entry.animate} cardStyle={cardStyle} onAsk={ask} routine={routineApi} phone={phone}/></div>{time}</Fragment>;
      })}
      {busy && <div className="aai-grp" data-first=""><AAICharacter mood="think" size={26} still/><div className="aai-bub"><span className="aai-thinking">AAI is checking your journal…</span></div></div>}
    </div>
    {(() => {
      const top = chipsFor(new Date().getHours());
      const rest = SUGGESTIONS.filter(item => !top.includes(item));
      const sent = feed.some(entry => entry.role === 'me');
      return <div className="aai-chipbar">
        {moreOpen && phone && <div className="aai-more is-grid" role="menu" aria-label="All suggestions"><i className="aai-more-grab" aria-hidden="true"/><div className="aai-more-top"><b>Ask AAI</b><button type="button" className="aai-rb" aria-label="Close suggestions" onClick={() => setMoreOpen(false)}><X size={15}/></button></div>
          <div className="aai-more-tiles">{SUGGESTIONS.map(item => { const Icon = SUGGESTION_ICONS[item.label] || Sparkles; return <button type="button" role="menuitem" key={item.label} disabled={busy} onClick={() => { setMoreOpen(false); ask(item.question); }}><i><Icon size={15} aria-hidden="true"/></i><b>{item.label}</b><small>{item.question}</small></button>; })}</div></div>}
        {moreOpen && !phone && <div className="aai-more" role="menu" aria-label="More suggestions"><span className="aai-more-ttl">Ask AAI</span>
          {(sent && !showChips ? SUGGESTIONS : rest).map(item => <button type="button" role="menuitem" key={item.label} disabled={busy} onClick={() => { setMoreOpen(false); ask(item.question); }}><b>{item.label}</b><small>{item.question}</small></button>)}</div>}
        {(!sent || showChips) && <div className="aai-chips" role="list">{top.map(item => <button type="button" role="listitem" key={item.label} className="aai-chip" title={item.question} disabled={busy} onClick={() => ask(item.question)}>{item.label}</button>)}
          <button type="button" className={`aai-chip is-more${moreOpen ? ' is-open' : ''}`} aria-expanded={moreOpen} aria-label="More suggestions" onClick={() => setMoreOpen(value => !value)}>More<ChevronUp size={12} aria-hidden="true"/></button></div>}
      </div>;
    })()}
    {listening && <div className="aai-listening" role="status"><i aria-hidden="true"/>Listening…<small>{MIC_LANG_NAME} · tap the mic to stop</small></div>}
    {!listening && micError && <div className="aai-mic-note" role="status"><AlertCircle size={14} aria-hidden="true"/>{micError}</div>}
    <form className="aai-ask" onSubmit={event => { event.preventDefault(); send(); }}>
      <span className="aai-pill"><button type="button" className={`aai-spark${moreOpen || (showChips && feed.some(entry => entry.role === 'me')) ? ' is-on' : ''}`} aria-label="Suggestions" title="Suggestions" onClick={() => { if (phone) { setMoreOpen(value => !value); return; } if (feed.some(entry => entry.role === 'me')) { setShowChips(value => !value); setMoreOpen(false); } else setMoreOpen(value => !value); }}><Sparkles size={15} aria-hidden="true"/></button>
      <input ref={inputRef} value={text} onChange={event => setText(event.target.value)} placeholder="Message AAI" aria-label="Ask AAI" maxLength={300} enterKeyHint="send"/>
      {SpeechInput && <button type="button" className={`aai-mic${listening ? ' is-on' : ''}`} aria-label={listening ? 'Stop listening' : 'Talk to AAI'} aria-pressed={listening} title={listening ? 'Stop listening' : 'Talk'} onClick={toggleListening}><Mic size={15}/></button>}</span>
      <button type="submit" className="aai-send" aria-label="Send" disabled={!text.trim() || busy}><ArrowUp size={16}/></button>
    </form>
    </>}
  </div>;

  const floatingRoot = rootEl || document.body;
  return <>
    {(phone || docked || !pos.docked || drag?.moved || !dockTarget) && createPortal(launcher, floatingRoot)}
    {alertNote && !open && createPortal(<button type="button" className={`aai-notice is-alert${phone ? ' is-phone' : ''}`} style={launcherRef.current ? (() => { const rect = launcherRef.current.getBoundingClientRect(); return phone ? { right: 16, bottom: window.innerHeight - rect.top + 10 } : { left: rect.right + 12, top: rect.top + 6 }; })() : undefined} onClick={() => { setAlertNote(null); setOpen(true); }}><b>{alertNote}</b><small>Tap to open AAI</small></button>, floatingRoot)}
    {notice && !open && isOwner && createPortal(<button type="button" className={`aai-notice${phone ? ' is-phone' : ''}`} style={launcherRef.current ? (() => { const rect = launcherRef.current.getBoundingClientRect(); return phone ? { right: 16, bottom: window.innerHeight - rect.top + 10 } : { left: rect.right + 12, top: rect.top + 6 }; })() : undefined} onClick={() => { setNotice(''); onOpenTeach?.(); }}><b>{notice}</b><small>Only you can see this · Open Teach AAI</small></button>, floatingRoot)}
    {createPortal(panel, floatingRoot)}
    {coachRun.current && <AAIMomentBubble key={coachRun.current.key} moment={coachRun.current} launcherRef={launcherRef} phone={phone} rootEl={floatingRoot} onOpen={openPage} onDone={coachRun.done}/>}
  </>;
}
