import {useState} from 'react';
import {MONTHS, MONTHS_LONG, accountLinks, currencySymbol, currentBalance, defaultAccountPlan, planTargets, rebasePlan, replanPlan} from './goalsModel.js';
import {accountLabel} from './goalsAccounts.js';
import {Sheet, cx, money} from './goalsUi.jsx';
import './goalsTargets.css';

// Edit targets for one account: the yearly target, the periods held by linked goals, the shares for the rest,
// a 12-month picture, and Re-plan / Re-base (which always ask first, see AdjustSheet).
const num = value => Number(String(value ?? '').replace(/[^0-9.\-]/g, '')) || 0;
const pctText = value => `${Math.round(value).toLocaleString('en-GB')}%`;
const LEVEL_LABEL = {Y: g => String(g.y), Q: g => `Q${g.p + 1}`, M: g => MONTHS_LONG[g.p], W: g => `W${g.p}`};

export function heldPeriods(links) {
  if (!links?.any) return [];
  return [links.Y, ...links.Q, ...links.M, ...[...links.W.keys()].sort((a, b) => a - b).map(week => links.W.get(week))].filter(Boolean);
}

export function PlanSheet({ctx, account, open, onClose, onSave}) {
  const base = account ? (ctx.plans[account.id] || defaultAccountPlan(account, ctx.year)) : defaultAccountPlan();
  const [draft, setDraft] = useState(null);
  const d = draft || base, set = patch => setDraft({...d, ...patch});
  if (!account) return null;
  const {year, now} = ctx;
  const sym = currencySymbol(account.baseCurrency);
  const links = accountLinks(ctx.goals, account, year);
  const t = planTargets(d, account, year, links), plain = planTargets(d, account, year);
  const close = () => { setDraft(null); onClose(); };
  const tnum = num(d.target);
  const pctShown = d.mode === 'Percent' ? d.target : (t.start > 0 && tnum > 0 ? String(+(tnum / t.start * 100).toFixed(4)) : '');
  const amtShown = d.mode === 'Amount' ? d.target : (t.start > 0 && tnum > 0 ? String(+(t.start * tnum / 100).toFixed(2)) : '');
  const ratio = t.start > 0 ? plain.yearly / t.start : 0;
  const held = heldPeriods(links);
  const openGoal = goal => { close(); setTimeout(() => ctx.actions.edit(goal), 280); };
  const curM = year === now.getFullYear() ? now.getMonth() : year < now.getFullYear() ? 12 : -1;
  const monthsValue = Array.from({length: 12}, (_, m) => t.month(m));
  const top = Math.max(...monthsValue, 1);
  const step = (key, by) => set({[key]: String(Math.max(0, +(num(d[key]) + by).toFixed(2)))});
  const save = () => { onSave(account, {...d, target: num(d.target), qp: num(d.qp), mp: num(d.mp), wp: num(d.wp)}); setDraft(null); };
  const adjust = kind => { close(); setTimeout(() => ctx.actions[kind](account), 280); };
  return <Sheet open={open} onClose={close} title={`Targets · ${accountLabel(account)}`} subtitle={`${year} · balance ${money(currentBalance(account), sym)}`} wide footer={<div className="tj-gt-foot">
    <button type="button" className="tj-goals-btn" onClick={close}>Cancel</button>
    <button type="button" className="tj-goals-save" disabled={!(num(d.target) > 0) || ctx.readOnly} onClick={save}>Save targets</button>
  </div>}>
    <div className="tj-gt">
      <section>
        <div className="tj-gt-lbl">Yearly target</div>
        <div className="tj-gt-year">
          <div className="tj-gt-yrow">
            <label className="tj-gt-big">{d.mode !== 'Percent' && <span>{sym}</span>}<input inputMode="decimal" aria-label={d.mode === 'Percent' ? 'Yearly target in percent' : 'Yearly target amount'} value={d.mode === 'Percent' ? pctShown : amtShown} onChange={event => set({target: event.target.value})}/>{d.mode === 'Percent' && <span>%</span>}</label>
            <div className="tj-gt-seg" role="radiogroup" aria-label="Target in">
              <button type="button" role="radio" aria-checked={d.mode !== 'Percent'} className={cx(d.mode !== 'Percent' && 'is-on')} onClick={() => d.mode === 'Percent' && set({mode: 'Amount', target: amtShown})}>{sym}</button>
              <button type="button" role="radio" aria-checked={d.mode === 'Percent'} className={cx(d.mode === 'Percent' && 'is-on')} onClick={() => d.mode !== 'Percent' && set({mode: 'Percent', target: pctShown})}>%</button>
            </div>
          </div>
          <p className="tj-gt-cap">{t.start > 0 ? <>= <b>{d.mode === 'Percent' ? money(plain.yearly, sym) : pctText(ratio * 100)}</b>{d.mode === 'Percent' ? ' for the year, from' : ' of'} the <b>{money(t.start, sym)}</b> you started {year} with.</> : `A fixed ${money(plain.yearly, sym)} for the year. Add a starting balance to see its percent.`}</p>
          {links.Y && <p className="tj-gt-cap is-goal">The year itself is held by “{links.Y.title}” ({money(t.yearly, sym)}). This number is used again if that goal is unlinked.</p>}
          {ratio > 10 && <div className="tj-gt-check" role="note"><b>That's about {Math.round(ratio).toLocaleString('en-GB')}× your starting balance.</b><span>If that's not what you meant, try <button type="button" onClick={() => set({mode: 'Percent', target: '100'})}>{money(t.start, sym)} (100%)</button> or <button type="button" onClick={() => set({mode: 'Percent', target: '50'})}>{money(t.start / 2, sym)} (50%)</button>.</span></div>}
        </div>
      </section>

      {held.length > 0 && <section className="tj-gt-held">
        <b>{held.length} period{held.length === 1 ? ' is' : 's are'} held by goals</b>
        <span>Changing the year won't touch {held.length === 1 ? 'it' : 'these'}. Tap one to open its goal.</span>
        <div className="tj-gt-chips">{held.map(goal => <button type="button" key={goal.id} onClick={() => openGoal(goal)}><i/>{LEVEL_LABEL[goal.L](goal)} · {money(goal.L === 'Y' ? t.yearly : goal.L === 'Q' ? t.quarterOf(goal.p) : goal.L === 'M' ? t.month(goal.p) : t.weekOf(goal.p), sym)}<em>{goal.title}</em></button>)}</div>
      </section>}

      <section>
        <div className="tj-gt-lbl">Shares of the year<small>{held.length ? 'for periods without a goal' : 'of the yearly target'}</small></div>
        <div className="tj-gt-shares">{[['qp', 'Quarter', 1], ['mp', 'Month', 1], ['wp', 'Week', 0.5]].map(([key, name, by]) => <div key={key} className="tj-gt-share">
          <small>{name}</small>
          <div className="tj-gt-step"><button type="button" aria-label={`Lower the ${name.toLowerCase()} share`} onClick={() => step(key, -by)}>−</button><label><input inputMode="decimal" aria-label={`${name} share in percent`} value={d[key]} onChange={event => set({[key]: event.target.value})}/>%</label><button type="button" aria-label={`Raise the ${name.toLowerCase()} share`} onClick={() => step(key, by)}>+</button></div>
          <em>{money(num(d[key]) / 100 * plain.yearly, sym)}</em>
        </div>)}</div>
      </section>

      <section>
        <div className="tj-gt-lbl">How the year looks</div>
        <div className="tj-gt-months">{monthsValue.map((value, m) => <div key={m} className={cx('tj-gt-mo', links.M[m] && 'is-held', m < curM && 'is-past', m === curM && 'is-now')} title={`${MONTHS[m]} · ${money(value, sym)}${links.M[m] ? ` · held by “${links.M[m].title}”` : ''}`}>
          <i style={{height: `${Math.max(6, value / top * 100)}%`}}/><small>{MONTHS[m].slice(0, 1)}</small>
        </div>)}</div>
        <div className="tj-gt-leg"><span><i/>Follows the plan</span><span><i className="is-held"/>Held by a goal</span><span><i className="is-past"/>Already closed</span></div>
      </section>

      <section>
        <div className="tj-gt-lbl">Adjust the rest of the year</div>
        {draft && <p className="tj-gt-cap">Save or cancel your changes above first.</p>}
        <div className="tj-gt-adj">
          <button type="button" disabled={!!draft || ctx.readOnly} onClick={() => adjust('replan')}><span className="ic">↻</span><span><b>Re-plan</b><small>Spread what's left over the months ahead</small></span></button>
          <button type="button" disabled={!!draft || ctx.readOnly} onClick={() => adjust('rebase')}><span className="ic">⤒</span><span><b>Re-base</b><small>Aim from today's balance</small></span></button>
        </div>
      </section>
    </div>
  </Sheet>;
}

// Re-plan / Re-base always ask first and show what will change.
export function AdjustSheet({ctx, adjust, onClose, onConfirm}) {
  const account = adjust?.account, kind = adjust?.kind;
  if (!account) return null;
  const {year, now} = ctx;
  const sym = currencySymbol(account.baseCurrency);
  const plan = ctx.plans[account.id] || defaultAccountPlan(account, year);
  const links = accountLinks(ctx.goals, account, year);
  const t = planTargets(plan, account, year, links);
  const m = Math.min(11, Math.max(0, year === now.getFullYear() ? now.getMonth() : 0));
  const heldAhead = links.M.map((goal, i) => goal && i >= m ? goal : null).filter(Boolean);
  const free = Array.from({length: 12 - m}, (_, i) => m + i).filter(i => !links.M[i]);
  const first = free[0];
  const r = kind === 'replan' ? replanPlan(plan, account, year, now) : null;
  const fixed = kind === 'rebase' && plan.mode !== 'Percent';
  // The real result: the same targets the Accounts tab will show after the change.
  const next = r ? planTargets(r.plan, account, year, links) : fixed ? null : planTargets(rebasePlan(plan, account, now), account, year, links);
  const nothing = free.length > 0 && !!next && Math.abs(next.month(first) - t.month(first)) < 0.005 && Math.abs(next.yearly - t.yearly) < 0.005;
  const heldNote = heldAhead.length > 0 && <li className="is-warn">{heldAhead.map(goal => MONTHS[goal.p]).join(', ')} {heldAhead.length === 1 ? 'is' : 'are'} held by {heldAhead.length === 1 ? `“${heldAhead[0].title}”` : 'goals'} and won't change.</li>;
  let body;
  if (!free.length) body = <ul className="tj-gt-rows"><li className="is-warn">Every month left in {year} is held by a goal, so there's nothing to {kind === 'replan' ? 're-plan' : 're-base'}.</li>{heldNote}<li>To change {heldAhead.length === 1 ? 'it' : 'them'}, open the goal.</li></ul>;
  else if (fixed) body = <ul className="tj-gt-rows"><li className="is-warn">{account.name}'s yearly target is a fixed {money(num(plan.target), sym)}, not a percent of the balance, so re-basing would change nothing.</li><li>Switch the yearly target to % in Edit targets if you want it to follow the balance.</li></ul>;
  else body = <>
    <div className="tj-gt-ba"><div><small>{MONTHS[first]} target now</small><b>{money(t.month(first), sym)}</b></div><span>→</span><div className="is-to"><small>{MONTHS[first]} after</small><b>{money(next.month(first), sym)}</b></div></div>
    <ul className="tj-gt-rows">
      {r && <li>{money(r.left, sym)} left of the {money(t.yearly, sym)} year, spread over the months still open.</li>}
      {!r && <li>Months from {MONTHS[first]} on are worked out from today's {money(currentBalance(account), sym)} instead of the {money(t.start, sym)} you started {year} with.</li>}
      {m > 0 && <li>{MONTHS[0]} to {MONTHS[m - 1]} keep their targets.</li>}
      {heldNote}
      {nothing && <li className="is-warn">The months without a goal already match, so nothing would change.</li>}
    </ul>
  </>;
  const canApply = free.length > 0 && !fixed && !nothing;
  return <Sheet open={!!adjust?.open} onClose={onClose} layer={2} title={kind === 'replan' ? `Re-plan the rest of ${year}?` : 'Re-base from today’s balance?'} subtitle={kind === 'replan' ? 'What is left of the year is spread over the months that have not closed yet.' : 'Targets from this month on are worked out from today’s balance instead of the start of the year.'} footer={<div className="tj-gt-foot">
    <button type="button" className="tj-goals-btn" onClick={onClose}>{canApply ? 'Cancel' : 'Close'}</button>
    {canApply && <button type="button" className="tj-goals-save" disabled={ctx.readOnly} onClick={() => onConfirm(account, kind)}>{kind === 'replan' ? 'Re-plan' : 'Re-base'}</button>}
  </div>}>
    <div className="tj-gt">{body}</div>
  </Sheet>;
}
