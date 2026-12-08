import React, { useState } from 'react';
import { ArrowDown, ArrowUp, ChevronDown, Minus, TrendingDown, TrendingUp, Trophy } from 'lucide-react';
import './weeklyChallenge.css';

const word = count => `${Math.abs(count)} ${Math.abs(count) === 1 ? 'level' : 'levels'}`;
const place = (value, low, span) => Math.round((value - low) / span * 100);

// One challenge, one track: last week's starting level, this week's starting level, and where it stands now.
function WeekTrack({ row, money }) {
  const known = [row.last, row.start, row.now].filter(value => value != null);
  const low = Math.min(...known) - 1, span = Math.max(...known) + 1 - low;
  const lastAt = row.last == null ? null : place(row.last, low, span), startAt = place(row.start, low, span), nowAt = place(row.now, low, span);
  const tone = row.delta > 0 ? 'is-up' : row.delta < 0 ? 'is-down' : 'is-flat';
  // Last week gets its own colour, so a red fall and a green climb can sit on one track.
  const moved = row.lastDelta != null && row.lastDelta !== 0;
  const was = !moved ? 'was-flat' : row.lastDelta > 0 ? 'was-up' : 'was-down';
  // Last week and the start level sit above the line; Now sits below it with a thin tick, so they never collide.
  const shift = at => `translateX(${at > 80 ? '-100%' : at < 20 ? '0%' : '-50%'})`;
  const change = row.delta > 0 ? `+${word(row.delta)}` : row.delta < 0 ? `-${word(row.delta)}` : 'Holding';
  return <article className={`tj-wk-card ${tone} ${was}`}>
    <header>
      <span className="tj-wk-icon" aria-hidden="true"><Trophy size={15}/></span>
      <span className="tj-wk-name"><strong>{row.name}</strong><small>{row.mode}</small></span>
      <b className="tj-wk-change">{row.delta > 0 && <ArrowUp size={12} aria-hidden="true"/>}{row.delta < 0 && <ArrowDown size={12} aria-hidden="true"/>}{change}</b>
    </header>
    <div className="tj-wk-track" role="img" aria-label={`${row.name}: ${row.last != null ? `level ${row.last} a week ago, ` : ''}level ${row.start} at the start of the week, level ${row.now} now`}>
      <i className="tj-wk-rail"/>
      {moved && <i className="tj-wk-past" style={{ left: `${Math.min(lastAt, startAt)}%`, width: `${Math.abs(startAt - lastAt)}%` }}/>}
      {row.delta !== 0 && <i className="tj-wk-fill" style={{ left: `${Math.min(startAt, nowAt)}%`, width: `${Math.abs(nowAt - startAt)}%` }}/>}
      {moved && <><i className="tj-wk-dot is-last" style={{ left: `${lastAt}%` }}/><span className="tj-wk-tag is-last" style={{ left: `${lastAt}%`, transform: shift(lastAt) }}>L{row.last}</span></>}
      <i className="tj-wk-dot is-start" style={{ left: `${startAt}%` }}/>
      <span className="tj-wk-tag is-start" style={{ left: `${startAt}%`, transform: shift(startAt) }}>L{row.start}</span>
      <i className={`tj-wk-dot is-now ${row.delta === 0 ? '' : 'is-live'}`} style={{ left: `${nowAt}%` }}/>
      <i className="tj-wk-tick" style={{ left: `${nowAt}%` }}/>
      <span className="tj-wk-tag is-now" style={{ left: `${nowAt}%`, transform: shift(nowAt) }}>Now L{row.now}</span>
    </div>
    {row.risk != null && row.target != null && <div className="tj-wk-risk">
      <span><small>Level {row.now} risk</small><b>{money(row.risk)}</b></span>
      <span><small>Level {row.now} target</small><b>{money(row.target)}</b></span>
    </div>}
    <footer>
      <span className="tj-wk-was">{row.last == null ? (row.startedThisWeek ? 'Started this week' : 'Last week: not started') : <>Last week <b>{row.lastDelta > 0 && <ArrowUp size={11} aria-hidden="true"/>}{row.lastDelta < 0 && <ArrowDown size={11} aria-hidden="true"/>}{row.last} → {row.start}</b></>}</span>
      <span className="tj-wk-is">This week <b>{row.delta > 0 && <ArrowUp size={11} aria-hidden="true"/>}{row.delta < 0 && <ArrowDown size={11} aria-hidden="true"/>}{row.start} → {row.now}</b></span>
    </footer>
  </article>;
}

// weekly = { rows, label, lastTotal, money }. Two challenges show; the rest scroll inside the panel.
export default function WeeklyChallengePanel({ weekly }) {
  const [more, setMore] = useState(false);
  const rows = weekly?.rows || [];
  if (!rows.length) return null;
  const shown = more ? rows : rows.slice(0, 2);
  const money = weekly.money || (value => `$${Number(value).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
  const known = rows.some(row => row.lastDelta != null);
  const total = weekly.lastTotal;
  // Last week is always told, not just on the first routine of the week.
  const look = !known ? { tone: 'is-flat', Icon: Minus, title: 'Your first week.', text: 'Here is where each challenge begins today.' }
    : total > 0 ? { tone: 'is-up', Icon: TrendingUp, title: `Last week you moved up ${word(total)}.`, text: 'Same process again this week. Protect what you built.' }
    : total < 0 ? { tone: 'is-down', Icon: TrendingDown, title: `Last week you stepped back ${word(total)}.`, text: 'Reset, trade the plan, and win the levels back.' }
    : { tone: 'is-flat', Icon: Minus, title: 'Last week you held your levels.', text: 'Steady is fine. Look for the next step up.' };
  return <aside className="tj-wk" aria-label="Weekly challenge progress">
    <header className="tj-wk-head"><small>Your week</small><span>{weekly.label}</span></header>
    <div className={`tj-wk-new ${look.tone}`}><span className="tj-wk-new-icon" aria-hidden="true"><look.Icon size={16}/></span><div><strong>{look.title}</strong><p>{look.text}</p></div></div>
    <div className="tj-wk-list">
      {shown.map(row => <WeekTrack key={row.id} row={row} money={money}/>)}
      {rows.length > 2 && <button type="button" className="tj-wk-more" aria-expanded={more} onClick={() => setMore(value => !value)}>{more ? 'Show fewer' : `Show ${rows.length - 2} more`}<ChevronDown size={15} className={more ? 'is-open' : ''} aria-hidden="true"/></button>}
    </div>
  </aside>;
}
