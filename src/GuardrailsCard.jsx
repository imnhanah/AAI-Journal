import React from 'react';
import {Shield, ShieldAlert, ShieldCheck, ShieldX, TrendingUp} from 'lucide-react';
import {PACE_LABEL} from './guardrailsView.js';
import './guardrailsCard.css';

// Account goals & guardrails. Desktop and phone share one view model
// (guardrailsView) but each has its own layout.

export function grMoney(value, currency = 'USD', {sign = false, compact = false} = {}) {
  const number = Number(value) || 0;
  let text;
  try { text = new Intl.NumberFormat('en-US', {style:'currency', currency, notation:compact ? 'compact' : 'standard', minimumFractionDigits:compact ? 0 : 2, maximumFractionDigits:compact ? 1 : 2}).format(Math.abs(number)); }
  catch { text = `$${Math.abs(number).toFixed(2)}`; }
  if (number < 0) return `-${text}`;
  return sign && number > 0 ? `+${text}` : text;
}

const STATE_ICON = {ok:ShieldCheck, warn:ShieldAlert, stop:ShieldX, goals:TrendingUp};
const tone = value => Number(value) > 0 ? 'is-pos' : Number(value) < 0 ? 'is-neg' : '';

export function Ring({pct, size = 92, children}) {
  const radius = 42, length = 2 * Math.PI * radius;
  return <div className="tj-gr-ring" style={{width:size, height:size}}>
    <svg viewBox="0 0 100 100" aria-hidden="true"><circle className="tj-gr-ring-track" cx="50" cy="50" r={radius}/><circle className="tj-gr-ring-value" cx="50" cy="50" r={radius} strokeDasharray={length} strokeDashoffset={length * (1 - Math.min(1, Math.max(0, pct)))}/></svg>
    <div>{children}</div>
  </div>;
}

const limitTag = limit => limit.state === 'stop' ? 'Limit hit' : limit.used <= 0 ? 'Untouched' : `${Math.round(limit.pct * 100)}% used`;
const trades = count => `${count} trade${count === 1 ? '' : 's'}`;

function GoalRow({goal, currency, phone}) {
  const label = PACE_LABEL[goal.pace];
  return <div className={`tj-gr-goal is-${goal.tone}`}>
    <div className="tj-gr-goal-head"><strong>{phone ? goal.short : goal.title}</strong><b className={tone(goal.value)}>{grMoney(goal.value, currency, {sign:true})} <small>{phone ? '/' : 'of'} {grMoney(goal.target, currency, {compact:phone && goal.target >= 10000})}</small></b></div>
    <div className={`tj-gr-track ${goal.value < 0 ? 'is-below' : ''}`} role="progressbar" aria-label={`${goal.title} goal`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(goal.pct * 100)}>
      <i data-chart-fill="horizontal" style={{width:`${goal.pct * 100}%`}}/>
      {goal.pace !== 'done' && <u style={{left:`${goal.pacePct * 100}%`}} title="Where you'd be today on pace">{!phone && <span>Pace</span>}</u>}
    </div>
    <div className="tj-gr-goal-foot"><span>{goal.pace === 'done' ? `${grMoney(goal.over, currency, {compact:phone && goal.over >= 10000})} above goal` : `${grMoney(goal.toGo, currency, {compact:phone && goal.toGo >= 10000})} to ${phone ? 'go' : 'goal'}`}{phone ? '' : ` · ${trades(goal.trades)}`}</span><em className={`is-${goal.pace}`}>{label}</em></div>
  </div>;
}

export default function GuardrailsCard({view, currency = 'USD'}) {
  if (!view) return null;
  const Icon = STATE_ICON[view.state] || Shield;
  const layout = view.risk && view.goals.length ? 'full' : view.risk ? 'risk' : 'goals';
  return <section className="tj-card tj-panel tj-gr" data-state={view.state} data-layout={layout} aria-label="Account goals and guardrails">
    <div className="tj-gr-status">
      <div className="tj-gr-eyebrow"><span className="tj-gr-shield"><Icon size={17} aria-hidden="true"/></span>{view.risk ? 'Guardrails' : 'Goals'}</div>
      <h2 className="tj-gr-title"><span className="tj-gr-dot" aria-hidden="true"/>{view.title}</h2>
      <div className="tj-gr-room"><small>{view.roomLabel}</small><b>{grMoney(view.roomValue, currency)}</b><span>{view.note}</span></div>
      <div className="tj-gr-balance"><small>LIVE BALANCE</small><b>{grMoney(view.balance, currency)}</b></div>
      {view.risk && <div className="tj-gr-how" tabIndex={0}><span>How limits work</span><p role="tooltip">Limits use your live balance, not your starting balance. When one is hit, trade logging pauses until the next reset. Trade plans stay open for planning and review.</p></div>}
    </div>
    {view.risk && <div className="tj-gr-col tj-gr-limits-col">
      <header><span>Loss limits</span><small>From live balance</small></header>
      <div className="tj-gr-limits">{view.limits.map(limit => <div key={limit.key} className="tj-gr-limit" data-state={limit.state}>
        <Ring pct={limit.pct}><b>{grMoney(limit.left, currency)}</b><small>left</small></Ring>
        <div><h3>{limit.title}</h3><p>{grMoney(limit.used, currency)} used of {grMoney(limit.cap, currency)}</p><p>{trades(limit.trades)} · {limit.reset.charAt(0).toLowerCase()}{limit.reset.slice(1)}</p><span className="tj-gr-pill">{limitTag(limit)}</span></div>
      </div>)}</div>
    </div>}
    {view.goals.length > 0 && <div className="tj-gr-col tj-gr-goals-col">
      <header><span>Profit goals</span><small>Closed trades · tick shows today's pace</small></header>
      <div className="tj-gr-goals">{view.goals.map(goal => <GoalRow key={goal.key} goal={goal} currency={currency}/>)}</div>
    </div>}
  </section>;
}

export function PhoneGuardrailsCard({view, currency = 'USD'}) {
  if (!view) return null;
  const layout = view.risk && view.goals.length ? 'full' : view.risk ? 'risk' : 'goals';
  return <section className="tj-pgr" data-state={view.state} data-layout={layout} aria-label="Account goals and guardrails">
    <div className="tj-pgr-head">
      <Ring pct={view.ringPct} size={84}><b>{view.ringLabel || grMoney(view.roomValue, currency, {compact:view.roomValue >= 10000})}</b><small>{view.risk ? 'room' : 'of goal'}</small></Ring>
      <div><div className="tj-gr-eyebrow"><span className="tj-gr-dot" aria-hidden="true"/>{view.risk ? 'Guardrails' : 'Goals'}</div><h3>{view.title}</h3><p>{view.risk ? view.roomLabel : `${grMoney(view.roomValue, currency, {compact:view.roomValue >= 10000})} ${view.roomLabel.charAt(0).toLowerCase()}${view.roomLabel.slice(1)}`}</p></div>
    </div>
    {view.risk && <div className="tj-pgr-tiles">{view.limits.map(limit => <div key={limit.key} className="tj-pgr-tile" data-state={limit.state}>
      <small>{limit.title}</small><b>{grMoney(limit.left, currency)} left</b>
      <div className="tj-pgr-mini"><i data-chart-fill="horizontal" style={{width:`${limit.pct * 100}%`}}/></div>
      <em>{limitTag(limit)}</em>
    </div>)}</div>}
    {view.goals.length > 0 && <div className="tj-pgr-goals">{view.goals.map(goal => <GoalRow key={goal.key} goal={goal} currency={currency} phone/>)}</div>}
    <footer className="tj-pgr-foot"><span>Live balance</span><b>{grMoney(view.balance, currency)}</b></footer>
  </section>;
}
