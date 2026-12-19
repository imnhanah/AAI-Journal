import React, {useEffect, useState} from 'react';
import {LEVELS, LEVEL_NAMES, LEVEL_SHORT, MONTHS, MONTHS_LONG, TEMPLATES, PILLAR_COLOURS, PILLAR_SYMBOLS, CURRENCIES, currencySymbol, isoWeekOf, weeksInYear, isoWeekStart, monthWeeks, shortDate, addDays, planTargets, defaultAccountPlan, labelOf, savingsAuto, ymd, accountGoals, currentBalance, parseTarget, yearStartBalance, goalAmountFor} from './goalsModel.js';
import {Sheet, Icon, cx, money} from './goalsUi.jsx';
import {accountLabel} from './goalsAccounts.js';
import {crumbOf, nounOf} from './GoalsViews.jsx';

const parentLevel = {Q: 'Y', M: 'Q', W: 'M', D: 'W'};

export function NewPillarBox({index, onCreate, onCancel}) {
  const [name, setName] = useState(''), [colour, setColour] = useState(PILLAR_COLOURS[index % PILLAR_COLOURS.length]), [symbol, setSymbol] = useState(PILLAR_SYMBOLS[index % PILLAR_SYMBOLS.length]);
  return <div className="tj-goals-npb">
    <div className="tj-goals-fl">Name your area</div>
    <input className="tj-goals-inp" autoFocus value={name} placeholder="e.g. Family, Learning, Faith" maxLength={24} onChange={event => setName(event.target.value)}/>
    <div className="tj-goals-fl">Colour</div>
    <div className="tj-goals-sw">{PILLAR_COLOURS.map(c => <button type="button" key={c} aria-label={`Colour ${c}`} className={cx(c === colour && 'is-on')} style={{'--c': c}} onClick={() => setColour(c)}/>)}</div>
    <div className="tj-goals-fl">Symbol</div>
    <div className="tj-goals-sw is-sym">{PILLAR_SYMBOLS.map(s => <button type="button" key={s} className={cx(s === symbol && 'is-on')} onClick={() => setSymbol(s)}>{s}</button>)}</div>
    <div className="tj-goals-row" style={{marginTop: 12}}><button type="button" className="tj-goals-btn" onClick={onCancel}>Cancel</button><button type="button" className="tj-goals-btn is-primary" disabled={!name.trim()} onClick={() => onCreate({name: name.trim(), c: colour, sym: symbol})}>Create pillar</button></div>
  </div>;
}

function PillarRow({ctx, value, onPick, onCreate, startOpen}) {
  const [adding, setAdding] = useState(!!startOpen);
  return <>
    <div className="tj-goals-tpl is-one">{ctx.pillars.map(p => <button type="button" key={p.id} className={cx('tj-goals-opt', value === p.id && 'is-on')} style={{'--c': p.tone}} onClick={() => onPick(p.id)}>{p.symbol ? `${p.symbol} ` : ''}{p.name}</button>)}<button type="button" className="tj-goals-opt is-add" onClick={() => setAdding(true)}>+ New</button></div>
    {adding && <NewPillarBox index={ctx.pillars.length} onCancel={() => setAdding(false)} onCreate={data => { setAdding(false); onCreate(data); }}/>}
  </>;
}

export function GoalSheet({ctx, form, setForm, open, onClose, onSave, onDelete}) {
  const [picker, setPicker] = useState(null), [step, setStep] = useState(0), [dir, setDir] = useState(1), [justLinked, setJustLinked] = useState(null);
  const f = form, ed = !!f.edit, set = patch => setForm({...f, ...patch});
  useEffect(() => { if (open) setJustLinked(null); }, [open]);
  // On the phone a new goal is made in short steps: where it lives, what it is, then its target.
  const stepped = !!ctx.phone && !ed, last = f.type === 'Number' ? 2 : 1, at = n => !stepped || step === n;
  useEffect(() => { if (open) { setStep(stepped ? Math.min(f.step0 || 0, 2) : 0); setDir(1); } }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const goStep = n => { setDir(n); setStep(x => Math.max(0, Math.min(last, x + n))); };
  const {goals, year, now, accounts} = ctx;
  const parents = goals.filter(g => g.y === year && g.L === parentLevel[f.L] && g.pillar === f.pillar);
  const parent = goals.find(g => g.id === f.par);
  // The parent that fits the chosen period goes first, so a week is never filed under the wrong month by accident.
  const dayWeek = f.L === 'D' ? isoWeekOf(addDays(now, f.day === 'tomorrow' ? 1 : 0)) : null;
  const fits = g => f.L === 'W' ? monthWeeks(year, g.p).includes(f.p) : f.L === 'M' ? g.p === Math.floor(f.p / 3) : f.L === 'D' ? (g.y === dayWeek.year && g.p === dayWeek.week) : true;
  const fitLabel = f.L === 'W' ? `Fits Week ${f.p} · ${MONTHS[addDays(isoWeekStart(year, f.p), 3).getMonth()]}` : f.L === 'M' ? `Fits ${MONTHS_LONG[f.p]}` : f.L === 'D' ? 'Fits this week' : '';
  const otherLabel = ({W: 'Other months', M: 'Other quarters', D: 'Other weeks'})[f.L] || 'Others';
  const kidCount = g => ctx.index.kids.get(g.id)?.length || 0;
  const fitting = parents.filter(fits), others = parents.filter(g => !fits(g));
  const pickParent = (g, other) => <button type="button" key={g.id} className={cx('tj-goals-pk', f.par === g.id && 'is-on', other && 'is-other')} onClick={() => { set({par: g.id}); setPicker(null); }}><span>{g.title}<small>{crumbOf(g, ctx.index.byId, now, false)} · {kidCount(g)} {nounOf(f.L, kidCount(g))} inside</small></span>{f.par === g.id && <span>✓</span>}</button>;
  const sel = accounts.filter(a => f.accs.includes(a.id)), currencies = [...new Set(sel.map(a => String(a.baseCurrency || 'USD')))], mixed = currencies.length > 1, sym = currencySymbol(currencies[0]);
  const wk = isoWeekOf(now).week;
  const periodLabel = f.L === 'Q' ? `Q${f.p + 1} · ${MONTHS[f.p * 3]}–${MONTHS[f.p * 3 + 2]}` : f.L === 'M' ? MONTHS_LONG[f.p] : f.L === 'W' ? `Week ${f.p}` : '';
  const periodOptions = f.L === 'Q' ? [0, 1, 2, 3].map(q => ({value: q, label: `Q${q + 1}`, sub: `${MONTHS[q * 3]}–${MONTHS[q * 3 + 2]}`})) : f.L === 'M' ? MONTHS_LONG.map((n, i) => ({value: i, label: n})) : Array.from({length: weeksInYear(year)}, (_, i) => ({value: i + 1, label: `Week ${i + 1}`, sub: `${shortDate(isoWeekStart(year, i + 1))} – ${shortDate(addDays(isoWeekStart(year, i + 1), 6))}${i + 1 === wk && year === now.getFullYear() ? ' · this week' : ''}`}));
  const goalAt = a => { const g = accountGoals(a, year); return f.L === 'Y' ? g.yearly : f.L === 'M' ? g.monthly : null; };
  const found = sel.map(goalAt).filter(Boolean);
  const useGoal = found.length && found.length === sel.length && (sel.length === 1 || found.every(x => Math.abs((x.pct ?? -1) - (found[0].pct ?? -2)) < 0.0001)) ? (sel.length === 1 ? found[0] : {mode: 'Percent', target: found[0].pct, pct: found[0].pct, amount: null}) : null;
  const useAs = useGoal ? (useGoal.mode === 'Amount' ? {tg: 'Amount', tgv: String(+useGoal.target.toFixed(2))} : {tg: 'Percent', tgv: String(+Number(useGoal.target).toFixed(4))}) : null;
  const useLabel = useGoal ? `Use ${useGoal.pct != null ? `${+useGoal.pct.toFixed(2)}%` : money(useGoal.target, sym)}${useGoal.amount != null && sel.length === 1 ? ` (${money(useGoal.amount, sym)})` : ''} from Account Settings` : '';
  const leaf = ed && !goals.some(g => g.par === f.edit);
  const canSave = f.title.trim().length > 0;
  const own = Math.round(Number(f.own) || 0);
  const savingsPreview = f.sav ? savingsAuto({sav: f.sav, sm: f.sm, y: year, L: f.L, p: f.p, date: f.L === 'D' ? (ed ? ctx.index.byId.get(f.edit)?.date : ymd(addDays(now, f.day === 'tomorrow' ? 1 : 0))) : undefined}, ctx.savings) : null;
  const savingsBox = <div className="tj-goals-box"><div className="tj-goals-fl" style={{marginTop: 0}}>Link savings account</div>
    {ctx.savings.length ? <div className="tj-goals-ag">{ctx.savings.map(s => <button type="button" key={s.id} className={cx('tj-goals-ac', f.sav === s.id && 'is-on')} onClick={() => set({sav: f.sav === s.id ? '' : s.id, type: 'Number'})}><b>{s.name}</b><small className="tj-goals-src">{s.workspaceName}{s.accountName ? ` › ${s.accountName}` : ''}{s.rate > 0 ? ` · ${s.rate}% of profit` : ''}</small><small>{s.saved == null ? 'Savings balance unavailable' : s.target > 0 ? `${money(s.saved, currencySymbol(s.currency))} of ${money(s.target, currencySymbol(s.currency))}` : `${money(s.saved, currencySymbol(s.currency))} saved, no target set`}</small></button>)}</div> : <div className="tj-goals-hint">Add a savings account on the Finance page and you can link it here.</div>}
    {f.sav && <><div className="tj-goals-fl">How should it track</div>
      <div className="tj-goals-sg">{[['bal', 'Balance toward target'], ['share', 'Profit share moved']].map(([k, n]) => <button type="button" key={k} className={cx(f.sm === k && 'is-on')} onClick={() => set({sm: k})}>{n}</button>)}</div>
      {savingsPreview ? (savingsPreview.share
        ? <div className="tj-goals-sres"><small>Rule · move {savingsPreview.rate}% of trading profit in this period</small><div>Profit so far <b>{money(savingsPreview.profit, currencySymbol(savingsPreview.currency))}</b> → should move <b>{money(savingsPreview.target, currencySymbol(savingsPreview.currency))}</b></div><div>Moved so far <b>{money(savingsPreview.actual, currencySymbol(savingsPreview.currency))}</b></div><div className="tj-goals-bar"><i style={{width: `${savingsPreview.pct}%`, background: 'var(--tj-amber)'}}/></div><div className="tj-goals-sline"><b>{savingsPreview.pct}%</b><span className="tj-goals-pillt">{savingsPreview.target <= 0 ? 'No profit yet' : savingsPreview.short > 0 ? `Behind by ${money(savingsPreview.short, currencySymbol(savingsPreview.currency))}` : 'Paid in full'}</span></div><div className="tj-goals-hint">Uses the profit share set on the savings account in Finance.</div></div>
        : <div className="tj-goals-sres"><small>Progress fills itself</small><div className="tj-goals-sline"><b>{savingsPreview.pct}%</b></div><div className="tj-goals-bar"><i style={{width: `${savingsPreview.pct}%`, background: 'var(--tj-blue)'}}/></div><div className="tj-goals-hint">{money(savingsPreview.actual, currencySymbol(savingsPreview.currency))} saved of {money(savingsPreview.target, currencySymbol(savingsPreview.currency))} in {savingsPreview.name}.</div></div>)
        : <div className="tj-goals-hint">{f.sm === 'bal' ? 'Set a target on this savings account in Finance and progress will fill itself.' : 'This savings account is not available right now.'}</div>}
      <div className="tj-goals-hint">Read only. Goals never change what is on your Finance page.</div></>}
  </div>;
  const toggleAcc = id => { const next = f.accs.includes(id) ? f.accs.filter(x => x !== id) : [...f.accs, id]; set({accs: next}); setJustLinked(!f.accs.includes(id) && next.length === 1 ? id : null); };
  // One account linked: this goal sets that account's target for its period. Ask once if the two numbers differ.
  // Several accounts linked: the goal has no number of its own; it adds up each account's own target.
  const linkable = f.type === 'Number' && f.pillar === 'trading' && !f.sav && ['Y', 'Q', 'M', 'W'].includes(f.L) && typeof ctx.targetFor === 'function';
  const linkGoal = {y: year, L: f.L, p: f.L === 'Y' ? 0 : f.p};
  const periodName = f.L === 'Y' ? String(year) : f.L === 'Q' ? `Q${f.p + 1}` : f.L === 'M' ? MONTHS_LONG[f.p] : `week ${f.p}`;
  const soloAcc = linkable && sel.length === 1 ? sel[0] : null;
  const ownTarget = soloAcc ? ctx.targetFor(soloAcc, linkGoal, f.edit || null) : null;
  const goalTarget = soloAcc ? goalAmountFor({tg: f.tg, tgv: f.tgv, y: year}, soloAcc) : null;
  const asking = !!soloAcc && justLinked === soloAcc.id && ownTarget > 0 && (goalTarget == null || Math.abs(goalTarget - ownTarget) > 0.005);
  const shared = linkable && sel.length > 1 ? sel.map(a => ({a, target: ctx.targetFor(a, linkGoal, f.edit || null)})) : null;
  const sharedReady = !!shared && !mixed && shared.every(x => x.target > 0);
  const useOwn = () => { set({tg: 'Amount', tgv: String(+ownTarget.toFixed(2))}); setJustLinked(null); };
  const askBox = asking && <div className="tj-gk-ask" role="alertdialog" aria-label={`${soloAcc.name} already has a ${periodName} target`}>
    <b>{soloAcc.name} already has a {periodName} target</b>
    <p>{goalTarget ? `This goal says ${money(goalTarget, sym)}. ${soloAcc.name}'s ${periodName} target is ${money(ownTarget, sym)}. Which one should ${soloAcc.name} use?` : `${soloAcc.name}'s ${periodName} target is ${money(ownTarget, sym)}. Use it for this goal, or type your own below.`}</p>
    {goalTarget ? <div className="tj-gk-cmp"><button type="button" className="is-on" onClick={() => setJustLinked(null)}><small>This goal</small><strong>{money(goalTarget, sym)}</strong><em>Recommended · goals lead</em></button><button type="button" onClick={useOwn}><small>{soloAcc.name}'s current target</small><strong>{money(ownTarget, sym)}</strong><em>Change this goal to {money(ownTarget, sym)}</em></button></div> : null}
    <div className="tj-gk-acts">{goalTarget ? <button type="button" className="tj-goals-btn is-primary" onClick={() => setJustLinked(null)}>Use {money(goalTarget, sym)} for {soloAcc.name}</button> : <button type="button" className="tj-goals-btn is-primary" onClick={useOwn}>Use {money(ownTarget, sym)}</button>}<button type="button" className="tj-goals-btn" onClick={() => toggleAcc(soloAcc.id)}>Unlink {soloAcc.name}</button></div>
  </div>;
  const sharedBox = shared && <div className="tj-gk-sum">
    {shared.map(({a, target}) => <div key={a.id} className={cx('tj-gk-row', !(target > 0) && 'is-none')}><span><b>{a.name}</b><small>{target > 0 ? `Its own ${periodName} target` : `No ${periodName} target yet. Set one in Goals › Accounts`}</small></span><strong>{target > 0 ? money(target, currencySymbol(a.baseCurrency)) : '—'}</strong></div>)}
    {sharedReady ? <div className="tj-gk-total"><span>Goal total · added up from the accounts</span><strong>{money(shared.reduce((sum, x) => sum + x.target, 0), sym)}</strong></div>
      : <div className="tj-goals-hint">{mixed ? 'These accounts use different currencies, so their targets are shown one by one and not added together.' : 'Until every linked account has its own target, the number below is used.'}</div>}
  </div>;
  return <>
    <Sheet open={open} onClose={onClose} title={ed ? 'Edit goal' : 'New goal'} subtitle={stepped ? `Step ${Math.min(step, last) + 1} of ${last + 1} · ${['Where it lives', 'What it is', 'Target'][Math.min(step, last)]}` : undefined} wide footer={stepped ? <div className="tj-goals-row is-between">
      <button type="button" className="tj-goals-btn" disabled={step === 0} onClick={() => goStep(-1)}>Back</button>
      {step < last ? <button type="button" className="tj-goals-btn is-primary" disabled={step === 1 && !canSave} onClick={() => goStep(1)}>Next</button> : <button type="button" className="tj-goals-save" disabled={!canSave} onClick={onSave}>Create goal</button>}
    </div> : <>
      <button type="button" className="tj-goals-save" disabled={!canSave} onClick={onSave}>{ed ? 'Save changes' : 'Create goal'}</button>
      {ed && (f.confirmDelete ? <div className="tj-goals-acts is-delete" style={{marginTop: 10}}><span>Delete this goal{ctx.countUnder(f.edit) ? ` and the ${ctx.countUnder(f.edit)} goals under it` : ''}? You can undo it right after.</span><button type="button" className="tj-goals-ib" aria-label="Cancel" title="Cancel" onClick={() => set({confirmDelete: false})}><Icon.X size={17}/></button><button type="button" className="tj-goals-ib is-danger" aria-label="Delete" title="Delete" onClick={onDelete}><Icon.Trash2 size={17}/></button></div>
        : <button type="button" className="tj-goals-ib is-danger" style={{marginTop: 10}} aria-label="Delete goal" title="Delete goal" onClick={() => set({confirmDelete: true})}><Icon.Trash2 size={17}/></button>)}
    </>}>
      {stepped && <div className="tj-goals-wd">{Array.from({length: last + 1}, (_, i) => <i key={i} className={i <= step ? 'is-on' : ''}/>)}</div>}
      <div className={cx(stepped && 'tj-goals-sbody')} key={stepped ? step : 'all'} style={stepped ? {'--sx': `${dir * 28}px`} : undefined}>
      {at(0) && <>
      {!ed && parent && f.L !== 'Y' && <div className="tj-goals-addbn"><small>Adding a {({Q: 'quarter', M: 'month', W: 'week', D: 'day'})[f.L]} under</small><b>{parent.title}</b><small>{crumbOf(parent, ctx.index.byId, now, false)} · {kidCount(parent)} {nounOf(f.L, kidCount(parent))} inside</small>{!fits(parent) && <small className="is-warn">{fitLabel ? fitLabel.slice(5) : 'This period'} does not belong under this goal.</small>}</div>}
      {!ed && <div className="tj-goals-tpl is-four">{TEMPLATES.map(t => <button type="button" key={t.name} className="tj-goals-opt" onClick={() => set({pillar: t.pillar, L: t.level, title: t.title, par: '', p: t.level === 'Q' ? ctx.ui.per.Q : t.level === 'M' ? ctx.ui.per.M : ctx.ui.per.W})}>{t.name}</button>)}</div>}
      <div className="tj-goals-fl">Area</div>
      {ed ? <div className="tj-goals-sg"><span className="is-on">{ctx.pillarOf(f.pillar).name}</span></div> : <PillarRow startOpen={f.newPillar} ctx={ctx} value={f.pillar} onPick={id => set({pillar: id, par: ''})} onCreate={data => { const id = ctx.actions.addPillar(data); set({pillar: id, par: ''}); }}/>}
      <div className="tj-goals-fl">Level</div>
      {ed ? <div className="tj-goals-sg"><span className="is-on">{LEVEL_NAMES[f.L]}</span></div> : <div className="tj-goals-sg">{LEVELS.map(L => <button type="button" key={L} className={cx(f.L === L && 'is-on')} onClick={() => set({L, par: '', p: L === 'Q' ? ctx.ui.per.Q : L === 'M' ? ctx.ui.per.M : L === 'W' ? ctx.ui.per.W : f.p})}>{LEVEL_SHORT[L]}</button>)}</div>}
      {!ed && ['Q', 'M', 'W'].includes(f.L) && <><div className="tj-goals-fl">Period</div><button type="button" className="tj-goals-inp tj-goals-pkb" onClick={() => setPicker('period')}><span>{periodLabel}</span><span>▾</span></button></>}
      {f.L === 'D' && !ed && <><div className="tj-goals-fl">Day</div><div className="tj-goals-sg">{[['today', 'Today'], ['tomorrow', 'Tomorrow']].map(([k, n]) => <button type="button" key={k} className={cx(f.day === k && 'is-on')} onClick={() => set({day: k})}>{n}</button>)}</div></>}
      {f.L !== 'Y' && <><div className="tj-goals-fl">Parent goal</div><button type="button" className="tj-goals-inp tj-goals-pkb" onClick={() => setPicker('parent')}><span>{parent ? `${labelOf(parent, now)} · ${parent.title}` : 'No parent, top-level goal'}</span><span>▾</span></button></>}
      </>}
      {at(1) && <>
      <div className="tj-goals-fl">Goal title</div>
      <input className="tj-goals-inp" value={f.title} placeholder="What are you building?" onChange={event => set({title: event.target.value})}/>
      <div className="tj-goals-fl">What does done look like?</div>
      <input className="tj-goals-inp" value={f.note} placeholder="Process note" onChange={event => set({note: event.target.value})}/>
      <div className="tj-goals-fl">Type</div>
      <div className="tj-goals-sg">{['Number', 'Task'].map(t => <button type="button" key={t} className={cx(f.type === t && 'is-on')} onClick={() => set({type: t})}>{t}</button>)}</div>
      </>}
      {(at(2) || (stepped && step === 1 && f.type !== 'Number')) && <>
      {f.type !== 'Number' ? <div className="tj-goals-hint">Tick it off when it is done.</div> : f.pillar === 'trading' ? <div className="tj-goals-box">
        <div className="tj-goals-lahd"><b>Link accounts</b><small>{sel.length} selected</small></div>
        <details className="tj-goals-link-help">
          <summary>How account linking works</summary>
          <div className="tj-goals-hint">
            <p>Closed trades in the linked accounts update this goal automatically using net profit after commission and swap, within the goal’s dates. Deposits and withdrawals change balances, not profit progress.</p>
            <p>An Amount target is shared across the selected accounts. A Percent target uses their existing year-start balance basis. Keep different currencies separate when setting an Amount target.</p>
            <p>At the full target, the profit goal is achieved. Extra profit stays visible above 100%; later losses can bring progress down again. A parent goal averages its subgoals’ completion; its own linked profit is shown separately.</p>
            <p>The account breakdown shows current balance, balance at the goal, and profit still needed. Future periods use today’s balance as a projection. Past periods keep their own results.</p>
            <p>Surplus does not reduce the next period’s target. An eligible shortfall carries only when you enable “Carry any shortfall forward”, using Ask me or Add it for me.</p>
          </div>
        </details>
        {accounts.length ? (() => {
          const cs = a => currencySymbol(a.baseCurrency);
          const card = a => { const on = f.accs.includes(a.id); return <button type="button" key={a.id} className={cx('tj-goals-la', on && 'is-on')} aria-pressed={on} onClick={() => toggleAcc(a.id)}><span className="tj-goals-lack">✓</span><span className="tj-goals-lan">{a.name}<i>{String(a.baseCurrency || 'USD')}</i></span><small>Balance</small><b>{money(currentBalance(a), cs(a))}</b></button>; };
          const groups = []; accounts.forEach(a => { const g = groups.find(x => x.id === a.workspaceId); g ? g.list.push(a) : groups.push({id: a.workspaceId, name: a.workspaceName, list: [a]}); });
          return groups.map(g => <div key={g.id} className="tj-goals-law"><div className="tj-goals-wsh">{g.list.length > 1 || !g.list[0].solo ? g.name : 'Workspace'}</div><div className="tj-goals-lag">{g.list.map(card)}</div></div>);
        })() : <div className="tj-goals-hint">Add a journal to link it here.</div>}
        {sel.length > 0 && !mixed && <div className="tj-goals-lasum"><span>Combined balance</span><b>{money(sel.reduce((t, a) => t + currentBalance(a), 0), sym)}</b></div>}
        {askBox}
        <div className="tj-goals-wsh">Target</div>
        {sharedBox}
        {!sharedReady && <>
        <div className="tj-goals-tg2"><label className="tj-goals-lain"><input inputMode="decimal" placeholder="0" value={f.tgv} onChange={event => set({tgv: event.target.value})}/><span>{f.tg === 'Percent' ? '%' : sym}</span></label><div className="tj-goals-sg">{['Percent', 'Amount'].map(m => <button type="button" key={m} className={cx(f.tg === m && 'is-on')} onClick={() => set({tg: m})}>{m}</button>)}</div></div>
        <div className="tj-goals-lach">{(f.tg === 'Percent' ? ['1', '2', '3', '5', '10'] : ['50', '100', '250', '500']).map(c => <button type="button" key={c} className={cx(String(f.tgv) === c && 'is-on')} onClick={() => set({tgv: c})}>{c}{f.tg === 'Percent' ? '%' : ''}</button>)}</div>
        <div className="tj-goals-hint">{f.tg === 'Amount' && mixed ? 'These accounts use different currencies, so an amount cannot be added up. Use Percent, or one goal per account.' : (() => { const n = parseTarget(f.tgv); if (!sel.length || !n) return f.tg === 'Amount' ? `Shown in ${sym}.` : 'Percent works across any mix of accounts and fills itself from your closed trades.'; const base = sel.reduce((t, a) => t + yearStartBalance(a, year), 0); return f.tg === 'Amount' ? `Aim to make ${money(n, sym)}.` : `${n}% of ${money(base, sym)} = ${money(base * n / 100, sym)} to make.`; })()}</div>
        </>}
        {!sharedReady && f.tg === 'Amount' && f.accs.length > 0 && ['W', 'M', 'Q', 'Y'].includes(f.L) && <div className="tj-goals-cf">
          <button type="button" role="switch" aria-checked={!!f.cf} className={cx('tj-goals-tgl', f.cf && 'is-on')} onClick={() => set({cf: f.cf ? '' : 'ask'})}><i/></button>
          <div><b>Carry any shortfall forward</b><small>If this period ends short, the gap can move into the next one.</small></div>
          {f.cf && <div className="tj-goals-sg"><button type="button" className={cx(f.cf === 'ask' && 'is-on')} onClick={() => set({cf: 'ask'})}>Ask me</button><button type="button" className={cx(f.cf === 'auto' && 'is-on')} onClick={() => set({cf: 'auto'})}>Add it for me</button></div>}
        </div>}
      </div> : f.pillar === 'money' || f.pillar === 'business' ? <>{f.pillar === 'money' && savingsBox}{!f.sav && <div className="tj-goals-box"><div className="tj-goals-fl" style={{marginTop: 0}}>Currency</div><div className="tj-goals-sg">{CURRENCIES.map(c => <button type="button" key={c.code} className={cx(f.cu === c.symbol && 'is-on')} onClick={() => set({cu: c.symbol})}>{c.symbol}</button>)}</div><div className="tj-goals-hint">Each goal keeps its own currency. Rings use progress, so currencies are never added together.</div></div>}</> : <div className="tj-goals-hint">You update this number yourself.</div>}
      {leaf && !f.sav && !sharedReady && !(f.type === 'Number' && f.pillar === 'trading' && f.accs.length && f.tgv) && <><div className="tj-goals-fl">Progress · {own}%</div><input className="tj-goals-range" type="range" min="0" max="100" step="5" value={own} onChange={event => set({own: +event.target.value})}/></>}
      </>}
      </div>
    </Sheet>
    <Sheet open={open && picker === 'parent'} onClose={() => setPicker(null)} title="Parent goal" layer={3}><div className="tj-goals-picks">
      <button type="button" className={cx('tj-goals-pk', f.par === '' && 'is-on')} onClick={() => { set({par: ''}); setPicker(null); }}><span>No parent, top-level goal</span>{f.par === '' && <span>✓</span>}</button>
      {fitting.length > 0 && fitLabel && <div className="tj-goals-pgrp is-fit">{fitLabel}</div>}
      {fitting.map(g => pickParent(g, false))}
      {others.length > 0 && <div className="tj-goals-pgrp">{otherLabel}</div>}
      {others.map(g => pickParent(g, true))}</div></Sheet>
    <Sheet open={open && picker === 'period'} onClose={() => setPicker(null)} title="Period" layer={3} wide><div className="tj-goals-picks is-grid">
      {periodOptions.map(o => <button type="button" key={o.value} className={cx('tj-goals-pk', f.p === o.value && 'is-on')} onClick={() => { set({p: o.value}); setPicker(null); }}><span>{o.label}{o.sub && <small>{o.sub}</small>}</span>{f.p === o.value && <span>✓</span>}</button>)}</div></Sheet>
  </>;
}

export function WizardSheet({ctx, wiz, setWiz, open, onClose, onCreate}) {
  const z = wiz, set = patch => setWiz({...z, ...patch}), st = z.step;
  const [dir, setDir] = useState(1);
  const go = n => { setDir(n); set({step: st + n}); };
  const ok = [z.ann.trim(), z.q.every(x => x.trim()) , z.m.trim() && z.w.trim() && z.d.trim(), true][st];
  const monthName = MONTHS_LONG[ctx.now.getMonth()], week = isoWeekOf(ctx.now).week;
  return <Sheet open={open} onClose={onClose} title="Build a plan" subtitle={`Step ${st + 1} of 4 · one area from the year down to today`} wide footer={<div className="tj-goals-row is-between"><button type="button" className="tj-goals-btn" disabled={st === 0} onClick={() => go(-1)}>Back</button>{st < 3 ? <button type="button" className="tj-goals-btn is-primary" disabled={!ok} onClick={() => go(1)}>Next</button> : <button type="button" className="tj-goals-btn is-primary" onClick={onCreate}>Create plan</button>}</div>}>
    <div className="tj-goals-wd">{[0, 1, 2, 3].map(i => <i key={i} className={i <= st ? 'is-on' : ''}/>)}</div>
    <div className="tj-goals-sbody" key={st} style={{'--sx': `${dir * 28}px`}}>
      {st === 0 && <><div className="tj-goals-fl">Area</div><PillarRow ctx={ctx} value={z.pillar} onPick={id => ctx.actions.wizardPillar(id)} onCreate={data => { const id = ctx.actions.addPillar(data); ctx.actions.wizardPillar(id); }}/><div className="tj-goals-fl">Annual goal</div><input className="tj-goals-inp" value={z.ann} placeholder="One outcome for the year" onChange={event => set({ann: event.target.value})}/><div className="tj-goals-hint">One outcome for the year. Next you split it into quarters.</div></>}
      {st === 1 && <><div className="tj-goals-fl">Split it into quarters</div>{[0, 1, 2, 3].map(i => <div key={i}><div className="tj-goals-note" style={{margin: '6px 0 3px'}}>Q{i + 1} · {MONTHS[i * 3]}–{MONTHS[i * 3 + 2]}</div><input className="tj-goals-inp" value={z.q[i]} onChange={event => set({q: z.q.map((x, j) => j === i ? event.target.value : x)})}/></div>)}</>}
      {st === 2 && <><div className="tj-goals-fl">Bring it to this month</div><div className="tj-goals-note" style={{margin: '6px 0 3px'}}>{monthName}, this month</div><input className="tj-goals-inp" value={z.m} onChange={event => set({m: event.target.value})}/><div className="tj-goals-note" style={{margin: '8px 0 3px'}}>Week {week}, this week</div><input className="tj-goals-inp" value={z.w} onChange={event => set({w: event.target.value})}/><div className="tj-goals-note" style={{margin: '8px 0 3px'}}>Today</div><input className="tj-goals-inp" value={z.d} onChange={event => set({d: event.target.value})}/><div className="tj-goals-hint">Other months and weeks can be added later with the plus on a goal.</div></>}
      {st === 3 && <><div className="tj-goals-fl">Review</div><div className="tj-goals-tree"><div><small>Annual</small>{z.ann}</div>{z.q.map((t, i) => <div key={i} style={{marginLeft: 14}}><small>Q{i + 1}</small>{t}</div>)}<div style={{marginLeft: 28}}><small>{MONTHS[ctx.now.getMonth()]}</small>{z.m}</div><div style={{marginLeft: 42}}><small>W{week}</small>{z.w}</div><div style={{marginLeft: 56}}><small>Today</small>{z.d}</div></div><div className="tj-goals-hint">Everything is linked, so progress rolls up from today to the year.</div></>}
    </div>
  </Sheet>;
}

export function PlanSheet({ctx, account, open, onClose, onSave}) {
  const base = account ? (ctx.plans[account.id] || defaultAccountPlan(account, ctx.year)) : defaultAccountPlan();
  const [draft, setDraft] = useState(null);
  const d = draft || base, set = patch => setDraft({...d, ...patch});
  if (!account) return null;
  const sym = currencySymbol(account.baseCurrency), t = planTargets(d, account, ctx.year);
  const close = () => { setDraft(null); onClose(); };
  const tnum = Number(d.target) || 0;
  const pctShown = d.mode === 'Percent' ? d.target : (t.start > 0 && tnum > 0 ? String(+(tnum / t.start * 100).toFixed(4)) : '');
  const amtShown = d.mode === 'Amount' ? d.target : (t.start > 0 && tnum > 0 ? String(+(t.start * tnum / 100).toFixed(2)) : '');
  return <Sheet open={open} onClose={close} title={`Goals for ${accountLabel(account)}`} subtitle="Set the year, then its shares" wide footer={<button type="button" className="tj-goals-save" disabled={!(Number(d.target) > 0)} onClick={() => { onSave(account, {...d, target: Number(d.target), qp: Number(d.qp) || 0, mp: Number(d.mp) || 0, wp: Number(d.wp) || 0}); setDraft(null); }}>Save targets</button>}>
    <div className="tj-goals-fl">Yearly target</div>
    <div className="tj-goals-two2">
      <label><span>Percent</span><div><input className="tj-goals-inp" inputMode="decimal" value={pctShown} onChange={event => set({mode: 'Percent', target: event.target.value})}/><em>%</em></div></label>
      <label><span>Amount</span><div><em>{sym}</em><input className="tj-goals-inp" inputMode="decimal" value={amtShown} onChange={event => set({mode: 'Amount', target: event.target.value})}/></div></label>
    </div>
    <div className="tj-goals-hint">{t.start > 0 ? `${pctShown || 0}% of the ${money(t.start, sym)} you started the year with = ${money(t.yearly, sym)}. Type either one and the other follows.` : `A fixed ${money(t.yearly, sym)} for the year. Add a starting balance to see its percent.`}</div>
    <div className="tj-goals-fl">Shares of the yearly target</div>
    <div className="tj-goals-shares">{[['qp', 'Quarter', t.quarter], ['mp', 'Month', t.month(0)], ['wp', 'Week', t.week]].map(([k, n, v]) => <label key={k}><span>{n}</span><div><input className="tj-goals-inp" inputMode="decimal" value={d[k]} onChange={event => set({[k]: event.target.value})}/><em>%</em></div><small>{money(Number(d[k]) / 100 * t.yearly, sym)}</small></label>)}</div>
    <div className="tj-goals-hint">Only closed trades count. Deposits and withdrawals never change these numbers, and anything above a target is a bonus that does not lower the next one.</div>
  </Sheet>;
}

export function MonthTargetSheet({ctx, account, open, onClose, onSave}) {
  const {now, year} = ctx;
  const curM = year === now.getFullYear() ? now.getMonth() : year < now.getFullYear() ? 12 : -1;
  const first = Math.max(0, Math.min(11, curM));
  const [pick, setPick] = useState(null), [draft, setDraft] = useState({});
  if (!account) return null;
  const plan = ctx.plans[account.id] || defaultAccountPlan(account, year);
  const m = pick == null ? first : pick, past = m < curM;
  const sym = currencySymbol(account.baseCurrency), t = planTargets(plan, account, year);
  const live = currentBalance(account), base = live > 0 ? live : t.start;
  const value = draft[m] ?? String(+t.month(m).toFixed(2));
  const amount = Number(value) || 0;
  const close = () => { setPick(null); setDraft({}); onClose(); };
  return <Sheet open={open} onClose={close} title={`${MONTHS_LONG[m]} target`} subtitle={accountLabel(account)} wide footer={<button type="button" className="tj-goals-save" disabled={past || !(amount > 0)} onClick={() => { onSave(account, m, +amount.toFixed(2)); setPick(null); setDraft({}); }}>Save target</button>}>
    <div className="tj-goals-chips">{MONTHS.map((n, i) => <button type="button" key={n} className={cx('tj-goals-chip', i === m && 'is-on')} style={{'--c': 'var(--tj-accent)', opacity: i < curM ? .55 : 1}} onClick={() => setPick(i)}>{n}</button>)}</div>
    <div className="tj-goals-fl">Amount to make in {MONTHS_LONG[m]}</div>
    <div className="tj-goals-two2">
      <label><span>Amount</span><div><em>{sym}</em><input className="tj-goals-inp" inputMode="decimal" value={value} disabled={past} onChange={event => setDraft({...draft, [m]: event.target.value})}/></div></label>
      <label><span>Equals</span><div><input className="tj-goals-inp" readOnly value={base > 0 && amount > 0 ? String(+(amount / base * 100).toFixed(2)) : ''}/><em>%</em></div></label>
    </div>
    <div className="tj-goals-hint">{past ? 'This month is over, so it keeps the target it had.' : `Type the amount and the percent of your ${money(base, sym)} balance shows itself.`}</div>
  </Sheet>;
}
