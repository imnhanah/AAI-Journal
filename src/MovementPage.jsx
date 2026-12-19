import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowRight, ArrowRightLeft, ArrowUp, Banknote, Check, ChevronDown, ChevronLeft, Landmark, LineChart, MoreHorizontal, Shield, Smartphone, Wallet } from 'lucide-react';
import { ThemeDate } from './JournalControls';
import { DECIMAL_INPUT_MODE } from './mobileFinanceConstants.js';
import { depositBlockText } from './useDepositCheck.js';
import './movementPage.css';

// "New movement" as a full desktop page inside Finance: the steps on the left, a live receipt on the right.
// It drives the same Finance state (p.type, p.amount, …) and the same save as the old drawer.
const KINDS = {
  deposit: { label:'Add funds', sub:'Money coming into trading', Icon:ArrowDown, done:'Add' },
  withdrawal: { label:'Withdraw', sub:'Money leaving an account', Icon:ArrowUp, done:'Withdraw' },
  transfer: { label:'Move to savings', sub:'Set profit aside', Icon:ArrowRightLeft, done:'Move' },
};
// Where the money came from or went: kept in the movement's note, so nothing about storage changes.
export const OUTSIDE = [['bank', 'Bank', Landmark], ['momo', 'Mobile money', Smartphone], ['broker', 'Broker', LineChart], ['cash', 'Cash', Banknote], ['other', 'Other', MoreHorizontal]];
export const outsideNote = (type, label, note) => [label ? `${type === 'deposit' ? 'From' : 'To'}: ${label}` : '', String(note || '').trim()].filter(Boolean).join(' · ');
const isoDay = (offset = 0) => { const day = new Date(); day.setDate(day.getDate() + offset); return new Date(day.getTime() - day.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const initials = (name) => { const words = String(name || '').trim().split(/\s+/).filter(Boolean); return (words.length > 1 ? words[0][0] + words[1][0] : String(name || '?').slice(0, 2)).toUpperCase(); };

function Picker({ label, open, onToggle, children, avatar, name, detail, kind, fixed = false }) {
  return <div className="mv-endw">
    {fixed
      ? <div className={`mv-end is-${kind}`}><span className="mv-av">{avatar}</span><span className="mv-tx"><small>{label}</small><b>{name}</b>{detail && <span>{detail}</span>}</span></div>
      : <button type="button" className={`mv-end is-pick is-${kind} ${open ? 'is-open' : ''}`} aria-expanded={open} onClick={(event) => { event.stopPropagation(); onToggle(); }}>
        <span className="mv-av">{avatar}</span><span className="mv-tx"><small>{label}</small><b>{name}</b>{detail && <span>{detail}</span>}</span><span className="mv-chev"><ChevronDown size={13}/></span>
      </button>}
    {open && <div className="mv-menu" onClick={(event) => event.stopPropagation()}>{children}</div>}
  </div>;
}

function Option({ on, onPick, avatar, name, detail }) {
  return <button type="button" role="option" aria-selected={on} className={on ? 'is-on' : ''} onClick={onPick}>
    <span className="mv-mi">{avatar}</span><span className="mv-mn">{name}{detail && <em>{detail}</em>}</span>{on && <Check size={14} className="mv-ck"/>}
  </button>;
}

export default function MovementPage({ p, amountRef, saving, error, depositBlock, onCancel, onSubmit, balanceAmountOf = () => null, savingsBalanceOf = () => null }) {
  const [menu, setMenu] = useState(null);
  const [outside, setOutside] = useState(null);
  const pageRef = useRef(null);
  useEffect(() => { pageRef.current?.scrollIntoView?.({ block:'start' }); }, []);
  useEffect(() => { if (!menu) return undefined; const close = () => setMenu(null); document.addEventListener('click', close); return () => document.removeEventListener('click', close); }, [menu]);
  useEffect(() => { setMenu(null); }, [p.type, p.source]);
  const kind = KINDS[p.type] || KINDS.deposit;
  const money = (value) => String(p.money(value)).replace(/^\+/, '');
  const amount = Number(p.amount) || 0;
  const balance = p.balances.find((item) => item.id === p.balanceId) || p.balances[0] || null;
  const accountName = balance?.name || 'Primary account';
  const accountNow = balanceAmountOf(balance?.id ?? null);
  const saved = p.allSavings.find((item) => item.id === p.savingsId) || null;
  const savedNow = saved ? savingsBalanceOf(saved.id) : null;
  const planned = saved ? p.savings.find((item) => item.id === saved.id)?.allocation?.remaining : null;
  const fromSavings = p.type === 'withdrawal' && p.source === 'savings';
  const out = OUTSIDE.find(([id]) => id === outside) || null;
  const today = isoDay(0), yesterday = isoDay(-1);
  const toggle = (id) => setMenu((value) => value === id ? null : id);
  const chosen = (id) => { setMenu(null); return id; };

  const accountEnd = (label, side) => <Picker label={label} kind="acc" open={menu === side} onToggle={() => toggle(side)} fixed={p.balances.length < 2}
    avatar={initials(accountName)} name={accountName} detail={accountNow != null ? money(accountNow) : null}>
    <small>Choose trading account</small>
    {p.balances.map((item) => { const now = balanceAmountOf(item.id); return <Option key={item.id} on={item.id === balance?.id} onPick={() => { p.onBalance(chosen(item.id)); }} avatar={initials(item.name)} name={item.name} detail={now != null ? money(now) : null}/>; })}
  </Picker>;
  const savingsEnd = (label, side) => p.allSavings.length
    ? <Picker label={label} kind="sav" open={menu === side} onToggle={() => toggle(side)} fixed={p.allSavings.length < 2}
      avatar={initials(saved?.name || 'Savings')} name={saved?.name || 'Choose savings account'} detail={savedNow != null ? money(savedNow) : null}>
      <small>Choose savings account</small>
      {p.allSavings.map((item) => { const now = savingsBalanceOf(item.id); return <Option key={item.id} on={item.id === saved?.id} onPick={() => { p.onSavings(chosen(item.id)); }} avatar={initials(item.name)} name={item.name} detail={[now != null ? money(now) : '', item.allocationPct ? `${item.allocationPct}% of profit` : ''].filter(Boolean).join(' · ')}/>; })}
    </Picker>
    : <div className="mv-endw"><button type="button" className="mv-end is-empty" onClick={() => p.onManageSavings?.()}><span className="mv-av"><Wallet size={15}/></span><span className="mv-tx"><small>{label}</small><b>No savings account yet</b><span>Add one first</span></span></button></div>;
  const outsideEnd = (label) => {
    const OutIcon = out?.[2] || Landmark;
    return <Picker label={label} kind="ext" open={menu === 'ext'} onToggle={() => toggle('ext')} avatar={<OutIcon size={15}/>} name={out ? out[1] : 'Outside the journal'} detail={out ? 'Saved in the note' : 'Tap to say where'}>
      <small>{p.type === 'deposit' ? 'Where did the money come from?' : 'Where did the money go?'}</small>
      {OUTSIDE.map(([id, name, Icon]) => <Option key={id} on={id === outside} onPick={() => { setMenu(null); setOutside(id === outside ? null : id); }} avatar={<Icon size={14}/>} name={name}/>)}
    </Picker>;
  };
  const joint = <div className="mv-joint" aria-hidden="true"><span><ArrowRight size={15}/></span></div>;
  const flow = p.type === 'deposit' ? <>{outsideEnd('From')}{joint}{accountEnd('Into', 'to')}</>
    : p.type === 'transfer' ? <>{accountEnd('From', 'from')}{joint}{savingsEnd('Into savings', 'to')}</>
    : <>{fromSavings ? savingsEnd('From savings', 'from') : accountEnd('From', 'from')}{joint}{outsideEnd('To')}</>;

  // One row for each account this movement changes.
  const changes = [];
  if (p.type === 'deposit' && accountNow != null) changes.push(['acc', accountName, accountNow, amount]);
  if (p.type === 'transfer') { if (accountNow != null) changes.push(['acc', accountName, accountNow, -amount]); if (saved && savedNow != null) changes.push(['sav', saved.name, savedNow, amount]); }
  if (p.type === 'withdrawal') { if (fromSavings && saved && savedNow != null) changes.push(['sav', saved.name, savedNow, -amount]); if (!fromSavings && accountNow != null) changes.push(['acc', accountName, accountNow, -amount]); }
  const overdraw = changes.some(([, , now, change]) => now + change < -0.000001);
  const fromName = p.type === 'deposit' ? (out?.[1] || 'Outside') : fromSavings ? (saved?.name || 'Savings') : accountName;
  const toName = p.type === 'deposit' ? accountName : p.type === 'transfer' ? (saved?.name || 'Savings') : (out?.[1] || 'Outside');
  const fullNote = p.type === 'transfer' ? String(p.note || '').trim() : outsideNote(p.type, out?.[1], p.note);
  const action = !(amount > 0) ? kind.label : p.type === 'deposit' ? `Add ${money(amount)} to ${accountName}` : p.type === 'transfer' ? `Move ${money(amount)} to ${saved?.name || 'savings'}` : `Withdraw ${money(amount)}`;
  const dateLabel = p.date === today ? 'Today' : p.date === yesterday ? 'Yesterday' : p.date;
  const KindIcon = kind.Icon;

  return <section ref={pageRef} className={`mv is-${p.type}`} aria-labelledby="mv-title"
    onKeyDown={(event) => { if (event.key === 'Enter' && event.target.tagName === 'INPUT' && event.target.type !== 'date') { event.preventDefault(); onSubmit(fullNote); } }}>
    <div className="mv-wrap">
      <header className="mv-head">
        <button type="button" className="mv-back" onClick={onCancel} disabled={saving}><ChevronLeft size={15}/>Finance</button>
        <h1 id="mv-title">New movement</h1>
        <p>Record money moving in, out, or into savings. It never changes your trading statistics.</p>
      </header>
      <div className="mv-cols">
        <div className="mv-left">
          <section className="mv-card">
            <h2><span>1</span>What are you recording?</h2>
            <div className="mv-kinds" role="radiogroup" aria-label="Movement type">{Object.entries(KINDS).map(([type, item]) => <button type="button" key={type} role="radio" aria-checked={p.type === type} className={`is-${type}`} onClick={() => p.onType(type)}><i><item.Icon size={15}/></i><span><b>{item.label}</b><small>{item.sub}</small></span></button>)}</div>
          </section>
          <section className="mv-card">
            <h2><span>2</span>Where is it going?</h2>
            {p.type === 'withdrawal' && <div className="mv-src" role="radiogroup" aria-label="Withdraw from">{[['trading', 'From trading'], ['savings', 'From savings']].map(([id, label]) => <button type="button" key={id} role="radio" aria-checked={p.source === id} onClick={() => p.onSource(id)}>{label}</button>)}</div>}
            <div className="mv-flow">{flow}</div>
          </section>
          <section className="mv-card">
            <h2><span>3</span>How much?</h2>
            <div className="mv-amt">
              <label><em>{p.currency === 'USD' ? '$' : p.currency}</em><input ref={amountRef} aria-label={`Movement amount in ${p.currency}`} type="number" inputMode={DECIMAL_INPUT_MODE} min="0.01" step="0.01" placeholder="0.00" value={p.amount} onChange={(event) => p.onAmount(event.target.value)} onBlur={(event) => { const value = Number(event.target.value); if (value > 0) p.onAmount(value.toFixed(2)); }}/></label>
              <div className="mv-qk">
                {p.type === 'transfer' && planned > 0 && <button type="button" className="is-plan" onClick={() => p.onAmount(planned.toFixed(2))}>Planned {money(planned)}</button>}
                {[10, 25, 50, 100].map((value) => <button type="button" key={value} onClick={() => p.onAmount(value.toFixed(2))}>{money(value)}</button>)}
              </div>
            </div>
            {depositBlock && <div className="mv-block" role="alert"><span><Shield size={18}/></span><div><b>{depositBlock.reason === 'active-cap' ? 'Deposits are closed' : 'Above the challenge limit'}</b><p>{depositBlockText(depositBlock, p.money)}</p>{depositBlock.reason !== 'active-cap' && depositBlock.maximum > 0 && <button type="button" onClick={() => p.onAmount(String(depositBlock.maximum))}>Use {money(depositBlock.maximum)}</button>}</div></div>}
          </section>
          <section className="mv-card">
            <h2><span>4</span>When</h2>
            <div className="mv-det">
              <div className="mv-drow"><small>Date</small><div className="mv-dates">
                <button type="button" aria-pressed={p.date === today} onClick={() => p.onDate(today)}>Today</button>
                <button type="button" aria-pressed={p.date === yesterday} onClick={() => p.onDate(yesterday)}>Yesterday</button>
                <span className="mv-pickd"><ThemeDate value={p.date} onChange={(event) => p.onDate(event.target.value)} label="Movement date"/></span>
              </div></div>
              <div className="mv-drow"><small>Note</small><div className="mv-notew">
                {p.type !== 'transfer' && out && <span className="mv-tag">{p.type === 'deposit' ? 'From' : 'To'}: {out[1]}</span>}
                <input className="mv-note" aria-label="Movement note" value={p.note} placeholder="Optional, e.g. monthly top-up" onChange={(event) => p.onNote(event.target.value)}/>
              </div></div>
            </div>
          </section>
        </div>

        <aside className="mv-rc" aria-label="Movement summary">
          <div className="mv-rh">
            <span className="mv-ic"><KindIcon size={20}/></span>
            <small>{kind.label}</small>
            <strong>{money(amount)}</strong>
            <span>{fromName} → {toName}</span>
          </div>
          <div className="mv-tear" aria-hidden="true"/>
          <dl><dt>Date</dt><dd>{dateLabel}</dd><dt>Note</dt><dd>{fullNote || '—'}</dd></dl>
          {amount > 0 && changes.length > 0 && <div className="mv-res">
            <h3>After this</h3>
            {changes.map(([type, name, now, change]) => <div className="mv-rrow" key={`${type}-${name}`}>
              <span className={`mv-rav is-${type}`}>{initials(name)}</span>
              <span className="mv-rnm"><b>{name}</b><small>now {money(now)}</small></span>
              <span className="mv-rnw"><b className={now + change < 0 ? 'is-neg' : ''}>{money(now + change)}</b><em className={change > 0 ? 'is-up' : 'is-down'}>{change > 0 ? '+' : '−'}{money(Math.abs(change))}</em></span>
            </div>)}
            {overdraw && <p className="mv-warn">That is more than this account holds. You will be asked to confirm.</p>}
          </div>}
          {error && <p className="mv-err" role="alert">{error}</p>}
          <div className="mv-act">
            <button type="button" className="mv-btn is-go" disabled={saving || !!depositBlock || p.readOnly} onClick={() => onSubmit(fullNote)}>{saving ? 'Saving…' : action}</button>
            <button type="button" className="mv-btn" disabled={saving} onClick={onCancel}>Cancel</button>
          </div>
        </aside>
      </div>
    </div>
  </section>;
}
