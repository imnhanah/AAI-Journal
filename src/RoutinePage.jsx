import React, { useEffect, useState } from 'react';
import { Activity, ArrowUpRight, BarChart2, Check, ChevronDown, Heart, Minus, Moon, Newspaper, ShieldCheck, TrendingDown, TrendingUp, Trophy, Utensils, VolumeX, WalletCards, Wind } from 'lucide-react';
import { activeRoutineItems, REQUIRE_ALL, resetCountdown, routineDayKey, routineProgress } from './dailyRoutine';
import { getCalendarWindow } from './forexFactory';
import { archivedNewsEvents } from './newsArchive';
import RoutineAccounts from './RoutineAccounts.jsx';
import './routinePage.css';

const ICONS = { slept_enough:Moon, ate_water:Utensils, moved:Activity, quiet_minute:Wind, phone_desk:VolumeX, looked_chart:BarChart2, read_news:Newspaper, checked_accounts:WalletCards, reviewed_rules:ShieldCheck, accepted_risk:Heart };
const GROUPS = [['before', 'Before the chart', 'Body and mind first'], ['pretrade', 'Pre-trade', 'Know the market before you mark it']];
const SESSIONS = [['ASIA', 'Asia'], ['LONDON', 'London'], ['NY AM', 'New York AM'], ['NY PM', 'New York PM']];
const word = (n) => `${Math.abs(n)} ${Math.abs(n) === 1 ? 'level' : 'levels'}`;
const signed = (n) => n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : '±0';
const tone = (n) => n > 0 ? 'is-up' : n < 0 ? 'is-down' : 'is-flat';
const RING = 2 * Math.PI * 40;

// One challenge: last week next to this week, then a track from last week's level to now.
function ChallengeCard({ row }) {
  const lastMove = row.lastDelta ?? null, weekMove = row.delta || 0;
  const known = [row.last, row.start, row.now].filter((value) => value != null);
  const low = Math.min(...known) - 1, span = Math.max(...known) + 1 - low;
  const at = (value) => Math.round((value - low) / span * 100);
  const lastAt = row.last == null ? null : at(row.last), startAt = at(row.start), nowAt = at(row.now);
  return <article className={`rp-ch ${tone(weekMove)}`}>
    <header>
      <span className="rp-ch-icon" aria-hidden="true"><Trophy size={15}/></span>
      <span className="rp-ch-name"><b>{row.name}</b>{row.mode && <small>{row.mode}</small>}</span>
      <em className={`rp-ch-badge ${tone(weekMove)}`}>{weekMove ? `${signed(weekMove)} this week` : 'Holding'}</em>
    </header>
    <div className="rp-ch-cmp">
      <div><small>Last week</small>{row.last == null
        ? <><b>—</b><em className="is-flat">{row.startedThisWeek ? 'Started this week' : 'Not started'}</em></>
        : <><b>L{row.last} <span>→</span> L{row.start}</b><em className={tone(lastMove)}>{lastMove ? `${signed(lastMove)} ${Math.abs(lastMove) === 1 ? 'level' : 'levels'}` : 'Held'}</em></>}</div>
      <div className="is-now"><small>This week</small><b>L{row.start} <span>→</span> L{row.now}</b><em className={tone(weekMove)}>{weekMove ? `${signed(weekMove)} so far` : 'Holding so far'}</em></div>
    </div>
    <div className="rp-ch-track" role="img" aria-label={`${row.name}: ${row.last != null ? `level ${row.last} a week ago, ` : ''}level ${row.start} at the start of the week, level ${row.now} now`}>
      <i className="rp-ch-rail"/>
      {lastMove ? <i className="rp-ch-past" style={{ left:`${Math.min(lastAt, startAt)}%`, width:`${Math.abs(startAt - lastAt)}%` }}/> : null}
      {weekMove ? <i className="rp-ch-fill" style={{ left:`${Math.min(startAt, nowAt)}%`, width:`${Math.abs(nowAt - startAt)}%` }}/> : null}
      {lastMove ? <i className="rp-ch-dot" style={{ left:`${lastAt}%` }}/> : null}
      {lastMove && row.last !== row.now ? <span className="rp-ch-tag" style={{ left:`${lastAt}%` }}>L{row.last}</span> : null}
      <i className="rp-ch-dot is-start" style={{ left:`${startAt}%` }}/>
      {weekMove ? <span className="rp-ch-tag" style={{ left:`${startAt}%` }}>L{row.start} start</span> : null}
      <i className="rp-ch-dot is-now" style={{ left:`${nowAt}%` }}/>
      <span className="rp-ch-tag is-now" style={{ left:`${nowAt}%` }}>Now L{row.now}</span>
    </div>
  </article>;
}

function ChallengeWeek({ weekly }) {
  const [more, setMore] = useState(false);
  const rows = weekly?.rows || [];
  if (!rows.length) return null;
  const shown = more ? rows : rows.slice(0, 2);
  const known = rows.some((row) => row.lastDelta != null), total = weekly.lastTotal || 0;
  const look = !known ? { cls:'is-flat', Icon:Minus, text:'Your first week. Here is where each challenge begins.' }
    : total > 0 ? { cls:'is-up', Icon:TrendingUp, text:`Last week you moved up ${word(total)}. Same process again, protect what you built.` }
    : total < 0 ? { cls:'is-down', Icon:TrendingDown, text:`Last week you stepped back ${word(total)}. Reset, trade the plan, win them back.` }
    : { cls:'is-flat', Icon:Minus, text:'Last week you held your levels. Look for the next step up.' };
  return <section className="rp-week" aria-label="Challenge week">
    <header className="rp-week-head">
      <div><small>Your challenge week</small><b>{weekly.label}</b></div>
      <p className={look.cls}><span aria-hidden="true"><look.Icon size={15}/></span>{look.text}</p>
    </header>
    <div className={`rp-week-grid ${rows.length === 1 ? 'is-one' : ''}`}>{shown.map((row) => <ChallengeCard key={row.id} row={row}/>)}</div>
    {rows.length > 2 && <button type="button" className="rp-week-more" aria-expanded={more} onClick={() => setMore((value) => !value)}>{more ? 'Show fewer' : `Show ${rows.length - 2} more ${rows.length - 2 === 1 ? 'challenge' : 'challenges'}`}<ChevronDown size={14} aria-hidden="true"/></button>}
  </section>;
}

// The Start Day routine as a full desktop page. Same props and save path as the old side panel.
export default function RoutinePage({ entryKind = 'markup', routine, firstName, sessionFor, accountSummary, weekly, onSave, onClose, onEdit, onNews, continueOnly = false, saveAndOpenMarkup = false }) {
  const [now, setNow] = useState(() => new Date());
  const [ticked, setTicked] = useState(() => routineProgress(routine, new Date()).tickedIds);
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const [news, setNews] = useState({ events:[], loading:true, available:false });
  const [picked, setPicked] = useState(null);
  const items = activeRoutineItems(routine);
  const groups = GROUPS.map(([id, title, sub]) => ({ id, title, sub, rows:items.filter((item) => item.group === id) })).filter((group) => group.rows.length);
  const checked = ticked.filter((id) => items.some((item) => item.id === id));
  const done = items.length > 0 && checked.length === items.length;
  const firstOpen = (list) => groups.find((group) => group.rows.some((row) => !list.includes(row.id)))?.id ?? null;
  const [open, setOpen] = useState(() => firstOpen(checked));
  useEffect(() => { const timer = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(timer); }, []);
  useEffect(() => {
    let alive = true;
    getCalendarWindow().then((result) => { if (alive) setNews({ events:archivedNewsEvents(result.archive), loading:false, available:result.results.some((row) => Array.isArray(row.events)) }); })
      .catch(() => { if (alive) setNews({ events:[], loading:false, available:false }); });
    return () => { alive = false; };
  }, []);
  const todayNews = news.events.filter((event) => routineDayKey(new Date(event.isoDate)) === routineDayKey(now) && event.impact === 'high');
  const session = sessionFor(now);
  const detected = session === 'London' ? 'LONDON' : session === 'NYC AM' ? 'NY AM' : session === 'NYC PM' ? 'NY PM' : ['Sydney', 'Tokyo'].includes(session) ? 'ASIA' : '';
  const sessionCode = picked || detected;
  const sessionLabel = SESSIONS.find(([code]) => code === sessionCode)?.[1] || session;
  const almost = checked.length >= Math.ceil(items.length * 2 / 3);
  const greeting = now.getHours() < 12 ? 'Good morning' : now.getHours() < 17 ? 'Good afternoon' : 'Good evening';
  const saveLabel = saveAndOpenMarkup ? 'Save & open trade plan →' : continueOnly ? 'Save progress' : entryKind === 'trade' ? 'Save & open trade →' : 'Save & open trade plan →';
  const order = groups.flatMap((group) => group.rows.map((row, index) => ({ id:row.id, gap:index === 0 && group !== groups[0] })));
  const toggle = (id) => {
    const next = ticked.includes(id) ? ticked.filter((value) => value !== id) : [...ticked, id];
    setTicked(next);
    const group = groups.find((item) => item.rows.some((row) => row.id === id));
    if (group && group.rows.every((row) => next.includes(row.id))) window.setTimeout(() => setOpen(firstOpen(next)), 320);
  };
  const save = async () => {
    setBusy(true); setError('');
    try { await onSave(checked); } catch (e) { setError(e.message); setBusy(false); }
  };
  const detail = (item) => {
    if (item.id === 'read_news') return <span className="rp-detail" onClick={(event) => event.preventDefault()}>
      {news.loading ? <small>Loading news…</small> : !news.available ? <small>News unavailable</small> : !todayNews.length ? <small>No high-impact news today</small>
        : todayNews.slice(0, 4).map((event) => { const passed = Date.parse(event.isoDate) <= now.getTime(); return <span key={`${event.isoDate}-${event.title}`} className={`rp-news ${passed ? 'is-past' : ''}`}><i aria-hidden="true"/><b>{event.currency} {event.title}</b><time>{new Date(event.isoDate).toLocaleTimeString([], { hour:'numeric', minute:'2-digit' })}</time></span>; })}
      <button type="button" className="rp-link" disabled={busy} onClick={(event) => { event.preventDefault(); event.stopPropagation(); onNews(); }}>Open News <ArrowUpRight size={13}/></button>
    </span>;
    if (item.id === 'checked_accounts' && accountSummary) return <span className="rp-detail" onClick={(event) => event.preventDefault()}><RoutineAccounts summary={accountSummary} weekLabel="This week"/></span>;
    return null;
  };
  let nextMarked = false;
  return <section className={`rp ${done ? 'is-done' : ''}`} aria-labelledby="rp-title">
    <div className="rp-col">
      <header className="rp-hero">
        <div>
          <span className="rp-eyebrow">Daily routine · {now.toLocaleDateString([], { weekday:'short', day:'numeric', month:'short' })}</span>
          <h1 id="rp-title">{done ? <>Ready to <span>trade.</span></> : almost ? <>Almost <span>there.</span></> : <>{greeting}, <span>{firstName}</span></>}</h1>
          <p>{done ? 'Every check is done for today.' : checked.length >= Math.ceil(items.length / 2) ? "You're building momentum." : 'Start strong. One check at a time, then open your trade plan.'}</p>
        </div>
        <div className="rp-ring" aria-label={`${checked.length} of ${items.length} routine items ticked`}>
          <svg viewBox="0 0 92 92" aria-hidden="true"><circle cx="46" cy="46" r="40" className="rp-ring-bg"/><circle cx="46" cy="46" r="40" className="rp-ring-fg" strokeDasharray={RING} strokeDashoffset={RING * (1 - (items.length ? checked.length / items.length : 0))}/></svg>
          <b>{items.length ? Math.round(checked.length / items.length * 100) : 0}%</b>
        </div>
      </header>

      <section className="rp-bar">
        <div className="rp-bar-top">
          <small>Session</small>
          <div className="rp-seg" role="group" aria-label="Session">{SESSIONS.map(([code, label]) => <button key={code} type="button" aria-pressed={code === sessionCode} onClick={() => setPicked(code === detected ? null : code)}>{label}</button>)}</div>
          {sessionCode === detected && detected && <span className="rp-auto">Auto</span>}
          <small className="rp-count">{checked.length} of {items.length}</small>
        </div>
        <div className="rp-steps" aria-hidden="true">{order.map((step) => <i key={step.id} className={`${checked.includes(step.id) ? 'is-on' : ''} ${step.gap ? 'is-gap' : ''}`}/>)}</div>
        {groups.length > 1 && <div className="rp-steps-legend"><span>{groups[0].title}</span><span>{groups[groups.length - 1].title}</span></div>}
      </section>

      {groups.map((group, groupIndex) => {
        const count = group.rows.filter((row) => checked.includes(row.id)).length, full = count === group.rows.length, isOpen = open === group.id;
        return <section key={group.id} className={`rp-stage ${isOpen ? 'is-open' : ''} ${full ? 'is-full' : ''}`}>
          <button type="button" className="rp-stage-head" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : group.id)}>
            <span className="rp-num">{full ? <Check size={15}/> : groupIndex + 1}</span>
            <span className="rp-stage-title"><b>{group.title}</b><small>{full ? 'All done' : group.sub}</small></span>
            <span className="rp-stage-count">{count} of {group.rows.length}</span>
            <ChevronDown size={17} className="rp-chev" aria-hidden="true"/>
          </button>
          <div className="rp-fold"><div><div className="rp-items">{group.rows.map((item) => {
            const on = checked.includes(item.id), Icon = ICONS[item.id] || Heart;
            const isNext = isOpen && !on && !nextMarked; if (isNext) nextMarked = true;
            return <label key={item.id} className={`rp-item ${on ? 'is-on' : ''} ${isNext ? 'is-next' : ''}`}>
              <input type="checkbox" checked={on} disabled={busy} onChange={() => toggle(item.id)}/>
              <span className="rp-tick" aria-hidden="true">{on ? <Check size={16}/> : <Icon size={15}/>}</span>
              <span className="rp-item-copy"><b>{item.label}{isNext && <em>Up next</em>}</b>{item.description && <small>{item.description}</small>}{detail(item)}</span>
            </label>;
          })}</div></div></div>
        </section>;
      })}

      {done && <section className="rp-finish">
        <span className="rp-finish-mark" aria-hidden="true"><Check size={28}/></span>
        <h2>Day started.</h2>
        <p>{sessionLabel ? `You're ready for the ${sessionLabel} session. Trade the plan.` : "You're ready. Trade the plan."}</p>
        <button type="button" className="rp-btn is-primary" disabled={busy} onClick={save}>{busy ? 'Saving…' : saveLabel}</button>
      </section>}

      <ChallengeWeek weekly={weekly}/>
      {error && <p className="rp-error" role="alert">{error}</p>}
    </div>
    <footer className="rp-foot"><div className="rp-foot-in">
      <button type="button" className="rp-btn" disabled={busy} onClick={onEdit}>‹ Edit routine</button>
      <small>Resets when the Tokyo session opens · next in {resetCountdown(now)}</small>
      <button type="button" className="rp-btn is-quiet" disabled={busy} onClick={onClose}>Not now</button>
      <button type="button" className="rp-btn is-primary" disabled={busy || (REQUIRE_ALL && !done)} onClick={save}>{busy ? 'Saving…' : saveLabel}</button>
    </div></footer>
  </section>;
}
