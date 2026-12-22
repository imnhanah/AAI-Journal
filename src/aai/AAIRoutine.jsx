import { useState } from 'react';
import { stepQuestion } from './aaiQuick.js';

// Start Day walk-through inside AAI: the member's own steps, one at a time, with Yes and Skip.
// Each Yes is the member ticking that step; it saves through the same Start Day save the routine uses.
export default function AAIRoutine({ items, ticked = [], onTick, onFinish }) {
  const [done, setDone] = useState(() => new Set(ticked));
  const [skipped, setSkipped] = useState(() => new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [finished, setFinished] = useState(false);
  const next = items.find(item => !done.has(item.id) && !skipped.has(item.id));
  const index = next ? items.indexOf(next) : items.length;

  const finish = (doneSet, skippedSet) => { setFinished(true); onFinish?.({ ticked: items.filter(item => doneSet.has(item.id)).length, total: items.length, skipped: skippedSet.size }); };
  const answer = async yes => {
    if (!next || busy) return;
    setError('');
    if (yes) {
      setBusy(true);
      let ok = false;
      try { ok = await onTick(next.id); } catch { ok = false; }
      setBusy(false);
      if (!ok) { setError('I couldn’t save that step. Try again.'); return; }
      const after = new Set(done).add(next.id); setDone(after);
      if (!items.some(item => !after.has(item.id) && !skipped.has(item.id))) finish(after, skipped);
    } else {
      const after = new Set(skipped).add(next.id); setSkipped(after);
      if (!items.some(item => !done.has(item.id) && !after.has(item.id))) finish(done, after);
    }
  };

  return <div className="aai-rt" aria-live="polite">
    <div className="aai-rt-top"><span>{finished ? 'Start Day routine' : `Start Day · step ${Math.min(index + 1, items.length)} of ${items.length}`}</span>
      <span className="aai-rt-dots" aria-hidden="true">{items.map(item => <i key={item.id} className={done.has(item.id) ? 'is-done' : skipped.has(item.id) ? 'is-skip' : item === next ? 'is-now' : ''}/>)}</span></div>
    {!finished && next && <>
      <p className="aai-rt-q">{stepQuestion(next)}</p>
      {error && <p className="aai-rt-err">{error}</p>}
      <div className="aai-rt-acts"><button type="button" className="is-yes" disabled={busy} onClick={() => answer(true)}>{busy ? 'Saving…' : 'Yes'}</button><button type="button" disabled={busy} onClick={() => answer(false)}>Skip</button></div>
    </>}
    {finished && <div className="aai-rt-list">{items.map(item => <div key={item.id}><i className={done.has(item.id) ? 'is-ok' : ''} aria-hidden="true">{done.has(item.id) ? '✓' : ''}</i><span>{item.label}</span></div>)}</div>}
  </div>;
}
