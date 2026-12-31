import {useState} from 'react';
import {AUTO_KINDS, normaliseAutoCheck} from './ruleAutoCheck.js';
import './ruleAuto.css';

const DEFAULTS = {
  hours: {from: '08:00', to: '18:00'},
  tradesPerDay: {max: '2'},
  lossesPerDay: {max: '2'},
  stopTarget: {minStop: '', maxStop: '', minR: '', maxR: ''},
  risk: {maxPct: '1'},
};

const asDraft = (check) => {
  const valid = normaliseAutoCheck(check);
  if (!valid) return {kind: '', ...DEFAULTS.hours, ...DEFAULTS.tradesPerDay, ...DEFAULTS.stopTarget, ...DEFAULTS.risk};
  const text = Object.fromEntries(Object.entries(valid).map(([key, value]) => [key, value == null ? '' : String(value)]));
  return {...DEFAULTS.hours, ...DEFAULTS.tradesPerDay, ...DEFAULTS.stopTarget, ...DEFAULTS.risk, ...text};
};

function Field({label, suffix, value, onChange, type = 'text', inputMode = 'decimal'}) {
  return <label className="ra-field"><span>{label}</span><span className="ra-line"><input type={type} inputMode={type === 'time' ? undefined : inputMode} value={value} onChange={(event) => onChange(event.target.value)}/>{suffix && <em>{suffix}</em>}</span></label>;
}

// Pick how the journal checks a rule. "Off" leaves the rule to be ticked by hand.
export default function RuleAutoEditor({value, onSave, onCancel, saving = false}) {
  const [draft, setDraft] = useState(() => asDraft(value));
  const set = (key) => (next) => setDraft((current) => ({...current, [key]: next}));
  const check = draft.kind ? normaliseAutoCheck(draft) : null;
  const ready = !draft.kind || !!check;
  const changed = JSON.stringify(check) !== JSON.stringify(normaliseAutoCheck(value));
  return <div className="ra">
    <p className="ra-hint">Let the journal check this rule when you log a trade</p>
    <div className="ra-chips" role="radiogroup" aria-label="How this rule is checked">
      {[{id: '', label: 'Off · I tick it'}, ...AUTO_KINDS].map((kind) => <button key={kind.id || 'off'} type="button" role="radio" aria-checked={draft.kind === kind.id} className={draft.kind === kind.id ? 'is-on' : ''} onClick={() => set('kind')(kind.id)}>{kind.label}</button>)}
    </div>
    {draft.kind === 'hours' && <div className="ra-fields"><Field label="Opened from" type="time" value={draft.from} onChange={set('from')}/><Field label="Until" type="time" value={draft.to} onChange={set('to')}/></div>}
    {draft.kind === 'tradesPerDay' && <div className="ra-fields"><Field label="At most" suffix="trades a day" inputMode="numeric" value={draft.max} onChange={set('max')}/></div>}
    {draft.kind === 'lossesPerDay' && <div className="ra-fields"><Field label="Stop after" suffix="losses in a day" inputMode="numeric" value={draft.max} onChange={set('max')}/></div>}
    {draft.kind === 'stopTarget' && <div className="ra-fields">
      <Field label="Stop at least" suffix="pips" value={draft.minStop} onChange={set('minStop')}/>
      <Field label="Stop at most" suffix="pips" value={draft.maxStop} onChange={set('maxStop')}/>
      <Field label="Target at least" suffix="R" value={draft.minR} onChange={set('minR')}/>
      <Field label="Target at most" suffix="R" value={draft.maxR} onChange={set('maxR')}/>
    </div>}
    {draft.kind === 'risk' && <div className="ra-fields"><Field label="Normal accounts · at most" suffix="% per trade" value={draft.maxPct} onChange={set('maxPct')}/><div className="ra-field"><span>Challenge accounts</span><b className="ra-fixed">The level's planned risk</b></div></div>}
    <p className="ra-hint">{draft.kind === 'risk'
      ? "On a challenge, risk compounds level by level, so a trade is checked against that level's planned risk instead of a fixed percentage."
      : draft.kind === 'stopTarget' ? 'Fill in only the limits you use. Empty boxes are not checked.'
      : draft.kind ? "The journal ticks this rule from the trade. If it's missed, you'll see why, and you can still save."
      : 'You tick this rule yourself when you log a trade.'}</p>
    {draft.kind && !check && <p className="ra-error" role="alert">Check the numbers above.</p>}
    <div className="ra-actions"><button type="button" className="ra-btn" onClick={onCancel}>Cancel</button><button type="button" className="ra-btn is-primary" disabled={!ready || !changed || saving} onClick={() => onSave(check)}>{saving ? 'Saving…' : 'Save'}</button></div>
  </div>;
}
