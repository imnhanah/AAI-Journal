import React, {useEffect, useState} from 'react';
import {createPortal} from 'react-dom';
import {X} from 'lucide-react';
import GuardrailsCard, {PhoneGuardrailsCard, Ring, grMoney} from './GuardrailsCard.jsx';
import PhoneSheet from './PhoneSheet.jsx';
import './guardrailsRow.css';

// Every account that has loss limits or goals on, side by side in one row (up to four) so the page
// stays the same height. Tap a card to open that account's full card.
const LONG = {day:'Today', month:'Month'}, SHORT = {day:'D', month:'M'};
const pct = value => `${Math.round((Number(value) || 0) * 100)}%`;

function Bars({view, phone, count}) {
  const compact = phone && count >= 3, tiny = phone && count >= 4;
  const rows = view.limits.map(limit => ({key:limit.key, label:compact ? SHORT[limit.key] : LONG[limit.key], value:limit.pct, state:limit.state}));
  const goal = view.goals.find(item => item.key === 'month') || view.goals[0];
  if(goal) rows.push({key:`goal-${goal.key}`, label:compact ? 'G' : 'Goal', value:goal.pct, state:'goal'});
  return <div className={`tj-gcard-bars${tiny ? ' is-tiny' : ''}`}>{rows.map(row => <div key={row.key} className="tj-gcard-bar" data-state={row.state}>
    <span>{row.label}</span><div className="tj-gcard-track"><i data-chart-fill="horizontal" style={{width:`${Math.min(100, row.value * 100)}%`}}/></div><em>{pct(row.value)}</em>
  </div>)}</div>;
}

function Card({card, phone, count, onOpen}) {
  const {view, currency, name} = card;
  const small = phone && count >= 3;
  const room = view.ringLabel || grMoney(small ? Math.round(view.roomValue) : view.roomValue, currency, {compact:true});
  const size = phone ? (count === 2 ? 72 : count === 3 ? 58 : 48) : 72;
  const text = view.risk ? (view.state === 'stop' ? view.roomLabel : `${grMoney(view.roomValue, currency)} left`) : view.roomLabel;
  return <button type="button" className="tj-gcard" data-state={view.state} aria-label={`${name}: ${view.title}. Open details`} onClick={() => onOpen(card.id)}>
    <div className="tj-gcard-in">
      <div className="tj-gcard-head"><i aria-hidden="true">{String(name).trim().charAt(0).toUpperCase()}</i><span>{name}</span></div>
      <div className="tj-gcard-stat">
        <Ring pct={view.ringPct} size={size}><b>{room}</b></Ring>
        <div className="tj-gcard-text"><b><i aria-hidden="true"/>{view.title}</b><span>{text}</span></div>
      </div>
      <Bars view={view} phone={phone} count={count}/>
      <div className="tj-gcard-foot"><span>Live balance</span><b>{grMoney(view.balance, currency)}</b></div>
    </div>
  </button>;
}

function Dialog({open, title, onClose, children}) {
  useEffect(() => {
    if(!open) return undefined;
    const onKey = event => { if(event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  const host = typeof document === 'undefined' ? null : document.querySelector('.tj-root') || document.body;
  if(!open || !host) return null;
  return createPortal(<div className="tj-grow-dim" onMouseDown={event => { if(event.target === event.currentTarget) onClose(); }}>
    <div className="tj-grow-dialog" role="dialog" aria-modal="true" aria-label={title}>
      <header><b>{title}</b><button type="button" aria-label="Close" onClick={onClose}><X size={20}/></button></header>
      {children}
    </div>
  </div>, host);
}

export default function GuardrailsRow({cards = [], phone = false}) {
  const [openId, setOpenId] = useState(null);
  const shown = cards.slice(0, 4), current = shown.find(card => card.id === openId);
  if(!shown.length) return null;
  const Full = phone ? PhoneGuardrailsCard : GuardrailsCard;
  if(shown.length === 1) return <div className="tj-grow-single"><div className="tj-grow-name">{shown[0].name}</div><Full view={shown[0].view} currency={shown[0].currency}/></div>;
  const close = () => setOpenId(null);
  return <section className={`tj-grow${phone ? ' is-phone' : ''}`} data-n={shown.length} aria-label="Guardrails and goals by account">
    <div className="tj-grow-cards">{shown.map(card => <Card key={card.id} card={card} phone={phone} count={shown.length} onOpen={setOpenId}/>)}</div>
    {phone && shown.length >= 4 && <div className="tj-grow-key" aria-hidden="true"><span>Today</span><span>Month</span><span>Goal</span></div>}
    {phone
      ? <PhoneSheet open={!!current} title={current?.name || ''} subtitle="Goals and guardrails" onClose={close}><div className="tj-grow-sheet">{current && <PhoneGuardrailsCard view={current.view} currency={current.currency}/>}</div></PhoneSheet>
      : <Dialog open={!!current} title={current?.name || ''} onClose={close}>{current && <GuardrailsCard view={current.view} currency={current.currency}/>}</Dialog>}
  </section>;
}
