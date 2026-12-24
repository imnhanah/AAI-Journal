import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowUp, Check, Lock, Pencil, Plus, Search, SendHorizontal, Trash2, X } from 'lucide-react';
import { MOBILE_MEDIA } from '../mobileNavigation.js';
import AAICharacter from './AAICharacter.jsx';
import { AAI_GUIDE } from './aaiGuide.js';
import { bestMatch, normalise } from './aaiMatcher.js';
import { cleanKeywords, deleteTaughtAnswer, dismissQuestion, loadTaughtAnswers, loadWaitingQuestions, saveTaughtAnswer } from './aaiTeachStore.js';
import './teachAai.css';

// Settings → Teach AAI, laid out as threads: a member's question on the left, AAI's reply on the right.
// Owners answer the questions AAI couldn't, or add answers before anyone asks.
// Members can read every taught answer but can't change them (the database enforces this too).
const ago = iso => {
  const minutes = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000));
  if (!Number.isFinite(minutes)) return '';
  if (minutes < 60) return minutes <= 1 ? 'just now' : `${minutes} minutes ago`;
  const hours = Math.round(minutes / 60); if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  const days = Math.round(hours / 24); return days === 1 ? 'yesterday' : `${days} days ago`;
};
const suggestWords = question => cleanKeywords(normalise(question).split(' ').filter(word => word.length > 4 && !['which', 'where', 'there', 'about', 'should', 'would', 'could'].includes(word)).slice(0, 3));

function Tags({ value, onChange, readOnly }) {
  const [draft, setDraft] = useState('');
  const add = () => { const next = cleanKeywords([...value, ...draft.split(',')]); onChange(next); setDraft(''); };
  return <div className="tai-tags">
    {value.map(word => <span className="tai-tag" key={word}>{word}{!readOnly && <button type="button" aria-label={`Remove ${word}`} onClick={() => onChange(value.filter(item => item !== word))}><X size={10}/></button>}</span>)}
    {!readOnly && <input value={draft} onChange={event => setDraft(event.target.value)} placeholder={value.length ? 'Add a word' : 'Trigger words: type one and press Enter'} aria-label="Trigger words"
      onKeyDown={event => { if (event.key === 'Enter' || event.key === ',') { event.preventDefault(); if (draft.trim()) add(); } else if (event.key === 'Backspace' && !draft && value.length) onChange(value.slice(0, -1)); }} onBlur={() => draft.trim() && add()}/>}
  </div>;
}

const Member = () => <span className="tai-av" aria-hidden="true">M</span>;
const Bot = ({ mood = 'idle', size = 30 }) => <span className="tai-bot" aria-hidden="true"><AAICharacter mood={mood} size={size} still/></span>;

// AAI's reply bubble, as an editor: the answer, its trigger words, and the thread's buttons.
function ReplyForm({ initial, onSave, onCancel, onDismiss, saveLabel = 'Teach AAI', askQuestion = false }) {
  const [question, setQuestion] = useState(initial.question || '');
  const [answer, setAnswer] = useState(initial.answer || '');
  const [keywords, setKeywords] = useState(initial.keywords || suggestWords(initial.question || ''));
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const save = async () => {
    setBusy(true); setError('');
    const result = await onSave({ question, answer, keywords });
    setBusy(false);
    if (result?.error) setError(result.unavailable ? 'Teach AAI isn’t switched on yet. The database update needs to be applied first.' : result.error);
  };
  const ready = !busy && answer.trim() && question.trim().length >= 3;
  return <>
    {askQuestion && <div className="tai-row is-q"><Member/><div className="tai-qb is-edit"><input value={question} onChange={event => setQuestion(event.target.value)} placeholder="The question, e.g. What time does London open?" maxLength={300} aria-label="Question" autoFocus={!initial.question}/></div></div>}
    <div className="tai-row is-a"><div className="tai-ed">
      <textarea rows={2} value={answer} onChange={event => setAnswer(event.target.value)} placeholder="Reply as AAI…" maxLength={4000} aria-label="Answer" autoFocus={!askQuestion}/>
      <Tags value={keywords} onChange={setKeywords}/>
      {error && <p className="tai-error" role="alert">{error}</p>}
      <div className="tai-acts">{onDismiss && <button type="button" className="tai-btn is-ghost" onClick={onDismiss}>Dismiss</button>}{onCancel && <button type="button" className="tai-btn is-ghost" onClick={onCancel}>Cancel</button>}<button type="button" className="tai-btn is-pri" disabled={!ready} onClick={save}>{busy ? 'Saving…' : saveLabel}</button></div>
    </div><Bot/></div>
  </>;
}

export default function TeachAAIPage({ isOwner, onBack = null }) {
  const [phone, setPhone] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.(MOBILE_MEDIA).matches);
  useEffect(() => { const media = window.matchMedia?.(MOBILE_MEDIA); if (!media) return undefined; const change = () => setPhone(media.matches); media.addEventListener('change', change); return () => media.removeEventListener('change', change); }, []);
  const [taught, setTaught] = useState([]), [waiting, setWaiting] = useState([]);
  const [loading, setLoading] = useState(true), [unavailable, setUnavailable] = useState(false);
  const [openId, setOpenId] = useState(null), [editId, setEditId] = useState(null);
  const [newKey, setNewKey] = useState(0), [flash, setFlash] = useState(''), [asking, setAsking] = useState(false);
  const [search, setSearch] = useState(''), [test, setTest] = useState(''), [skills, setSkills] = useState([]);
  const [tab, setTab] = useState(isOwner ? 'waiting' : 'taught');

  useEffect(() => {
    let alive = true;
    Promise.all([loadTaughtAnswers(), isOwner ? loadWaitingQuestions() : Promise.resolve({ rows: [] })]).then(([answers, questions]) => {
      if (!alive) return;
      setTaught(answers.rows || []); setWaiting(questions.rows || []);
      setUnavailable(!!(answers.unavailable || questions.unavailable)); setLoading(false);
    });
    import('./aaiSkills.js').then(module => alive && setSkills(module.AAI_SKILLS)).catch(() => {});
    return () => { alive = false; };
  }, [isOwner]);
  useEffect(() => { if (!flash) return undefined; const timer = setTimeout(() => setFlash(''), 2600); return () => clearTimeout(timer); }, [flash]);

  const shown = useMemo(() => { const q = normalise(search); return q ? taught.filter(row => normalise(`${row.question} ${row.answer} ${(row.keywords || []).join(' ')}`).includes(q)) : taught; }, [taught, search]);
  const match = useMemo(() => {
    if (!test.trim()) return null;
    const candidates = [
      ...taught.map(row => ({ kind: 'taught', id: row.id, keywords: row.keywords || [], phrasings: [row.question], weight: 1.25, label: row.question })),
      ...skills.map(skill => ({ kind: 'skill', id: skill.id, keywords: skill.keywords, phrasings: skill.phrasings, weight: 1.1, label: skill.phrasings[0] })),
      ...AAI_GUIDE.map(entry => ({ kind: 'guide', id: entry.id, keywords: entry.keywords, phrasings: entry.phrasings, label: entry.title })),
    ];
    return bestMatch(test, candidates) || { kind: 'none' };
  }, [test, taught, skills]);

  const teach = question => async fields => {
    const saved = await saveTaughtAnswer({ ...fields, question: fields.question || question.question });
    if (saved.error) return saved;
    await dismissQuestion(question.id);
    setTaught(list => [saved.row, ...list]); setWaiting(list => list.filter(item => item.id !== question.id)); setOpenId(null);
    setFlash('Saved. AAI will use this answer for every member.');
    return saved;
  };
  const addNew = async fields => {
    const saved = await saveTaughtAnswer(fields);
    if (saved.error) return saved;
    setTaught(list => [saved.row, ...list]); setNewKey(key => key + 1); setAsking(false); setFlash('Saved. AAI knows this now.');
    return saved;
  };
  const edit = row => async fields => {
    const saved = await saveTaughtAnswer({ ...fields, id: row.id });
    if (saved.error) return saved;
    setTaught(list => list.map(item => item.id === row.id ? saved.row : item)); setEditId(null); setFlash('Answer updated.');
    return saved;
  };
  const remove = async row => { const done = await deleteTaughtAnswer(row.id); if (!done.error) setTaught(list => list.filter(item => item.id !== row.id)); else setFlash(done.error); };
  const dismiss = async question => { const done = await dismissQuestion(question.id); if (!done.error) { setWaiting(list => list.filter(item => item.id !== question.id)); if (openId === question.id) setOpenId(null); } };

  if (phone) return <PhoneTeach isOwner={isOwner} onBack={onBack} loading={loading} unavailable={unavailable} taught={taught} waiting={waiting} skills={skills} flash={flash}
    onTeach={(question, fields) => teach(question)(fields)} onAdd={addNew} onEdit={(row, fields) => edit(row)(fields)} onRemove={remove} onDismiss={dismiss}/>;

  const tabs = [...(isOwner ? [['waiting', 'Waiting', waiting.length, 'is-warn']] : []), ['taught', 'Taught', taught.length, ''], ['test', 'Test', null, '']];
  const answerSource = !match ? null : match.kind === 'taught' ? <>I’d use your taught answer: <b>{match.label}</b></> : match.kind === 'skill' ? <>I’d answer from your journal data: <b>{match.label}</b></> : match.kind === 'guide' ? <>I’d answer from the journal guide: <b>{match.label}</b></> : <>I don’t know this yet. I’d save it to your waiting list.</>;

  return <div className="tai">
    <header className="tai-hero">
      {onBack && <button type="button" className="tai-back" aria-label="Back to Settings" title="Back to Settings" onClick={onBack}><ArrowLeft size={17}/></button>}
      <span className="tai-hero-bot"><AAICharacter mood={flash ? 'win' : waiting.length ? 'alert' : 'idle'} size={54}/></span>
      <div className="tai-hero-copy"><h1>Teach AAI</h1><p>Reply to what members asked. Your reply becomes AAI’s answer for everyone.</p>
        <small>{AAI_GUIDE.length} guide pages built in</small></div>
      <div className="tai-tabs" role="tablist" aria-label="Teach AAI">{tabs.map(([id, label, count, tone]) => <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? 'is-on' : ''} onClick={() => setTab(id)}>{label}{count !== null && <em className={tone}>{loading ? '…' : count}</em>}</button>)}</div>
    </header>
    {flash && <div className="tai-flash" role="status"><Check size={14}/>{flash}</div>}
    {unavailable && <div className="tai-note"><Lock size={15}/><span>Teach AAI is waiting for its database update. Until it’s applied, AAI still answers from the guide and your journal data.</span></div>}
    {!isOwner && <div className="tai-note"><Lock size={15}/><span>Only Owners can teach AAI. You can read every answer below.</span></div>}

    <div className="tai-col">
      {tab === 'waiting' && isOwner && <>
        {!loading && !waiting.length && <div className="tai-empty"><Bot mood="win" size={34}/><span>Nothing waiting. AAI has answered everything it’s been asked.</span></div>}
        {waiting.map(question => <article className="tai-th" key={question.id}>
          <div className="tai-row is-q"><Member/><div><div className="tai-qb">{question.question}</div><small className="tai-meta">A member · {ago(question.created_at)}</small></div></div>
          {openId === question.id
            ? <ReplyForm initial={{ question: question.question }} onSave={teach(question)} onDismiss={() => dismiss(question)} onCancel={() => setOpenId(null)}/>
            : <div className="tai-acts"><button type="button" className="tai-btn is-ghost" onClick={() => dismiss(question)}>Dismiss</button><button type="button" className="tai-btn" onClick={() => setOpenId(question.id)}>Reply as AAI</button></div>}
        </article>)}
        {!loading && taught.length > 0 && <p className="tai-tiny"><span><Check size={11} strokeWidth={3}/></span>Answered threads move to Taught, where you can edit them.</p>}
        {asking ? <article className="tai-th is-new"><ReplyForm key={newKey} initial={{}} askQuestion saveLabel="Teach AAI" onSave={addNew} onCancel={() => setAsking(false)}/></article>
          : <button type="button" className="tai-ask" onClick={() => setAsking(true)}><span className="tai-ask-i"><Plus size={15}/></span><span>Ask your own question for AAI to learn…</span><span className="tai-send" aria-hidden="true"><SendHorizontal size={15}/></span></button>}
      </>}

      {tab === 'taught' && <>
        <label className="tai-search"><Search size={14}/><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search taught answers"/></label>
        {!loading && !shown.length && <div className="tai-empty"><Bot size={34}/><span>{taught.length ? 'No answers match your search.' : 'No taught answers yet. Reply to a waiting question and it shows here.'}</span></div>}
        {shown.map(row => <article className="tai-th" key={row.id}>
          {editId === row.id ? <ReplyForm initial={row} askQuestion saveLabel="Save changes" onSave={edit(row)} onCancel={() => setEditId(null)}/> : <>
            <div className="tai-row is-q"><Member/><div className="tai-qb">{row.question}</div></div>
            <div className="tai-row is-a"><div className="tai-ab"><p>{row.answer}</p>{row.keywords?.length > 0 && <Tags value={row.keywords} readOnly onChange={() => {}}/>}</div><Bot/></div>
            {isOwner && <div className="tai-acts"><button type="button" className="tai-rb" aria-label="Edit answer" title="Edit" onClick={() => setEditId(row.id)}><Pencil size={13}/></button><button type="button" className="tai-rb is-red" aria-label="Delete answer" title="Delete" onClick={() => remove(row)}><Trash2 size={13}/></button></div>}
          </>}
        </article>)}
      </>}

      {tab === 'test' && <article className="tai-th is-test">
        <p className="tai-meta tai-center">Ask something the way a member would. AAI shows which answer it would use.</p>
        {test.trim() && <div className="tai-row is-me"><div className="tai-ab is-me">{test}</div></div>}
        {test.trim() && <div className="tai-row is-q"><Bot/><div className="tai-qb">{answerSource}</div></div>}
        <label className="tai-ask is-input"><input value={test} onChange={event => setTest(event.target.value)} placeholder="e.g. where do I set my risk?" aria-label="Test question"/><span className="tai-send" aria-hidden="true"><SendHorizontal size={15}/></span></label>
      </article>}
    </div>
  </div>;
}

// ── Phone: Teach AAI as a texting app ─────────────────────────────────────────────
// Chats list (Test AAI pinned, then every question), and a chat screen where you reply as AAI.
const shortDay = iso => { const ms = Date.parse(iso || ''); if (!Number.isFinite(ms)) return ''; const days = Math.floor((Date.now() - ms) / 864e5); const d = new Date(ms); return days < 1 ? d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }) : days < 7 ? d.toLocaleDateString(undefined, { weekday: 'short' }) : d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }); };
const sourceLine = match => !match ? null : match.kind === 'taught' ? <>I’d use your taught answer: <b>{match.label}</b></> : match.kind === 'skill' ? <>I’d answer from your journal data: <b>{match.label}</b></> : match.kind === 'guide' ? <>I’d answer from the journal guide: <b>{match.label}</b></> : <>I don’t know this yet. I’d save it to your waiting list.</>;

// The message box at the bottom of a chat: trigger words above it, the reply, a round send button.
function Composer({ question = '', initial = '', initialWords = null, placeholder = 'Reply as AAI…', words = true, onSend, sendLabel = 'Teach AAI', liveTest = null, onType = null }) {
  const [text, setText] = useState(initial);
  const [keywords, setKeywords] = useState(initialWords || suggestWords(question));
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const ready = !busy && !!text.trim() && (!words || question.trim().length >= 3);
  const send = async () => {
    if (!ready) return;
    setBusy(true); setError('');
    const result = await onSend({ answer: text, keywords });
    setBusy(false);
    if (result?.error) setError(result.unavailable ? 'Teach AAI isn’t switched on yet.' : result.error);
  };
  return <div className="taip-comp">
    {words && <div className="taip-words"><span>Trigger words</span><Tags value={keywords} onChange={setKeywords}/></div>}
    {error && <p className="tai-error" role="alert">{error}</p>}
    <div className="taip-inrow">
      <textarea rows={1} value={text} placeholder={placeholder} aria-label={placeholder} onChange={event => { setText(event.target.value); onType?.(event.target.value); }}/>
      <button type="button" className="taip-send" aria-label={sendLabel} disabled={!ready && words} onClick={words ? send : undefined}><ArrowUp size={18} strokeWidth={2.4}/></button>
    </div>
    {liveTest}
  </div>;
}

function PhoneTeach({ isOwner, onBack, loading, unavailable, taught, waiting, skills, flash, onTeach, onAdd, onEdit, onRemove, onDismiss }) {
  const [filter, setFilter] = useState(isOwner ? 'all' : 'taught');
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(null); // { kind: 'waiting' | 'taught' | 'test' | 'new', id }
  const [editing, setEditing] = useState(false);
  const [draftQuestion, setDraftQuestion] = useState('');
  const [test, setTest] = useState('');
  const chatRef = useRef(null);

  useLayoutEffect(() => {
    const chat = chatRef.current;
    if (!chat) return undefined;
    const viewport = window.visualViewport;

    const fit = () => {
      const visibleBottom = viewport ? viewport.offsetTop + viewport.height : window.innerHeight;
      const height = Math.max(0, Math.floor(visibleBottom - chat.getBoundingClientRect().top - 10));
      chat.style.setProperty('--taip-chat-height', height + 'px');
    };

    fit();
    window.addEventListener('resize', fit);
    viewport?.addEventListener('resize', fit);
    viewport?.addEventListener('scroll', fit);
    return () => {
      window.removeEventListener('resize', fit);
      viewport?.removeEventListener('resize', fit);
      viewport?.removeEventListener('scroll', fit);
    };
  }, [open]);

  const q = normalise(search);
  const hit = text => !q || normalise(text).includes(q);
  const rows = [
    ...(isOwner && filter !== 'taught' ? waiting.filter(item => hit(item.question)).map(item => ({ kind: 'waiting', id: item.id, title: 'A member', line: item.question, when: item.created_at })) : []),
    ...(filter !== 'waiting' ? taught.filter(row => hit(`${row.question} ${row.answer}`)).map(row => ({ kind: 'taught', id: row.id, title: row.question, line: `You: ${row.answer}`, when: row.updated_at || row.created_at })) : []),
  ];
  const match = useMemo(() => {
    if (!test.trim()) return null;
    const candidates = [
      ...taught.map(row => ({ kind: 'taught', id: row.id, keywords: row.keywords || [], phrasings: [row.question], weight: 1.25, label: row.question })),
      ...skills.map(skill => ({ kind: 'skill', id: skill.id, keywords: skill.keywords, phrasings: skill.phrasings, weight: 1.1, label: skill.phrasings[0] })),
      ...AAI_GUIDE.map(entry => ({ kind: 'guide', id: entry.id, keywords: entry.keywords, phrasings: entry.phrasings, label: entry.title })),
    ];
    return bestMatch(test, candidates) || { kind: 'none' };
  }, [test, taught, skills]);
  const close = () => { setOpen(null); setEditing(false); setDraftQuestion(''); setTest(''); };

  const question = open?.kind === 'waiting' ? waiting.find(item => item.id === open.id) : null;
  const row = open?.kind === 'taught' ? taught.find(item => item.id === open.id) : null;

  if (open && (question || row || open.kind === 'test' || open.kind === 'new')) {
    const head = open.kind === 'test' ? <><span className="taip-bot"><AAICharacter mood="idle" size={30} still/></span><div><b>Test AAI</b><small>See which answer AAI would use</small></div></>
      : open.kind === 'new' ? <><span className="taip-av is-new"><Plus size={16}/></span><div><b>New question</b><small>Teach AAI before anyone asks</small></div></>
      : question ? <><span className="taip-av is-q">M</span><div><b>A member</b><small className="is-warn">Waiting for AAI’s answer</small></div></>
      : <><span className="taip-av is-ok"><Check size={16} strokeWidth={3}/></span><div><b>{row.question}</b><small className="is-ok">Taught · every member gets this</small></div></>;
    const tools = question ? <button type="button" className="taip-hbtn" onClick={async () => { await onDismiss(question); close(); }}>Dismiss</button>
      : row && isOwner ? <><button type="button" className="taip-hbtn" onClick={() => setEditing(value => !value)}>{editing ? 'Cancel' : 'Edit'}</button><button type="button" className="taip-hicon" aria-label="Delete answer" onClick={async () => { await onRemove(row); close(); }}><Trash2 size={15}/></button></> : null;
    return <div className="taip is-chat" ref={chatRef}>
      <header className="taip-ch"><button type="button" className="taip-back" aria-label="Back to chats" onClick={close}><ArrowLeft size={18}/></button>{head}<span className="taip-tools">{tools}</span></header>
      <div className="taip-feed">
        {question && <><span className="taip-day">{shortDay(question.created_at)}</span><div className="taip-b is-in">{question.question}</div><span className="taip-sys"><AAICharacter mood="calm" size={18} still/>AAI didn’t know this yet</span></>}
        {row && <><div className="taip-b is-in">{row.question}</div><div className="taip-b is-out">{row.answer}</div>
          {row.keywords?.length > 0 && <div className="taip-kw">{row.keywords.map(word => <span key={word}>{word}</span>)}</div>}<span className="taip-tm">Taught ✓</span></>}
        {open.kind === 'new' && <div className="taip-b is-in is-edit"><input value={draftQuestion} autoFocus placeholder="Type the question a member might ask…" aria-label="Question" maxLength={300} onChange={event => setDraftQuestion(event.target.value)}/></div>}
        {open.kind === 'test' && <>
          <span className="taip-sys">Ask something the way a member would</span>
          {test.trim() && <div className="taip-b is-out">{test}</div>}
          {test.trim() && <div className="taip-b is-in">{sourceLine(match)}</div>}
        </>}
        {flash && <span className="taip-sys is-ok"><Check size={13}/>{flash}</span>}
      </div>
      {open.kind === 'test' ? <Composer words={false} placeholder="Ask AAI something…" onType={setTest} onSend={() => {}}/>
        : question && isOwner ? <Composer key={question.id} question={question.question} onSend={async fields => { const done = await onTeach(question, fields); if (!done?.error) setOpen({ kind: 'taught', id: done.row?.id }); return done; }}
          liveTest={null}/>
        : open.kind === 'new' ? <Composer key="new" question={draftQuestion} onSend={async fields => { const done = await onAdd({ ...fields, question: draftQuestion }); if (!done?.error) setOpen({ kind: 'taught', id: done.row?.id }); return done; }}/>
        : row && editing ? <Composer key={`edit-${row.id}`} question={row.question} initial={row.answer} initialWords={row.keywords || []} sendLabel="Save changes" onSend={async fields => { const done = await onEdit(row, { ...fields, question: row.question }); if (!done?.error) setEditing(false); return done; }}/>
        : null}
    </div>;
  }

  const tabs = [['all', 'All', null], ...(isOwner ? [['waiting', 'Waiting', waiting.length]] : []), ['taught', 'Taught', null]];
  return <div className="taip">
    {unavailable && <div className="tai-note"><Lock size={15}/><span>Teach AAI is waiting for its database update.</span></div>}
    {!isOwner && <div className="tai-note"><Lock size={15}/><span>Only Owners can teach AAI. You can read every answer.</span></div>}
    <div className="taip-search-row">
      {onBack && <button type="button" className="taip-back" aria-label="Back to Settings" onClick={onBack}><ArrowLeft size={18}/></button>}
      <label className="taip-search"><Search size={15}/><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search chats"/></label>
    </div>
    <div className="taip-tabs" role="tablist" aria-label="Chats">{tabs.map(([id, label, count]) => <button key={id} type="button" role="tab" aria-selected={filter === id} className={filter === id ? 'is-on' : ''} onClick={() => setFilter(id)}>{label}{count ? <em>{count}</em> : null}</button>)}</div>
    {flash && <span className="taip-sys is-ok"><Check size={13}/>{flash}</span>}
    <div className="taip-list">
      <button type="button" className="taip-cv" onClick={() => setOpen({ kind: 'test' })}><span className="taip-bot is-lg"><AAICharacter mood="idle" size={40} still/></span><span className="taip-t"><b>Test AAI</b><small>Ask anything, see which answer AAI uses</small></span><span className="taip-m"><em className="taip-pin">Pinned</em></span></button>
      {rows.map(item => <button type="button" key={`${item.kind}:${item.id}`} className="taip-cv" onClick={() => setOpen({ kind: item.kind, id: item.id })}>
        <span className={`taip-av is-lg ${item.kind === 'waiting' ? 'is-q' : 'is-ok'}`}>{item.kind === 'waiting' ? 'M' : <Check size={18} strokeWidth={3}/>}</span>
        <span className="taip-t"><b>{item.title}</b><small>{item.line}</small></span>
        <span className="taip-m">{shortDay(item.when)}{item.kind === 'waiting' && <i className="taip-dot">1</i>}</span>
      </button>)}
      {!loading && !rows.length && <p className="taip-empty">{search ? 'No chats match your search.' : filter === 'waiting' ? 'Nothing waiting. AAI has answered everything.' : 'No taught answers yet.'}</p>}
    </div>
    {isOwner && <button type="button" className="taip-fab" aria-label="New question" onClick={() => setOpen({ kind: 'new' })}><Pencil size={21}/></button>}
  </div>;
}
