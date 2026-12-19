import React, {useMemo, useState} from 'react';
import {currencySymbol, dueOf} from './goalsModel.js';
import {Sheet} from './goalsUi.jsx';
import {goalFinancialProgress} from './goalAccountProgress.js';
import './goalAccountProgress.css';

const amount = (value, currency) => value === null ? 'Unavailable' : `${value < 0 ? '−' : ''}${currencySymbol(currency)}${Math.abs(value).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})}`;
const pct = value => `${value.toLocaleString(undefined,{maximumFractionDigits:2})}%`;
const statusText = {exceeded:'Target exceeded',achieved:'Target achieved','in-progress':'In progress','no-target':'Set a profit target','separate-currencies':'Separate currencies',unavailable:'Account link unavailable'};
const accountName = row => row.solo || !row.workspaceName ? row.name : `${row.workspaceName} › ${row.name}`;

export default function GoalAccountProgress({goal, ctx, compact = false, showTitle = false, expanded = false}) {
  const [open, setOpen] = useState(false);
  const data = useMemo(() => goalFinancialProgress(goal, ctx), [goal, ctx.accounts, ctx.workspaces, ctx.accountFigures, ctx.goals, ctx.now, ctx.targetFor]);
  if (!data) return null;
  const names = data.rows.map(accountName).join(' + ') || 'Linked account unavailable';
  const money = value => amount(value,data.currency);
  const details = event => { event.stopPropagation(); setOpen(true); };
  if (compact) return <div className="tj-goals-linked-mini" aria-label={`Linked accounts for ${goal.title}`}>
    {showTitle && <b>{goal.title}</b>}
    <span className="tj-goals-linked-names">{names}</span>
    <span>{data.mixed ? data.rows.map(row => `${row.currency} ${amount(row.currentBalance,row.currency)}`).join(' · ') : `Balance ${money(data.currentBalance)}`}</span>
    {data.target !== null && <span><b>{money(data.actual)}</b> of {money(data.target)} profit · {pct(data.percentage)}{data.surplus > 0 ? ` · ${money(data.surplus)} above target` : ` · ${money(data.remaining)} to go`}</span>}
    {!data.complete && <span className="tj-goals-linked-warning">A saved account link is unavailable.</span>}
    <button type="button" className="tj-goals-linked-open" onClick={details} onDragStart={event => event.stopPropagation()}>View account details</button>
    <Sheet open={open} onClose={() => setOpen(false)} title={goal.title} subtitle="Linked accounts · Trading profit" wide footer={<button type="button" className="tj-goals-btn" onClick={() => setOpen(false)}>Close</button>}>
      <GoalAccountProgress goal={goal} ctx={ctx} expanded/>
    </Sheet>
  </div>;
  const showMoney = !data.mixed && data.complete && data.target !== null;
  const now0 = ctx.now ? new Date(ctx.now.getFullYear(), ctx.now.getMonth(), ctx.now.getDate()) : new Date();
  const daysLeft = data.finished || data.future ? 0 : Math.max(0, Math.round((dueOf(goal) - now0) / 86400000) + 1);
  const pace = daysLeft > 0 && data.remaining > 0 ? data.remaining / daysLeft : 0;
  const bar = Math.max(0, Math.min(100, data.percentage || 0));
  const content = <section className="tj-goals-lk" aria-label={`Trading profit for ${goal.title}`}>
    {data.target !== null && <div className="tj-goals-lk-hero">
      <div className="tj-goals-lk-big"><strong>{money(data.actual)}</strong><span>of {money(data.target)} profit</span>{data.carried > 0 && <em>+{money(data.carried)} carried</em>}</div>
      <div className="tj-goals-lk-track" role="progressbar" aria-label="Trading profit target" aria-valuemin={0} aria-valuemax={100} aria-valuenow={bar} aria-valuetext={`${pct(data.percentage)} achieved; ${money(data.actual)} of ${money(data.target)}`}><i style={{width: `${bar}%`}}/></div>
      <div className="tj-goals-lk-sub"><b>{pct(data.percentage)}</b> done · {data.surplus > 0 ? <><b>{money(data.surplus)}</b> above target</> : <><b>{money(data.remaining)}</b> to go</>}{daysLeft > 0 && <> · {daysLeft} day{daysLeft === 1 ? '' : 's'} left</>}{pace > 0 && <> · about <b>{money(pace)}</b> a day</>}</div>
    </div>}
    {data.state === 'no-target' && <p className="tj-goals-lk-note">Set a profit target to track this goal.</p>}
    {!data.complete && <p className="tj-goals-lk-note is-warn">A linked account is unavailable or inactive. Its saved link is kept.</p>}
    {data.mixed && <p className="tj-goals-lk-note">Different currencies stay separate, so no combined figures are shown.</p>}
    <div className="tj-goals-lk-accs">{data.rows.map(row => { const t = row.target > 0, done = t && row.actual >= row.target, w = t ? Math.max(0, Math.min(100, row.actual / row.target * 100)) : 0; return <div className="tj-goals-lk-acc" key={row.id}>
      <div className="tj-goals-lk-r"><b>{accountName(row)}</b>{t && <span className={done ? 'is-ok' : 'is-behind'}>{done ? 'Done' : 'Behind'}</span>}</div>
      {t && <div className="tj-goals-lk-mini"><i style={{width: `${w}%`}}/></div>}
      <div className="tj-goals-lk-f"><span><b>{amount(row.actual, row.currency)}</b>{t ? ` of ${amount(row.target, row.currency)}` : ' profit'}</span><span>Bal <b>{amount(row.currentBalance, row.currency)}</b></span></div>
    </div>; })}</div>
    {showMoney && <div className="tj-goals-lk-foot"><span>Combined balance <b>{money(data.currentBalance)}</b></span><span>{data.future ? 'Projected at goal' : 'Expected at goal'} <b>{money(data.goalBalance)}</b></span></div>}
    {data.finished && <p className="tj-goals-lk-note">This period is closed. Balances may include later trades.</p>}
  </section>;
  return content;
}
