import React, {useState} from 'react';
import {Sheet, Icon, cx, money} from './goalsUi.jsx';
import {currencySymbol} from './goalsModel.js';
import {AREA_TEMPLATES} from './goalsTemplates.js';

const toneOf = (ctx, area) => (ctx.pillars.find(p => p.id === area.id || p.name.toLowerCase() === area.name.toLowerCase())?.tone) || area.tone || 'var(--tj-accent)';

export function TemplatesSheet({ctx, open, onClose, onCreate}) {
  const [step, setStep] = useState(0);
  const [sel, setSel] = useState(() => new Set());
  const [pick, setPick] = useState({});
  const [openId, setOpenId] = useState(null);
  const [edits, setEdits] = useState({});
  const [link, setLink] = useState({});
  const list = AREA_TEMPLATES.filter(a => sel.has(a.id));
  const all = sel.size === AREA_TEMPLATES.length;
  const toggle = id => setSel(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const cur = a => a.tpls[pick[a.id] || 0], key = a => `${a.id}${pick[a.id] || 0}`;
  const val = (a, f) => (edits[key(a)]?.[f] ?? cur(a)[f]);
  const setEdit = (a, f, v) => setEdits(e => ({...e, [key(a)]: {...e[key(a)], [f]: v}}));
  const reset = () => { setStep(0); setSel(new Set()); setPick({}); setOpenId(null); setEdits({}); setLink({}); };
  const close = () => { onClose(); setTimeout(reset, 400); };
  const open0 = openId && sel.has(openId) ? openId : list[0]?.id;
  const make = () => {
    onCreate(list.map(a => ({areaId: a.id, tpl: pick[a.id] || 0, edits: edits[key(a)] || {}, sav: a.link ? (link[a.id] || '') : ''})));
    setTimeout(reset, 400);
  };
  const footer = step === 0
    ? <div className="tj-goals-tfoot"><small>{sel.size ? `${sel.size} selected` : 'Nothing selected yet'}</small><button type="button" className="tj-goals-save" disabled={!sel.size} onClick={() => setStep(1)}>Next · choose plans</button></div>
    : <div className="tj-goals-tfoot"><button type="button" className="tj-goals-btn" onClick={() => setStep(0)}>Back</button><button type="button" className="tj-goals-save" onClick={make}>Create {list.length} plan{list.length > 1 ? 's' : ''}</button></div>;
  return <Sheet open={open} onClose={close} title="Start from a template" subtitle={step === 0 ? 'Pick the areas that matter. Each comes with a full plan, from the year down to today.' : 'Tap a plan, then tap any title to rename it. You can change everything later.'} wide footer={footer}>
    <div className="tj-goals-tsteps"><i className="is-on"/><i className={cx(step === 1 && 'is-on')}/></div>
    {step === 0 ? <>
      <div className="tj-goals-pack"><div><b>Vital areas pack</b><span>All 8 areas in one go: Trading, Business, Health, Money, Personal, Faith, Family and Learning.</span></div>
        <button type="button" className={cx('tj-goals-btn', !all && 'is-primary')} onClick={() => setSel(all ? new Set() : new Set(AREA_TEMPLATES.map(a => a.id)))}>{all ? 'Clear all' : 'Select all 8'}</button></div>
      <div className="tj-goals-tiles">{AREA_TEMPLATES.map((a, i) => <button type="button" key={a.id} className={cx('tj-goals-tile', sel.has(a.id) && 'is-on')} style={{'--c': toneOf(ctx, a), '--i': i}} onClick={() => toggle(a.id)} aria-pressed={sel.has(a.id)}>
        <span className="ck"><Icon.Check size={13}/></span><span className="ic">{a.emoji}</span><b>{a.name}</b><small>{a.tpls.length} templates</small></button>)}</div>
    </> : list.map(a => {
      const t = cur(a), tone = toneOf(ctx, a), isOpen = open0 === a.id, cand = a.link ? ctx.savings : [], chosen = cand.find(s => s.id === link[a.id]);
      const pct = chosen && chosen.target > 0 ? Math.min(100, Math.round(chosen.saved / chosen.target * 100)) : null;
      return <div key={a.id} className={cx('tj-goals-tacc', isOpen && 'is-open')} style={{'--c': tone}}>
        <button type="button" className="h" onClick={() => setOpenId(isOpen ? '__none' : a.id)}><span className="ic">{a.emoji}</span><span className="tt"><b>{a.name}</b><small>{t.n}</small></span><span className="cv"><Icon.ChevronRight size={16}/></span></button>
        {isOpen && <div className="bd">
          <div className="tj-goals-tpl">{a.tpls.map((x, i) => <button type="button" key={x.n} className={cx('tj-goals-opt', (pick[a.id] || 0) === i && 'is-on')} style={{'--c': tone}} onClick={() => setPick(p => ({...p, [a.id]: i}))}>{x.n}</button>)}</div>
          <div className="tj-goals-tree">
            <div className="nd"><small>Year</small><input value={val(a, 'y')} onChange={event => setEdit(a, 'y', event.target.value)}/></div>
            <div className="nd"><small>Quarters</small><div className="qs">{t.q.map((q, i) => <span key={i}><em>Q{i + 1}</em>{q}</span>)}</div></div>
            <div className="nd"><small>Month</small><input value={val(a, 'm')} onChange={event => setEdit(a, 'm', event.target.value)}/></div>
            <div className="nd"><small>Week</small><input value={val(a, 'w')} onChange={event => setEdit(a, 'w', event.target.value)}/></div>
            <div className="nd"><small>Today</small><input value={val(a, 'd')} onChange={event => setEdit(a, 'd', event.target.value)}/></div>
          </div>
          {a.link && (cand.length ? <>
            <div className="tj-goals-fl">Link a savings account</div>
            <div className="tj-goals-tpl">{cand.map(s => <button type="button" key={s.id} className={cx('tj-goals-opt', link[a.id] === s.id && 'is-on')} style={{'--c': tone}} onClick={() => setLink(l => ({...l, [a.id]: s.id}))}>{s.name}</button>)}<button type="button" className={cx('tj-goals-opt', !link[a.id] && 'is-on')} style={{'--c': tone}} onClick={() => setLink(l => ({...l, [a.id]: ''}))}>Don’t link</button></div>
            {chosen ? <div className="tj-goals-box"><b>{chosen.name}{pct != null ? ` · ${pct}%` : ''}</b>{pct != null && <div className="tj-goals-bar"><i style={{width: `${pct}%`, background: tone}}/></div>}<div className="tj-goals-hint">{pct != null ? `${money(chosen.saved, currencySymbol(chosen.currency))} saved of ${money(chosen.target, currencySymbol(chosen.currency))}. ` : 'Set a target on this savings account to track it. '}The year goal fills itself from your Finance page.</div></div> : <div className="tj-goals-hint">You will tick this plan off by hand.</div>}
          </> : <div className="tj-goals-hint">Add a savings account on the Finance page and you can link it here.</div>)}
        </div>}
      </div>;
    })}
  </Sheet>;
}
