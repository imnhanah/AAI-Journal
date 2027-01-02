import React, {useMemo, useState} from 'react';
import {ChevronDown, ChevronRight, ChevronUp} from 'lucide-react';
import PhoneSheet from './PhoneSheet.jsx';
import PlanAdherenceCard from './PlanAdherenceCard.jsx';
import StackedExposureCard from './StackedExposureCard.jsx';
import {PhoneGuardrailsCard} from './GuardrailsCard.jsx';
import GuardrailsRow from './GuardrailsRow.jsx';
import {markupStatus} from './markupLifecycle.js';
import {currentRun, entryHours, executionScore, weekdayEdge, weeklyPnl} from './mobileAnalyticsTabs.js';
import {pulseBreakdown, pulseDrawdown, pulseMoney} from './mobileAnalyticsPulse.js';
import './mobileAnalyticsTabs.css';

const LIMIT = 5;
const tone = value => Number(value) > 0 ? 'pos' : Number(value) < 0 ? 'neg' : '';

export const ANALYTICS_TABS = [['overview', 'Overview'], ['performance', 'Edge'], ['rhythm', 'Rhythm'], ['guardrails', 'Risk']];

function Spot({label, value, sub, kind}) {
  return <div className={`tj-at-spot ${kind || ''}`}><small>{label}</small><b>{value}</b>{sub && <span>{sub}</span>}</div>;
}

function Head({title, note}) { return <div className="tj-pulse-section"><h2>{title}</h2>{note && <span>{note}</span>}</div>; }

function Row({row, index, maximum, currency}) {
  const [open, setOpen] = useState(false);
  const Chevron = open ? ChevronUp : ChevronDown;
  return <article className="tj-at-row">
    <button type="button" aria-expanded={open} onClick={() => setOpen(value => !value)}>
      <span className={`tj-at-rank ${index === 0 && Number(row.value) > 0 ? 'is-top' : ''}`}>{index + 1}</span>
      <span className="tj-at-copy"><b>{row.name}</b><small>{row.sub}</small></span>
      <span className={`tj-at-value ${tone(row.value)}`}>{pulseMoney(row.value, currency)}</span>
      <Chevron size={16} aria-hidden="true"/>
      <span className="tj-at-bar"><i className={Number(row.value) < 0 ? 'is-loss' : ''} style={{width:`${Math.max(4, Math.abs(Number(row.value) || 0) / maximum * 100)}%`}}/></span>
    </button>
    {open && <div className="tj-at-detail">{(row.details || []).map(item => <div key={item.label}><small>{item.label}</small><b className={item.tone}>{item.value}</b></div>)}</div>}
  </article>;
}

// A short ranked list on the page; everything else lives in a sheet so the page never grows.
function Ranked({title, note, rows, currency, empty}) {
  const [worstFirst, setWorstFirst] = useState(false), [all, setAll] = useState(false);
  const sorted = useMemo(() => [...rows].sort((a, b) => worstFirst ? a.value - b.value : b.value - a.value), [rows, worstFirst]);
  const maximum = Math.max(1, ...rows.map(row => Math.abs(Number(row.value) || 0)));
  const shown = sorted.slice(0, LIMIT), more = sorted.length - shown.length;
  const list = items => items.map((row, index) => <Row key={row.id} row={row} index={index} maximum={maximum} currency={currency}/>);
  return <>
    <Head title={title} note={note}/>
    {rows.length > 1 && <div className="tj-at-switch" role="group" aria-label={`${title} order`}>
      <button type="button" aria-pressed={!worstFirst} className={!worstFirst ? 'is-on' : ''} onClick={() => setWorstFirst(false)}>Best first</button>
      <button type="button" aria-pressed={worstFirst} className={worstFirst ? 'is-on' : ''} onClick={() => setWorstFirst(true)}>Worst first</button>
    </div>}
    <div className="tj-at-list">
      {shown.length ? list(shown) : <p className="tj-pulse-empty">{empty}</p>}
      {more > 0 && <button type="button" className="tj-at-more" onClick={() => setAll(true)}><span>Show {more} more</span><ChevronRight size={16} aria-hidden="true"/></button>}
    </div>
    <PhoneSheet open={all} title={title} subtitle={`${rows.length} in total`} onClose={() => setAll(false)}>
      <div className="tj-at-list tj-at-sheet-list">{list(sorted)}</div>
    </PhoneSheet>
  </>;
}

function Columns({rows, currency, label}) {
  const maximum = Math.max(1, ...rows.map(row => Math.abs(row.pnl)));
  return <div className="tj-at-cols" role="img" aria-label={label}>{rows.map(row => <div key={row.label}>
    <span className="tj-at-colbox"><i className={row.pnl < 0 ? 'is-loss' : ''} style={{height:`${row.count ? Math.max(6, Math.abs(row.pnl) / maximum * 100) : 0}%`, [row.pnl < 0 ? 'top' : 'bottom']:'50%'}}/></span>
    <small>{row.label}</small>
    <em className={tone(row.pnl)}>{row.count ? pulseMoney(row.pnl, currency, true).replace(/\.00$/, '') : '–'}</em>
  </div>)}</div>;
}

export function EdgeTab({source, trades, currency}) {
  const models = useMemo(() => pulseBreakdown('model', {...source, currency}), [source, currency]);
  const instruments = useMemo(() => pulseBreakdown('inst', {...source, currency}), [source, currency]);
  const plans = useMemo(() => pulseBreakdown('plan', {...source, currency, statusFor:markupStatus}), [source, currency]);
  const ordered = [...models].sort((a, b) => b.value - a.value);
  const best = ordered[0], worst = ordered.length > 1 ? ordered.at(-1) : null;
  const linked = trades.length ? Math.round(trades.filter(trade => trade.premarketMarkupId).length / trades.length * 100) : 0;
  return <>
    <div className="tj-at-spots">
      <Spot label="Best model" value={best?.name || '—'} sub={best ? pulseMoney(best.value, currency) : 'No models yet'} kind={best && best.value > 0 ? 'is-good' : ''}/>
      <Spot label="Trim first" value={worst && worst.value < 0 ? worst.name : '—'} sub={worst && worst.value < 0 ? pulseMoney(worst.value, currency) : 'Nothing losing'} kind={worst && worst.value < 0 ? 'is-bad' : ''}/>
    </div>
    <Ranked title="Entry models" note="Net P&L" rows={models} currency={currency} empty="Tag your trades with an entry model to see them here."/>
    <Ranked title="Instruments" note={instruments.length ? `${instruments.length} traded` : ''} rows={instruments} currency={currency} empty="No instruments yet."/>
    <Head title="Trade plans" note="Plan vs result"/>
    <div className="tj-at-spots"><Spot label="Plans linked" value={`${linked}%`} sub="of trades have a plan"/><Spot label="Plans" value={plans.length} sub="with a result"/></div>
    {plans.length > 0 && <Ranked title="Plan impact" note="Realised P&L" rows={plans} currency={currency} empty=""/>}
  </>;
}

export function RhythmTab({source, trades, currency}) {
  const days = useMemo(() => weekdayEdge(trades), [trades]);
  const hours = useMemo(() => entryHours(trades), [trades]);
  const weeks = useMemo(() => weeklyPnl(trades), [trades]);
  const sessions = useMemo(() => pulseBreakdown('session', {...source, currency}), [source, currency]);
  const run = useMemo(() => currentRun(trades), [trades]);
  const withTrades = days.filter(row => row.count > 0);
  const bestDay = withTrades.length ? withTrades.reduce((top, row) => row.pnl > top.pnl ? row : top) : null;
  const hourMax = Math.max(1, ...hours.map(row => Math.abs(row.pnl)));
  return <>
    <div className="tj-at-spots">
      <Spot label="Best day" value={bestDay ? bestDay.label : '—'} sub={bestDay ? pulseMoney(bestDay.pnl, currency) : 'No trades yet'} kind={bestDay && bestDay.pnl > 0 ? 'is-good' : ''}/>
      <Spot label="Current run" value={run.kind ? `${run.count} ${run.kind}${run.count === 1 ? '' : 's'}` : '—'} sub={run.kind === 'win' ? 'in a row' : run.kind === 'loss' ? 'in a row — take care' : 'No streak'} kind={run.kind === 'win' ? 'is-good' : run.kind === 'loss' ? 'is-bad' : ''}/>
    </div>
    <Head title="Weekday edge" note="Where results come from"/>
    <div className="tj-at-card">{withTrades.length ? <Columns rows={days} currency={currency} label="Net P&L for each weekday"/> : <p className="tj-pulse-empty">Log trades to see your weekdays.</p>}</div>
    <Ranked title="Sessions" note="Ranked by net P&L" rows={sessions} currency={currency} empty="No sessions logged yet."/>
    <Head title="Entry time" note="Hour you open trades"/>
    <div className="tj-at-card">{hours.length ? <>
      <div className="tj-at-hours" role="img" aria-label="Net P&L by the hour you open trades">{hours.map(row => <i key={row.hour} title={`${String(row.hour).padStart(2, '0')}:00 · ${row.count} trade${row.count === 1 ? '' : 's'}`} className={row.count ? (row.pnl < 0 ? 'is-loss' : 'is-gain') : ''} style={{'--heat':row.count ? `${Math.max(25, Math.abs(row.pnl) / hourMax * 100)}%` : '0%'}}/>)}</div>
      <div className="tj-at-axis"><span>{String(hours[0].hour).padStart(2, '0')}:00</span><span>{String(hours.at(-1).hour).padStart(2, '0')}:00</span></div>
    </> : <p className="tj-pulse-empty">Trades need an opening time to appear here.</p>}</div>
    <Head title="Weekly P&L" note={weeks.length ? `Last ${weeks.length} weeks` : ''}/>
    <div className="tj-at-card">{weeks.length ? <Columns rows={weeks.map(week => ({label:week.label, pnl:week.pnl, count:week.count}))} currency={currency} label="Net P&L for each week"/> : <p className="tj-pulse-empty">No weeks yet.</p>}</div>
  </>;
}

function ScoreRing({value}) {
  const radius = 40, length = 2 * Math.PI * radius;
  return <svg className="tj-at-ring" viewBox="0 0 96 96" aria-hidden="true"><circle cx="48" cy="48" r={radius} fill="none" stroke="var(--phone-track)" strokeWidth="9"/><circle cx="48" cy="48" r={radius} fill="none" stroke="var(--phone-chart)" strokeWidth="9" strokeLinecap="round" strokeDasharray={length} strokeDashoffset={length * (1 - value / 100)} transform="rotate(-90 48 48)"/><text x="48" y="55" textAnchor="middle">{value}</text></svg>;
}

export function RiskTab({trades, stats, equityData, guardrailCard, guardrailCards, currency, onOpenAccountSettings, growth = null}) {
  const {score, factors} = useMemo(() => executionScore(trades, stats), [trades, stats]);
  const drawdown = useMemo(() => pulseDrawdown(equityData), [equityData]);
  const verdict = score >= 75 ? 'Holding up well' : score >= 50 ? 'Room to tighten' : 'Needs attention';
  return <>
    <section className="tj-at-score"><ScoreRing value={score}/><div><small>Execution score</small><b>{verdict}</b><span>Rules followed and plans linked</span></div></section>
    <Head title="What drives it" note="Four factors"/>
    <div className="tj-at-card">{factors.map(factor => <div className="tj-at-factor" key={factor.label}><span>{factor.label}</span><div className="tj-at-meter"><i className={factor.value < 50 ? 'is-low' : ''} style={{width:`${factor.value}%`}}/></div><b>{factor.value}</b></div>)}</div>
    <Head title="Plan adherence" note="Rule checks"/>
    <div className="tj-at-card"><PlanAdherenceCard phone trades={trades} money={value => pulseMoney(value, currency)}/></div>
    <Head title="Stacked exposure" note="Same-way trades in a day"/>
    <div className="tj-at-card"><StackedExposureCard phone trades={trades} money={value => pulseMoney(value, currency)}/></div>
    <Head title="Guardrails" note="Caps from Account Settings"/>
    {guardrailCard ? <PhoneGuardrailsCard view={guardrailCard} currency={currency}/> : guardrailCards?.length ? <GuardrailsRow phone cards={guardrailCards}/> : <button type="button" className="tj-at-empty-action" onClick={() => onOpenAccountSettings?.()}><b>Set loss caps and goals</b><span>Add daily and monthly limits in Account Settings to track them here.</span><ChevronRight size={16} aria-hidden="true"/></button>}
    <Head title="Drawdown" note="From your balance peak"/>
    <div className="tj-at-card">{drawdown
      ? <><div className="tj-at-dd"><small>Below peak</small><b className="neg">{pulseMoney(-drawdown.amount, currency, false)}</b><span>{drawdown.percent.toFixed(1)}%</span></div><div className="tj-at-meter"><i className="is-low" style={{width:`${Math.min(100, drawdown.percent * 4)}%`}}/></div><div className="tj-at-axis"><span>At peak</span><span>Peak {pulseMoney(drawdown.peak, currency, false)}</span></div></>
      : <p className="tj-pulse-empty">You are at your balance peak.</p>}</div>
    {growth && <div className="tj-at-growth">{growth}</div>}
  </>;
}

// Three quick looks that open the tab with the full story.
export function OverviewJumps({source, trades, stats, currency, onTab}) {
  const models = pulseBreakdown('model', {...source, currency}).sort((a, b) => b.value - a.value);
  const instruments = pulseBreakdown('inst', {...source, currency}).sort((a, b) => b.value - a.value);
  const sessions = pulseBreakdown('session', {...source, currency}).sort((a, b) => b.value - a.value);
  const days = weekdayEdge(trades).filter(row => row.count > 0);
  const day = days.length ? days.reduce((top, row) => row.pnl > top.pnl ? row : top) : null;
  const {score} = executionScore(trades, stats);
  const jump = (id, title, a, b) => <button type="button" className="tj-at-jump" onClick={() => onTab(id)}><span><b>{title}</b><small>{a}</small><small>{b}</small></span><ChevronRight size={18} aria-hidden="true"/></button>;
  return <>
    <Head title="Explore" note="Tap to open"/>
    <div className="tj-at-jumps">
      {jump('performance', 'What you trade', `Best model ${models[0]?.name || '—'}`, `Best pair ${instruments[0]?.name || '—'}`)}
      {jump('rhythm', 'When you trade', `Best day ${day?.label || '—'}`, `Best session ${sessions[0]?.name || '—'}`)}
      {jump('guardrails', 'How you operate', `Execution score ${score}/100`, 'Limits, goals and drawdown')}
    </div>
  </>;
}
