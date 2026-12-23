import { useEffect, useRef, useState } from 'react';
import AAICharacter from './AAICharacter.jsx';
import { draftReflection } from './aaiReflection.js';
import './aaiReflect.css';

// "Draft with AAI" at the top of a review's Reflection section. It only fills the boxes;
// the member edits them and presses Save review. Text they already wrote is never replaced without asking.
export default function AAIReflectDraft({ kind, fields, analyse, val, fill, onDrafted, money, readOnly = false }) {
  const [busy, setBusy] = useState(false);
  const [ask, setAsk] = useState(false);
  const [note, setNote] = useState('');
  const box = useRef(null);
  useEffect(() => {
    if (!ask) return undefined;
    const onDown = event => { if (!box.current?.contains(event.target)) setAsk(false); };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [ask]);
  if (readOnly || !fields?.length) return null;

  const run = mode => {
    setAsk(false); setBusy(true);
    setTimeout(() => {
      let result = { drafts: {}, nudge: '', empty: [] };
      try { result = draftReflection({ kind, fields, analysis: analyse(), money }); } catch { /* nothing to draft */ }
      const keys = Object.keys(result.drafts);
      keys.forEach(key => {
        const mine = String(val(key) || '').trim();
        fill(key, mode === 'add' && mine ? `${mine}\n\n${result.drafts[key]}` : result.drafts[key]);
      });
      onDrafted?.(keys);
      setNote(!keys.length ? 'There’s nothing in this period for AAI to draft from yet.' : result.nudge);
      setBusy(false);
    }, 450);
  };
  const start = () => {
    if (busy) return;
    const written = fields.some(field => String(val(field.key) || '').trim());
    if (written) setAsk(true); else run('replace');
  };

  return <div className="rv-aai" ref={box}>
    <button type="button" className={`rv-aai-btn${busy ? ' is-busy' : ''}`} onClick={start} aria-haspopup="dialog" aria-expanded={ask} disabled={busy}>
      <span className="rv-aai-bot" aria-hidden="true"><AAICharacter mood={busy ? 'think' : 'idle'} size={22} still/></span>
      {busy ? <>Drafting<span className="rv-aai-dots" aria-hidden="true"><i/><i/><i/></span></> : <>Draft with AAI<span className="rv-aai-spark" aria-hidden="true">✦</span></>}
    </button>
    {ask && <div className="rv-aai-ask" role="dialog" aria-label="Replace or add below?">
      <b>Some boxes already have your writing. Replace it, or add AAI’s draft below?</b>
      <div className="rv-aai-acts">
        <button type="button" className="is-pri" onClick={() => run('add')}>Add below</button>
        <button type="button" onClick={() => run('replace')}>Replace</button>
        <button type="button" onClick={() => setAsk(false)}>Cancel</button>
      </div>
    </div>}
    {note && <p className="rv-aai-nudge" role="status">{note}</p>}
  </div>;
}
