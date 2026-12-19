import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Check, ChevronLeft, Info, Plus, Trash2 } from 'lucide-react';
import { useSavingsSoundEnabled } from './SavingsSoundControls';
import { playAlertSound, stopAlertSound, unlockAlertSounds } from './alertSounds';
import { saveSavingsSound, SAVINGS_SOUND_EVENT } from './savingsSoundSettings';
import { newSavingsDraft, savingsIssue, savingsTotalIssue } from './savingsSetup.js';
import './savingsPage.css';

// Savings accounts as a full desktop page inside Finance. Same draft list and onSave as the old window:
// onSave receives the full list and the Finance page persists it.
const INTERVALS = ['Manual', 'Weekly', 'Bi-weekly', 'Monthly'];
const QUICK = [[30, '30 min'], [60, '1 hour'], [1440, '1 day']];
const RING = 2 * Math.PI * 46;
const clampPct = (value) => Math.min(100, Math.max(0, Number(value) || 0));

function SoundRow() {
  const enabled = useSavingsSoundEnabled();
  const [error, setError] = useState('');
  const preview = async () => {
    const ready = await unlockAlertSounds();
    const played = ready && await playAlertSound('savings');
    setError(played ? '' : 'Sound could not play. Check your browser and device audio settings.');
  };
  const toggle = async () => {
    const next = !enabled;
    if (!saveSavingsSound(next)) { setError('Your sound preference could not be saved in this browser.'); return; }
    window.dispatchEvent(new Event(SAVINGS_SOUND_EVENT));
    if (next) await preview(); else { stopAlertSound('savings'); setError(''); }
  };
  return <div className="svp-snd">
    <button type="button" role="switch" aria-label="Savings alert sound" aria-checked={enabled} className="svp-sw" onClick={toggle}><i/></button>
    <span><b>Savings alert sound</b><small>Plays when a savings reminder is due.</small></span>
    <button type="button" className="svp-btn is-sm" onClick={preview}>Test sound</button>
    {error && <p className="svp-err" role="alert">{error}</p>}
  </div>;
}

export default function SavingsPage({ plans, balances = [], currency = 'USD', saving, savedFor = () => null, onClose, onSave, startNew }) {
  const multi = balances.length > 1;
  const first = balances[0]?.id || null;
  const [draft, setDraft] = useState(() => {
    const list = (plans || []).map((plan) => ({ ...plan }));
    return startNew || !list.length ? [...list, newSavingsDraft(first)] : list;
  });
  const [sel, setSel] = useState(() => (startNew || !(plans || []).length ? draft[draft.length - 1]?.id : (plans || [])[0]?.id));
  const [askDelete, setAskDelete] = useState(false);
  const nameRef = useRef(null), pageRef = useRef(null);
  useEffect(() => { pageRef.current?.scrollIntoView?.({ block:'start' }); }, []);
  const sym = currency === 'USD' ? '$' : `${currency} `;
  const money = (value) => `${sym}${Number(value || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
  const plan = draft.find((item) => item.id === sel) || draft[0];
  const patch = (next) => setDraft((list) => list.map((item) => (item.id === plan.id ? { ...item, ...next } : item)));
  const issue = useMemo(() => {
    const found = draft.map((item) => [item, savingsIssue(item)]).find(([, text]) => text);
    if (found) return `${found[0].name ? `${found[0].name}: ` : ''}${found[1]}`;
    return savingsTotalIssue(draft);
  }, [draft]);
  const total = +draft.reduce((sum, item) => sum + (Number(item.allocationPct) || 0), 0).toFixed(2);
  const add = () => { const item = newSavingsDraft(first); setDraft((list) => [...list, item]); setSel(item.id); setAskDelete(false); window.setTimeout(() => nameRef.current?.select(), 30); };
  const remove = () => { const rest = draft.filter((item) => item.id !== plan.id); setDraft(rest); setSel(rest[0]?.id); setAskDelete(false); };
  const pct = clampPct(plan?.allocationPct);
  const ownerId = plan?.balanceId || first;
  const ownerName = balances.find((item) => item.id === ownerId)?.name;
  const isNew = (item) => String(item.id).startsWith('draft-');

  return <section ref={pageRef} className="svp" aria-labelledby="svp-title">
    <div className="svp-wrap">
      <header className="svp-head">
        <div>
          <button type="button" className="svp-back" onClick={onClose} disabled={saving}><ChevronLeft size={15}/>Finance</button>
          <h1 id="svp-title">Savings accounts</h1>
          <p>Set aside a share of every profit cycle. Transfers move money out of trading and never touch your statistics.</p>
        </div>
        <div className="svp-totals">
          <div><small>Accounts</small><b>{draft.length}</b></div>
          <div className={total > 100 ? 'is-over' : ''}><small>Profit set aside</small><b>{total}%</b></div>
        </div>
      </header>

      <div className="svp-grid">
        <aside className="svp-list" aria-label="Your savings accounts">
          <h3>Your savings</h3>
          {draft.map((item) => {
            const saved = isNew(item) ? null : savedFor(item.id);
            return <button type="button" key={item.id} className={`svp-acc ${item.id === plan?.id ? 'is-on' : ''}`} aria-pressed={item.id === plan?.id} onClick={() => { setSel(item.id); setAskDelete(false); }}>
              <span className="svp-pie" style={{ '--p':clampPct(item.allocationPct) }}><span>{clampPct(item.allocationPct)}%</span></span>
              <span className="svp-acc-copy"><b>{item.name || 'Untitled'}</b><small>{saved != null ? `${money(saved)} of ${money(item.target)}` : `${money(item.target)} target`} · {item.interval}</small></span>
              {isNew(item) && <em>New</em>}
            </button>;
          })}
          <button type="button" className="svp-add" onClick={add} disabled={saving}><Plus size={15}/>Add savings account</button>
        </aside>

        {plan ? <div className="svp-ed">
          <section className="svp-hero">
            <div className="svp-hero-copy">
              <small>{isNew(plan) ? 'New savings account' : 'Savings account'}</small>
              <strong>{plan.name || 'Untitled'}</strong>
              <span>Target <b>{money(plan.target)}</b>{multi && ownerName ? ` · owned by ${ownerName}` : ''}</span>
            </div>
            <div className="svp-ring" aria-label={`${pct}% of each profit cycle`}>
              <svg viewBox="0 0 110 110" aria-hidden="true"><circle cx="55" cy="55" r="46" className="svp-ring-bg"/><circle cx="55" cy="55" r="46" className="svp-ring-fg" strokeDasharray={RING} strokeDashoffset={RING * (1 - pct / 100)}/></svg>
              <b>{pct}%<small>of profit</small></b>
            </div>
            <div className="svp-split">
              <div className="svp-bar" aria-hidden="true"><i style={{ width:`${pct}%` }}/><span/></div>
              <div className="svp-legend"><span><i className="is-save"/>To savings <b>{pct}%</b></span><span><i className="is-keep"/>Kept in trading <b>{100 - pct}%</b></span></div>
              <p>On a <b>{money(500)}</b> profit, <b>{money(500 * pct / 100)}</b> goes to {plan.name || 'this account'}.</p>
            </div>
          </section>

          <section className="svp-card">
            <h2><span>1</span>Details</h2>
            <label className="svp-f"><small>Account name</small><span className="svp-line"><input ref={nameRef} value={plan.name || ''} placeholder="e.g. Emergency fund" onChange={(event) => patch({ name:event.target.value })}/></span></label>
            {multi && <div className="svp-f"><small>Owner</small>
              <div className="svp-chips" role="radiogroup" aria-label="Owner">{balances.map((item) => <button type="button" key={item.id} role="radio" aria-checked={ownerId === item.id} onClick={() => patch({ balanceId:item.id })}>{item.name}</button>)}</div>
              <span className="svp-hint">Profit from this trading account feeds the savings.</span></div>}
            <div className="svp-row">
              <label className="svp-f"><small>Savings target</small><span className="svp-line"><input type="number" inputMode="decimal" min="0" value={plan.target} onChange={(event) => patch({ target:event.target.value })}/><em>{currency}</em></span></label>
              <label className="svp-f"><small>Profit allocation</small><span className="svp-line"><input type="number" inputMode="decimal" min="0" max="100" value={plan.allocationPct} onChange={(event) => patch({ allocationPct:event.target.value })}/><em>%</em></span><span className="svp-hint">Share of each profit cycle set aside.</span></label>
            </div>
          </section>

          <section className="svp-card">
            <h2><span>2</span>Transfers<small>How often you move the money</small></h2>
            <div className="svp-seg" role="radiogroup" aria-label="Transfer interval">{INTERVALS.map((value) => <button type="button" key={value} role="radio" aria-checked={plan.interval === value} onClick={() => patch({ interval:value })}>{value}</button>)}</div>
            <div className="svp-f"><small>Remind me every</small>
              <div className="svp-rem"><span className="svp-line"><input type="number" inputMode="numeric" min="1" max="10080" step="1" aria-label="Reminder minutes" value={plan.reminderMinutes ?? 30} onChange={(event) => patch({ reminderMinutes:event.target.value })}/><em>min</em></span>
                <div className="svp-quick">{QUICK.map(([minutes, label]) => <button type="button" key={minutes} aria-pressed={Number(plan.reminderMinutes ?? 30) === minutes} onClick={() => patch({ reminderMinutes:minutes })}>{label}</button>)}</div></div>
              <span className="svp-hint">From 1 minute to 7 days.</span></div>
          </section>

          <section className="svp-card">
            <h2><span>3</span>Reminder sound<small>Applies to all savings accounts</small></h2>
            <SoundRow/>
          </section>
          <p className="svp-note"><Info size={14}/>Transfers to savings never change your trading statistics.</p>
        </div> : <div className="svp-ed"><section className="svp-card"><h2>No savings account yet</h2><p className="svp-hint">Add one to plan transfers. Saving now removes every savings account.</p></section></div>}
      </div>
    </div>

    <footer className="svp-foot"><div className="svp-foot-in">
      {askDelete ? <>
        <span className="svp-confirm"><AlertTriangle size={15}/>Delete {plan?.name || 'this account'} when you save?</span><span className="svp-sp"/>
        <button type="button" className="svp-btn" onClick={() => setAskDelete(false)}>Keep</button>
        <button type="button" className="svp-btn is-danger" onClick={remove}>Delete</button>
      </> : <>
        {plan && <button type="button" className="svp-btn is-danger" onClick={() => setAskDelete(true)} disabled={saving}><Trash2 size={15}/>Delete</button>}
        <span className={`svp-status ${issue ? 'is-no' : 'is-ok'}`} role={issue ? 'alert' : undefined}>{issue ? <><AlertTriangle size={15}/>{issue}</> : <><Check size={15}/>Everything checks out.</>}</span>
        <span className="svp-sp"/>
        <button type="button" className="svp-btn" onClick={onClose} disabled={saving}>Cancel</button>
        <button type="button" className="svp-btn is-primary" disabled={saving || !!issue} onClick={() => onSave(draft)}><Check size={15}/>{saving ? 'Saving…' : 'Save savings'}</button>
      </>}
    </div></footer>
  </section>;
}
