import { useEffect, useMemo, useState } from 'react';
import { Lock, Pencil, Search, Trash2, X } from 'lucide-react';
import AAICharacter from './AAICharacter.jsx';
import { AAI_GUIDE } from './aaiGuide.js';
import { bestMatch, normalise } from './aaiMatcher.js';
import { cleanKeywords, deleteTaughtAnswer, dismissQuestion, loadTaughtAnswers, loadWaitingQuestions, saveTaughtAnswer } from './aaiTeachStore.js';
import './teachAai.css';

// Settings → Teach AAI. Owners answer the questions AAI couldn't, or add answers before anyone asks.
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
    {value.map(word => <span className="tai-tag" key={word}>{word}{!readOnly && <button type="button" aria-label={`Remove ${word}`} onClick={() => onChange(value.filter(item => item !== word))}><X size={11}/></button>}</span>)}
    {!readOnly && <input value={draft} onChange={event => setDraft(event.target.value)} placeholder={value.length ? 'Add another word' : 'Type a word and press Enter'}
      onKeyDown={event => { if (event.key === 'Enter' || event.key === ',') { event.preventDefault(); if (draft.trim()) add(); } else if (event.key === 'Backspace' && !draft && value.length) onChange(value.slice(0, -1)); }} onBlur={() => draft.trim() && add()}/>}
  </div>;
}

function AnswerForm({ initial, onSave, onCancel, saveLabel = 'Save answer', askQuestion = false }) {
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
  return <div className="tai-form">
    {askQuestion && <label className="tai-field"><span>Question</span><input value={question} onChange={event => setQuestion(event.target.value)} placeholder="e.g. What time does London open?" maxLength={300}/></label>}
    <label className="tai-field"><span>Answer</span><textarea rows={2} value={answer} onChange={event => setAnswer(event.target.value)} placeholder="Write the answer the way AAI should say it" maxLength={4000}/></label>
    <div className="tai-field"><span>Trigger words</span><Tags value={keywords} onChange={setKeywords}/></div>
    {error && <p className="tai-error" role="alert">{error}</p>}
    <div className="tai-acts"><button type="button" className="tai-btn" disabled={busy || !answer.trim() || question.trim().length < 3} onClick={save}>{busy ? 'Saving…' : saveLabel}</button>{onCancel && <button type="button" className="tai-btn is-ghost" onClick={onCancel}>Cancel</button>}</div>
  </div>;
}

export default function TeachAAIPage({ isOwner }) {
  const [taught, setTaught] = useState([]), [waiting, setWaiting] = useState([]);
  const [loading, setLoading] = useState(true), [unavailable, setUnavailable] = useState(false);
  const [openId, setOpenId] = useState(null), [editId, setEditId] = useState(null);
  const [newKey, setNewKey] = useState(0), [flash, setFlash] = useState('');
  const [search, setSearch] = useState(''), [test, setTest] = useState(''), [skills, setSkills] = useState([]);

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
    setTaught(list => [saved.row, ...list]); setNewKey(key => key + 1); setFlash('Saved. AAI knows this now.');
    return saved;
  };
  const edit = row => async fields => {
    const saved = await saveTaughtAnswer({ ...fields, id: row.id });
    if (saved.error) return saved;
    setTaught(list => list.map(item => item.id === row.id ? saved.row : item)); setEditId(null); setFlash('Answer updated.');
    return saved;
  };
  const remove = async row => { const done = await deleteTaughtAnswer(row.id); if (!done.error) setTaught(list => list.filter(item => item.id !== row.id)); else setFlash(done.error); };
  const dismiss = async question => { const done = await dismissQuestion(question.id); if (!done.error) setWaiting(list => list.filter(item => item.id !== question.id)); };

  return <div className="tai">
    <header className="tai-head">
      <AAICharacter mood={flash ? 'win' : waiting.length ? 'alert' : 'idle'} size={64}/>
      <div><h1>Teach AAI</h1><p>When AAI can’t answer, the question lands here. Type the answer and a few trigger words, and AAI uses it for every member from then on.</p></div>
    </header>
    {flash && <div className="tai-flash" role="status">{flash}</div>}
    {unavailable && <div className="tai-note"><Lock size={16}/><span>Teach AAI is waiting for its database update. Until it’s applied, AAI still answers from the guide and your journal data.</span></div>}
    {!isOwner && <div className="tai-note"><Lock size={16}/><span>Only Owners can teach AAI. You can read every answer below.</span></div>}

    <div className="tai-kpis">
      {isOwner && <div className="tai-kpi is-warn"><span>Waiting for an answer</span><strong>{loading ? '…' : waiting.length}</strong></div>}
      <div className="tai-kpi"><span>Taught answers</span><strong>{loading ? '…' : taught.length}</strong></div>
      <div className="tai-kpi"><span>Built-in guide</span><strong>{AAI_GUIDE.length} pages</strong></div>
    </div>

    {isOwner && <section className="tai-panel">
      <h3>Waiting for an answer <em>{waiting.length}</em></h3>
      <p>Questions AAI couldn’t answer, newest first.</p>
      {!loading && !waiting.length && <p className="tai-empty">Nothing waiting. AAI has answered everything it’s been asked.</p>}
      {waiting.map(question => <div className={`tai-q${openId === question.id ? ' is-open' : ''}`} key={question.id}>
        <div className="tai-qtop"><div><b>“{question.question}”</b><small>Asked {ago(question.created_at)}</small></div>
          <div className="tai-qacts"><button type="button" className="tai-btn" onClick={() => setOpenId(openId === question.id ? null : question.id)}>{openId === question.id ? 'Close' : 'Teach'}</button><button type="button" className="tai-btn is-ghost" onClick={() => dismiss(question)}>Dismiss</button></div></div>
        {openId === question.id && <AnswerForm initial={{ question: question.question }} onSave={teach(question)}/>}
      </div>)}
    </section>}

    {isOwner && <section className="tai-panel">
      <h3>Add a question before anyone asks</h3>
      <AnswerForm key={newKey} initial={{}} askQuestion onSave={addNew}/>
    </section>}

    <section className="tai-panel">
      <div className="tai-ph"><h3>Taught answers</h3><label className="tai-search"><Search size={14}/><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search answers"/></label></div>
      {!loading && !shown.length && <p className="tai-empty">{taught.length ? 'No answers match your search.' : 'No taught answers yet.'}</p>}
      {shown.map(row => <div className="tai-q" key={row.id}>
        {editId === row.id ? <AnswerForm initial={row} askQuestion saveLabel="Save changes" onSave={edit(row)} onCancel={() => setEditId(null)}/> : <>
          <div className="tai-qtop"><div><b>{row.question}</b></div>{isOwner && <div className="tai-qacts"><button type="button" className="tai-rb" aria-label="Edit answer" onClick={() => setEditId(row.id)}><Pencil size={13}/></button><button type="button" className="tai-rb" aria-label="Delete answer" onClick={() => remove(row)}><Trash2 size={13}/></button></div>}</div>
          <p className="tai-ans">{row.answer}</p>
          {row.keywords?.length > 0 && <Tags value={row.keywords} readOnly onChange={() => {}}/>}
        </>}
      </div>)}
    </section>

    <section className="tai-panel">
      <h3>Test AAI</h3>
      <p>Type a question to see which answer AAI would use.</p>
      <input className="tai-line" value={test} onChange={event => setTest(event.target.value)} placeholder="e.g. where do I set my risk?"/>
      <p className="tai-match">{!match ? 'AAI will show its match here.' : match.kind === 'taught' ? <>Taught answer: <b>{match.label}</b></> : match.kind === 'skill' ? <>Answers from your data: <b>{match.label}</b></> : match.kind === 'guide' ? <>Journal guide: <b>{match.label}</b></> : <><b>No match yet.</b> AAI would save this question to the waiting list.</>}</p>
    </section>
  </div>;
}
