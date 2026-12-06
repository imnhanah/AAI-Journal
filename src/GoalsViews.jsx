import React, {useEffect, useMemo, useRef, useState} from 'react';
import {LEVEL_NAMES, currencySymbol, MONTHS, MONTHS_LONG, kidsOf, descendants, labelOf, dueOf, shortDate, periodRange, parseYmd, isoWeekOf, isoWeekStart, monthWeeks, ymd, addDays, avg} from './goalsModel.js';
import {Rail, Icon, Ring, Bar, cx, money} from './goalsUi.jsx';
import {accountLabel} from './goalsAccounts.js';

const nextLevel = {Y: 'Q', Q: 'M', M: 'W', W: 'D'};
const ordinal = i => ({'--i': i});

function DeleteBar({goal, ctx, compact}) {
  const count = descendants(ctx.index, goal).length;
  return <div className={cx('tj-goals-acts is-delete', compact && 'is-compact')}>
    <span>Delete “{goal.title}”{count ? ` and the ${count} goals under it` : ''}? You can undo it right after.</span>
    <button type="button" className="tj-goals-ib" aria-label="Cancel" title="Cancel" onClick={() => ctx.ui.setDelAsk(null)}><Icon.X size={17}/></button>
    <button type="button" className="tj-goals-ib is-danger" disabled={ctx.readOnly} aria-label="Delete" title="Delete" onClick={() => ctx.actions.remove(goal)}><Icon.Trash2 size={17}/></button>
  </div>;
}

const NOUN = {Q: ['quarter', 'quarters'], M: ['month', 'months'], W: ['week', 'weeks'], D: ['day', 'days']};
export const nounOf = (level, n) => (NOUN[level] || ['goal', 'goals'])[n === 1 ? 0 : 1];
// "Feb 1–7" for one month, "Feb 22 – Mar 7" across two.
export const rangeText = goal => {
  const [from, to] = periodRange(goal), end = addDays(to, -1);
  if (from.getMonth() !== end.getMonth()) return `${shortDate(from)} – ${shortDate(end)}`;
  return `${MONTHS[from.getMonth()]} ${from.getDate()}${end.getDate() !== from.getDate() ? `–${end.getDate()}` : ''}`;
};
// "2027 › Q1 › FEBRUARY": where a goal sits, from the year down to itself.
export const crumbOf = (goal, byId, now, upper = true) => {
  const parts = [], seen = new Set();
  for (let g = goal; g && !seen.has(g.id); g = g.par ? byId.get(g.par) : null) {
    seen.add(g.id);
    const name = g.L === 'M' ? (upper ? MONTHS_LONG[g.p] : MONTHS[g.p]) : labelOf(g, now);
    parts.unshift(upper ? name.toUpperCase() : name);
  }
  return parts.join(' › ');
};
const chipOf = goal => goal.L === 'W' ? `W${goal.p}` : goal.L === 'M' ? MONTHS[goal.p].toUpperCase() : goal.L === 'Q' ? `Q${goal.p + 1}` : '';
const DOW = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'], DAYL = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
// Kids of one period (both tracks of a month, say) become one segment with their average.
const segsOf = (kids, ctx) => {
  const out = [];
  kids.forEach(k => { const key = `${k.L}${k.p}`; let g = out.find(x => x.key === key); if (!g) { g = {key, goal: k, items: []}; out.push(g); } g.items.push(k); });
  return out.map(g => ({key: g.key, label: chipOf(g.goal), pct: avg(g.items.map(ctx.pct))}));
};

export function Row({goal, depth, top, ctx, index}) {
  const kids = kidsOf(ctx.index, goal), open = ctx.ui.exp.has(goal.id), p = ctx.pct(goal), pillar = ctx.pillarOf(goal.pillar);
  const leaf = goal.L === 'D', menu = ctx.ui.menu === goal.id, asking = ctx.ui.delAsk === goal.id;
  const linked = (goal.accs || []).map(id => { const a = ctx.accounts.find(x => x.id === id); return a ? accountLabel(a) : ctx.accounts.find(x => x.workspaceId === id)?.workspaceName; }).filter(Boolean);
  const auto = ctx.autoOf(goal), svName = goal.sav ? ctx.savings.find(x => x.id === goal.sav)?.name : '';
  if (svName) linked.push(svName);
  const sub = [pillar.name, linked.length ? `Linked ${linked.join(' + ')}` : '', goal.note].filter(Boolean).join(' · ');
  const nx = nextLevel[goal.L], L = goal.L;
  // Every level that has goals under it has its own header. Its kids hang from it, a small chip for their period.
  const parent = kids.length > 0, nested = depth > 0, chip = nested && !parent && !leaf ? chipOf(goal) : '';
  const linkText = linked.length ? `Linked ${linked.join(' + ')}` : '';
  const subText = leaf ? (goal.note || '') : nested ? [rangeText(goal), linkText, goal.note].filter(Boolean).join(' · ') : sub;
  // A month or quarter listed on its own with nothing under it yet keeps the same card, with a soft empty chip.
  const hollow = !parent && !nested && (L === 'Q' || L === 'M' || L === 'W'), shell = parent || hollow;
  const toggle = () => kids.length && ctx.ui.toggle(goal.id);
  const more = <button type="button" className="tj-goals-more" aria-label="Goal actions" aria-expanded={menu} onClick={event => { event.stopPropagation(); ctx.ui.setMenu(menu ? null : goal.id); ctx.ui.setDelAsk(null); }}>⋯</button>;
  let head = null;
  if (shell) {
    const segs = L === 'W' ? null : parent ? segsOf(kids, ctx) : [];
    const days = L === 'W' ? Array.from({length: 7}, (_, i) => { const day = ymd(addDays(isoWeekStart(goal.y, goal.p), i)), list = kids.filter(k => k.date === day); return !list.length ? 'none' : list.every(k => ctx.pct(k) >= 100) ? 'done' : 'open'; }) : null;
    const months = L === 'Y' ? descendants(ctx.index, goal).filter(d => d.L === 'M').length : 0;
    const crumb = L === 'Y' ? 'Annual' : L === 'W' ? rangeText(goal) : crumbOf(goal, ctx.index.byId, ctx.now);
    head = <div className={cx('tj-goals-lm', 'tj-goals-ph', `ph-${L}`)} role="button" tabIndex={0} onClick={toggle} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); toggle(); } }}>
      {L === 'Y' && <span className="tj-goals-wm" aria-hidden="true">{goal.y}</span>}
      {L === 'Q' && <div className="tj-goals-lead is-q"><b>Q{goal.p + 1}</b><small>{MONTHS[goal.p * 3]} – {MONTHS[goal.p * 3 + 2]}</small></div>}
      {L === 'M' && <div className="tj-goals-lead is-m"><i>{MONTHS[goal.p].toUpperCase()}</i><small>due</small><b>{dueOf(goal).getDate()}</b></div>}
      {L === 'W' && <div className="tj-goals-lead is-w">W{goal.p}</div>}
      <div className="tj-goals-pbody">
        <span className="tj-goals-crumb">{crumb} · Parent</span>
        <b>{goal.title}</b>
        {parent && (L === 'Y' || L === 'Q' || L === 'M') && <div className="tj-goals-segs" style={{'--n': segs.length}}>{segs.map(sg => <div key={sg.key}><i style={{'--w': `${sg.pct}%`}}/><small>{sg.label} · {sg.pct}%</small></div>)}</div>}
        {hollow && <div className="tj-goals-wks"><span className="is-none">No {L === 'M' ? 'weeks' : L === 'W' ? 'days' : 'months'} yet</span><small>{L === 'M' ? `add them when ${MONTHS[goal.p]} starts` : `due ${shortDate(dueOf(goal))}`}</small></div>}
        {parent && L === 'M' && <small className="tj-goals-pmeta">{kids.length} {nounOf(kids[0].L, kids.length)} inside · due {shortDate(dueOf(goal))}</small>}
        {parent && L === 'W' && <div className="tj-goals-days">{days.map((st, i) => <span key={i} className={`is-${st}`}>{DAYL[i]}</span>)}</div>}
        {parent && L === 'Y' && <div className="tj-goals-ychips"><span>{kids.length} {nounOf(kids[0].L, kids.length)}</span>{months > 0 && <span>{months} months</span>}<span className="is-due">due {shortDate(dueOf(goal))}</span></div>}
        {parent && L === 'Q' && <small className="tj-goals-pmeta">{kids.length} {nounOf(kids[0].L, kids.length)} inside · due {shortDate(dueOf(goal))}</small>}
        {[linkText, goal.note].filter(Boolean).length > 0 && <small className="tj-goals-pnote">{[linkText, goal.note].filter(Boolean).join(' · ')}</small>}
      </div>
      <div className="tj-goals-ptail">{auto?.carried > 0 && <span className="tj-goals-badge is-carry">+{money(auto.carried, currencySymbol(auto.currency))} carried</span>}{auto && <span className="tj-goals-badge">Auto</span>}<b className="tj-goals-ppct">{p}%</b><span className="tj-goals-pring"><Ring value={p} size={60} stroke={7} tone="var(--c)" small/></span><span className={cx('tj-goals-cr', open && 'is-open')}><Icon.ChevronRight size={14}/></span>{more}</div>
    </div>;
  }
  const day = leaf ? parseYmd(goal.date) : null, today = leaf && goal.date === ymd(ctx.now);
  return <div className={cx('tj-goals-lr', top && 'is-top', open && 'is-open', shell && 'is-parent', shell && `lv-${L}`, chip && 'is-kid', nested && leaf && 'is-dkid', leaf && p >= 100 && 'is-done')} style={{'--c': pillar.tone, '--d': depth, ...ordinal(index)}}>
    {shell ? head : <div className="tj-goals-lm" onClick={undefined}>
      {leaf ? <button type="button" className="tj-goals-ck" disabled={ctx.readOnly} aria-label="Toggle done" onClick={event => { event.stopPropagation(); ctx.actions.tick(goal); }}>✓</button> : chip ? <span className="tj-goals-chip2" aria-hidden="true">{chip}</span> : <span className="tj-goals-cr is-none"><Icon.ChevronRight size={14}/></span>}
      <div className="tj-goals-ttl"><b>{!nested && <span className="tj-goals-tag">{LEVEL_NAMES[L]}{['M', 'Q', 'W'].includes(L) ? ` · ${labelOf(goal, ctx.now)}` : ''}</span>}{goal.title}</b>{subText && <small>{subText}</small>}</div>
      <div className="tj-goals-rt">{leaf ? <>{auto?.carried > 0 && <span className="tj-goals-badge is-carry">+{money(auto.carried, currencySymbol(auto.currency))} carried</span>}{auto && <span className="tj-goals-badge">Auto</span>}{day && <span className={cx('tj-goals-dtag', today && 'is-today')}>{today ? 'TODAY' : `${DOW[day.getDay()]} ${day.getDate()}`}</span>}</> : <>{auto && <span className="tj-goals-badge">Auto</span>}<b>{p}%</b><Bar value={p}/><small>{shortDate(dueOf(goal))}</small></>}</div>
      {more}
    </div>}
    {menu && (asking ? <DeleteBar goal={goal} ctx={ctx}/> : <div className="tj-goals-acts">
      {nx && <button type="button" className="tj-goals-ib" disabled={ctx.readOnly} aria-label="Add under this" title="Add under this" onClick={() => ctx.actions.addUnder(goal)}><Icon.Plus size={17}/></button>}
      {goal.type !== 'Number' && !kids.length && p < 100 && L !== 'Y' && <button type="button" className="tj-goals-ib" disabled={ctx.readOnly} aria-label="Move to next period" title="Move to next period" onClick={() => ctx.actions.next(goal)}><Icon.ChevronRight size={17}/></button>}
      <button type="button" className="tj-goals-ib" disabled={ctx.readOnly} aria-label="Edit" title="Edit" onClick={() => ctx.actions.edit(goal)}><Icon.Pencil size={17}/></button>
      <button type="button" className="tj-goals-ib is-danger" disabled={ctx.readOnly} aria-label="Delete" title="Delete" onClick={() => ctx.ui.setDelAsk(goal.id)}><Icon.Trash2 size={17}/></button>
    </div>)}
    {kids.length > 0 && open && <div className="tj-goals-kids">{kids.map((k, i) => <Row key={k.id} goal={k} depth={depth + 1} ctx={ctx} index={i}/>)}</div>}
  </div>;
}

export function EmptyPlan({ctx, text}) {
  return <div className="tj-goals-card tj-goals-empty">
    <b>{text || 'Your plan starts here'}</b>
    <p>Pick one thing that matters, then let it run from the year down to today. Progress rolls up by itself.</p>
    <div className="tj-goals-row"><button type="button" className="tj-goals-btn is-primary" disabled={ctx.readOnly} onClick={ctx.actions.wizard}>Build a plan</button><button type="button" className="tj-goals-btn" disabled={ctx.readOnly} onClick={ctx.actions.templates}>Templates</button><button type="button" className="tj-goals-btn" disabled={ctx.readOnly} onClick={ctx.actions.create}>New goal</button></div>
  </div>;
}

export function ListView({ctx, level}) {
  const {goals, year, ui} = ctx;
  const items = goals.filter(g => g.y === year && g.L === level && (ctx.pillar === 'all' || g.pillar === ctx.pillar) && (level === 'Y' || g.p === ui.per[level]));
  const title = level === 'Y' ? String(year) : level === 'Q' ? `Q${ui.per.Q + 1}` : level === 'M' ? MONTHS_LONG[ui.per.M] : `Week ${ui.per.W}`;
  if (!goals.some(g => g.y === year)) return <EmptyPlan ctx={ctx}/>;
  return <div className="tj-goals-card">
    <h3>{title}</h3><p className="tj-goals-sb">Tap a goal to see what it is made of, down to daily tasks.</p>
    {items.length ? <div className="tj-goals-lcards">{items.map((g, i) => <Row key={g.id} goal={g} depth={0} top ctx={ctx} index={i}/>)}</div> : <div className="tj-goals-none">No goals here yet. Use New goal to add one for this {({Y: 'year', Q: 'quarter', M: 'month', W: 'week'})[level]}.</div>}
  </div>;
}

export function TodayView({ctx}) {
  const {goals, now, pillars, pct} = ctx, ui = ctx.ui;
  const todayKey = ymd(now), week = isoWeekOf(now);
  const tasks = goals.filter(g => g.L === 'D' && g.date === todayKey);
  const done = tasks.filter(g => pct(g) >= 100).length;
  const weekly = goals.filter(g => g.L === 'W' && g.y === week.year && g.p === week.week && (ctx.pillar === 'all' || g.pillar === ctx.pillar));
  const label = now.toLocaleDateString(undefined, {weekday: 'short', day: 'numeric', month: 'short'});
  const daysLeft = 7 - ((now.getDay() + 6) % 7) - 1;
  if (!goals.length) return <EmptyPlan ctx={ctx}/>;
  return <>
    <div className="tj-goals-card tj-goals-hero"><Ring value={tasks.length ? Math.round(done / tasks.length * 100) : 0} size={84} stroke={9} label={`${done}/${tasks.length}`}/><div><small>{label}</small><b>{done} of {tasks.length} done</b><span>Week {week.week} · {daysLeft === 0 ? 'last day' : `${daysLeft} days left`}</span>
      <div className="tj-goals-areas">{pillars.filter(p => ctx.pillar === 'all' || p.id === ctx.pillar).map(p => { const t = tasks.filter(g => g.pillar === p.id), d = t.filter(g => pct(g) >= 100).length; return <div key={p.id} style={{'--c': p.tone, '--w': `${t.length ? Math.round(d / t.length * 100) : 0}%`}}><span>{p.name}</span><b>{d}/{t.length}</b><i/></div>; })}</div></div></div>
    <div className="tj-goals-tdy2">
      <div className="tj-goals-tdyl">
    <div className="tj-goals-sech"><span>Today’s tasks</span><small>{ctx.pillar === 'all' ? 'All areas' : ctx.pillarOf(ctx.pillar).name}</small></div>
    {pillars.filter(p => ctx.pillar === 'all' || p.id === ctx.pillar).map(p => {
      const list = tasks.filter(g => g.pillar === p.id);
      if (!list.length) return null;
      return <div key={p.id}><div className="tj-goals-grp" style={{'--c': p.tone}}><i/>{p.symbol ? `${p.symbol} ` : ''}{p.name}</div>
        {list.map((g, i) => <div key={g.id}><div className={cx('tj-goals-task', pct(g) >= 100 && 'is-done')} style={{'--c': p.tone, ...ordinal(i)}}>
          <button type="button" disabled={ctx.readOnly} className="tj-goals-tmain" onClick={() => ctx.actions.tick(g)}><span className="tj-goals-ck">✓</span><span className="tj-goals-tt">{g.title}<small>{g.note || ''}</small></span></button>
          <button type="button" className="tj-goals-ib is-sm" disabled={ctx.readOnly} aria-label="Edit" title="Edit" onClick={() => ctx.actions.edit(g)}><Icon.Pencil size={15}/></button>
          <button type="button" className="tj-goals-ib is-sm is-danger" disabled={ctx.readOnly} aria-label="Delete" title="Delete" onClick={() => ui.setDelAsk(g.id)}><Icon.Trash2 size={15}/></button></div>
          {ui.delAsk === g.id && <DeleteBar goal={g} ctx={ctx} compact/>}</div>)}</div>;
    })}
    {!tasks.length && <div className="tj-goals-none">Nothing planned for today. Add a daily goal under a weekly goal.</div>}
      </div>
      <div className="tj-goals-tdyr">
    <div className="tj-goals-card"><h3>This week</h3><p className="tj-goals-sb">Weekly goals the tasks below belong to.</p>
      {weekly.length ? <div className="tj-goals-wkc">{weekly.map((g, i) => <div key={g.id} style={{'--c': ctx.pillarOf(g.pillar).tone, ...ordinal(i)}}>
        <div className="tj-goals-wkline"><div><div className="tj-goals-wkt"><b>{g.title}</b><span>{pct(g)}%</span></div><Bar value={pct(g)}/></div>
          <button type="button" className="tj-goals-ib is-sm" disabled={ctx.readOnly} aria-label="Edit" title="Edit" onClick={() => ctx.actions.edit(g)}><Icon.Pencil size={15}/></button>
          <button type="button" className="tj-goals-ib is-sm is-danger" disabled={ctx.readOnly} aria-label="Delete" title="Delete" onClick={() => ui.setDelAsk(g.id)}><Icon.Trash2 size={15}/></button></div>
        {ui.delAsk === g.id && <DeleteBar goal={g} ctx={ctx} compact/>}
      </div>)}</div> : <div className="tj-goals-none">No weekly goal for this week yet.</div>}
    </div>
      </div>
    </div>
  </>;
}

export function BoardView({ctx, level}) {
  const {goals, year, now, pillar} = ctx;
  const [over, setOver] = useState(null), [drag, setDrag] = useState(null);
  // The Year board has nothing to spread across, so it shows the year goal on top and its quarters as the columns.
  const lv = level === 'Y' ? 'Q' : level;
  let cols = lv === 'Q' ? [0, 1, 2, 3] : lv === 'M' ? MONTHS.map((_, i) => i) : null;
  // Weeks are shown a month at a time, the month of the week picked on the Week tab.
  const wm = addDays(isoWeekStart(year, ctx.ui.per.W), 3).getMonth();
  if (!cols) cols = monthWeeks(year, wm);
  const weekRange = p => `${shortDate(isoWeekStart(year, p))}–${shortDate(addDays(isoWeekStart(year, p), 6))}`;
  const name = p => lv === 'Q' ? `Q${p + 1} · ${MONTHS[p * 3]}–${MONTHS[p * 3 + 2]}` : lv === 'M' ? MONTHS_LONG[p] : `Week ${p}`;
  const drop = p => { const g = goals.find(x => x.id === drag); setDrag(null); setOver(null); if (!ctx.readOnly && g && g.p !== p) ctx.actions.move(g, p, name(p)); };
  if (!goals.some(g => g.y === year)) return <EmptyPlan ctx={ctx}/>;
  const yearGoals = level === 'Y' ? goals.filter(g => g.y === year && g.L === 'Y' && (pillar === 'all' || g.pillar === pillar)) : [];
  const col = (p, ci) => {
    const items = goals.filter(g => g.y === year && g.L === lv && g.p === p && (pillar === 'all' || g.pillar === pillar));
    const many = items.length > 1, avgPct = many ? avg(items.map(ctx.pct)) : 0;
    const head = lv === 'Q' ? [`Q${p + 1}`, `${MONTHS[p * 3]}–${MONTHS[p * 3 + 2]}`] : lv === 'M' ? [MONTHS_LONG[p], `${items.length} ${items.length === 1 ? 'goal' : 'goals'}`] : [`Week ${p}`, weekRange(p)];
    return <div key={p} className={cx('tj-goals-col', over === p && 'is-over')} style={ordinal(ci)} onDragOver={event => { if (drag) { event.preventDefault(); setOver(p); } }} onDragLeave={() => setOver(o => o === p ? null : o)} onDrop={event => { event.preventDefault(); drop(p); }}>
      <div className="tj-goals-ch"><div><b>{head[0]}</b><small>{head[1]}</small></div>{many && <em>{avgPct}%</em>}</div>
      {many && <Bar value={avgPct}/>}
      {items.length === 0 && <div className="tj-goals-bempty">Nothing here yet<small>Drag a goal here</small></div>}
      {items.map((g, j) => { const inside = kidsOf(ctx.index, g).length; return <div key={g.id} className={cx('tj-goals-bc', drag === g.id && 'is-drag', ctx.landed === g.id && 'is-land')} style={{'--c': ctx.pillarOf(g.pillar).tone, '--i': ci * 2 + j}} draggable={!ctx.readOnly} onDragStart={event => { if (ctx.readOnly) { event.preventDefault(); return; } setDrag(g.id); event.dataTransfer.effectAllowed = 'move'; try { event.dataTransfer.setData('text/plain', g.id); } catch { /* ignore */ } }} onDragEnd={() => { setDrag(null); setOver(null); }}>
        <div className="tj-goals-bt"><b>{g.title}</b><em>{ctx.pct(g)}%</em></div>
        <small><span className="tj-goals-btag">{ctx.pillarOf(g.pillar).name}</span>{inside > 0 && <span>{inside} inside</span>}</small><Bar value={ctx.pct(g)}/></div>; })}
    </div>;
  };
  const note = ctx.phone ? 'Swipe across the columns. Drag to reschedule works on desktop.' : 'Drag a card into another column to reschedule it.';
  return <>
    <p className="tj-goals-note">{note}</p>
    {lv === 'W' && <div className="tj-goals-wnav"><button type="button" className="tj-goals-btn" aria-label="Previous month" disabled={wm === 0} onClick={() => ctx.ui.setWeek(monthWeeks(year, wm - 1)[0])}>‹</button><b>{MONTHS_LONG[wm]} {year}</b><button type="button" className="tj-goals-btn" aria-label="Next month" disabled={wm === 11} onClick={() => ctx.ui.setWeek(monthWeeks(year, wm + 1)[0])}>›</button></div>}
    {yearGoals.map(g => { const d = descendants(ctx.index, g); const n = L => d.filter(x => x.L === L).length; return <div key={g.id} className="tj-goals-yhero" style={{'--c': ctx.pillarOf(g.pillar).tone}}>
      <Ring value={ctx.pct(g)} size={80} stroke={9} tone="var(--c)"/>
      <div><small>{g.y} · annual goal · {ctx.pillarOf(g.pillar).name}</small><h3>{g.title}</h3>{g.note && <p>{g.note}</p>}</div>
      <div className="tj-goals-ys"><div><b>{n('Q')}</b><small>quarters</small></div><div><b>{n('M')}</b><small>months</small></div><div><b>{n('W')}</b><small>weeks</small></div></div></div>; })}
    {lv === 'M' && !ctx.phone
      ? <div className="tj-goals-bands">{[0, 1, 2, 3].map(q => <div key={q} className="tj-goals-band"><div className="tj-goals-bh"><b>Q{q + 1}</b><small>{MONTHS[q * 3]}–{MONTHS[q * 3 + 2]}</small></div><div className="tj-goals-board is-fill is-three">{[q * 3, q * 3 + 1, q * 3 + 2].map(p => col(p, p))}</div></div>)}</div>
      : ctx.phone
        ? <Rail className="tj-goals-scroll"><div className="tj-goals-board">{cols.map(col)}</div></Rail>
        : <div className="tj-goals-board is-fill">{cols.map(col)}</div>}
  </>;
}

export function CalendarView({ctx}) {
  const {goals, pillar, now} = ctx, {y, m} = ctx.ui.cal, phone = ctx.phone, pct = ctx.pct;
  const [pick, setPick] = useState(null), panelRef = useRef(null);
  useEffect(() => { if (phone && pick && panelRef.current) panelRef.current.scrollIntoView({behavior: 'smooth', block: 'nearest'}); }, [pick, phone]);
  if (!goals.length) return <EmptyPlan ctx={ctx}/>;
  const first = new Date(y, m, 1), offset = (first.getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate();
  const byDay = {};
  goals.filter(g => pillar === 'all' || g.pillar === pillar).forEach(g => { const d = dueOf(g); if (d.getFullYear() === y && d.getMonth() === m) (byDay[d.getDate()] = byDay[d.getDate()] || []).push(g); });
  const inMonth = y === now.getFullYear() && m === now.getMonth();
  const sel = pick && pick.y === y && pick.m === m ? pick.d : inMonth ? now.getDate() : (Number(Object.keys(byDay)[0]) || 1);
  const all = Object.values(byDay).flat(), done = all.filter(g => pct(g) >= 100).length;
  const busy = Object.entries(byDay).sort((a, b) => b[1].length - a[1].length)[0];
  const list = byDay[sel] || [], listDone = list.filter(g => pct(g) >= 100).length, listPct = list.length ? avg(list.map(pct)) : 0;
  const selDate = new Date(y, m, sel), selIsToday = inMonth && sel === now.getDate();
  const toMonth = (now.getFullYear() - y) * 12 + now.getMonth() - m;
  const cells = [];
  ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].forEach(d => cells.push(<div key={`h${d}`} className="tj-goals-dw">{d}</div>));
  for (let i = 0; i < offset; i++) cells.push(<div key={`o${i}`} className="tj-goals-cday is-out"/>);
  for (let d = 1; d <= days; d++) {
    const l = byDay[d] || [], tones = [...new Set(l.map(g => ctx.pillarOf(g.pillar).tone))];
    cells.push(<button type="button" key={d} className={cx('tj-goals-cday', inMonth && d === now.getDate() && 'is-today', d === sel && 'is-sel')} style={ordinal(offset + d)} onClick={() => setPick({y, m, d})} aria-label={`${d} ${MONTHS_LONG[m]}, ${l.length} goals`}>
      <span className="n">{d}</span>
      {l.length > 0 && <><em className="cnt">{l.length}</em><span className="dots">{tones.map(t => <i key={t} style={{'--c': t}}/>)}</span><span className="bar"><u style={{width: `${avg(l.map(pct))}%`}}/></span><span className="tx">{l[0].title}</span></>}
    </button>);
  }
  return <div className="tj-goals-cal2">
    <div className="tj-goals-cst">
      {[['Due this month', all.length, `${done} done · ${all.length - done} to go`], ['Month progress', `${all.length ? avg(all.map(pct)) : 0}%`, 'average of everything due'], [selIsToday ? 'Today' : 'Selected day', list.length, `${listDone} done`], ['Busiest day', busy ? `${MONTHS[m]} ${busy[0]}` : '–', busy ? `${busy[1].length} goals land here` : 'nothing due']].map(([t, v, s], i) => <div className="tj-goals-cs" key={t} style={ordinal(i)}><small>{t}</small><b>{v}</b><span>{s}</span></div>)}
    </div>
    <div className="tj-goals-cmain">
      <div className="tj-goals-card"><div className="tj-goals-cnav"><button type="button" className="tj-goals-btn" aria-label="Previous month" onClick={() => ctx.ui.stepCal(-1)}>‹</button><b>{MONTHS_LONG[m]} {y}</b><button type="button" className="tj-goals-btn" aria-label="Next month" onClick={() => ctx.ui.stepCal(1)}>›</button>{toMonth !== 0 && <button type="button" className="tj-goals-btn is-txt" onClick={() => ctx.ui.stepCal(toMonth)}>This month</button>}
        <div className="tj-goals-clg">{ctx.pillars.map(p => <span key={p.id}><i style={{'--c': p.tone}}/>{p.name}</span>)}</div></div>
        <div className="tj-goals-cal">{cells}</div>
        <p className="tj-goals-note">Goals sit on the day they are due. Annual and quarterly goals land on the last day of their period.</p></div>
      <div className="tj-goals-card tj-goals-cpanel" ref={panelRef} key={`${y}-${m}-${sel}`}>
        <small>{selIsToday ? 'Today' : 'Selected day'}</small>
        <h3>{selDate.toLocaleDateString('en-GB', {weekday: 'long', day: 'numeric', month: 'long'})}</h3>
        {list.length > 0 && <div className="tj-goals-cpr"><Ring value={listPct} size={64} stroke={7} label={`${listPct}%`}/><div><b>{listDone} of {list.length} done</b><span>{list.length - listDone} still open</span></div></div>}
        <div className="tj-goals-cli">{list.length ? list.map((g, i) => { const p = ctx.pillarOf(g.pillar), v = pct(g); return <div className="tj-goals-ci" key={g.id} style={{'--c': p.tone, ...ordinal(i)}}><span className="lv">{LEVEL_NAMES[g.L][0]}</span><div><b>{g.title}</b><small>{p.name} · {LEVEL_NAMES[g.L]} goal</small></div><span className={cx('pc', v >= 100 && 'is-done')}>{v >= 100 ? '✓' : `${v}%`}</span></div>; }) : <div className="tj-goals-cem">Nothing due. A good day to plan ahead.</div>}</div>
      </div>
    </div>
  </div>;
}

const MAP_SIZE = {Y: [270, 92], Q: [262, 76], M: [240, 66], W: [232, 54], D: [250, 46]};
const MAP_COL = 330, MAP_ROW = 80, MAP_TOP = 34, MAP_HEAD = {Y: 'Year', Q: 'Quarter', M: 'Month', W: 'Week', D: 'Day'};
const MAP_KEY = 'tj:goals-map-design';
const readDesign = () => { try { return globalThis.localStorage?.getItem(MAP_KEY) === 'outline' ? 'outline' : 'cards'; } catch { return 'cards'; } };

export function MapView({ctx}) {
  const {goals, year, pillar} = ctx;
  const pid = pillar === 'all' ? (ctx.pillars.find(p => goals.some(g => g.y === year && g.pillar === p.id))?.id) : pillar;
  const roots = goals.filter(g => g.y === year && g.pillar === pid && !(g.par && ctx.index.byId.has(g.par)));
  // The map opens one branch at a time: the top goals are open, everything under them stays closed until it is tapped.
  const rootKey = roots.map(g => g.id).join('|');
  const [open, setOpen] = useState(() => new Set(roots.map(g => g.id)));
  const [design, setDesignState] = useState(readDesign);
  const setDesign = value => { setDesignState(value); try { globalThis.localStorage?.setItem(MAP_KEY, value); } catch { /* storage unavailable */ } };
  const boxRef = useRef(null), [bw, setBw] = useState(0);
  useEffect(() => { setOpen(new Set(roots.map(g => g.id))); }, [pid, year, rootKey]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const el = boxRef.current; if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(() => setBw(el.clientWidth)); ro.observe(el); setBw(el.clientWidth);
    return () => ro.disconnect();
  });
  const toggle = g => setOpen(prev => { const n = new Set(prev); if (n.has(g.id)) { n.delete(g.id); descendants(ctx.index, g).forEach(d => n.delete(d.id)); } else n.add(g.id); return n; });
  const openOneLevel = () => { let level = roots; while (level.length) { const next = []; let added = false; level.forEach(g => { const k = kidsOf(ctx.index, g); if (k.length && !open.has(g.id)) { added = true; setOpen(prev => new Set(prev).add(g.id)); } else if (open.has(g.id)) next.push(...k); }); if (added) break; level = next; } };
  const collapseAll = () => setOpen(new Set(roots.map(g => g.id)));
  const layout = useMemo(() => {
    const pos = {}, nodes = [], links = [];
    let row = 0, maxC = 0, maxW = 0;
    const place = (g, c) => { const k = open.has(g.id) ? kidsOf(ctx.index, g) : []; let y; if (!k.length) { y = row * MAP_ROW; row++; } else { const ys = k.map(x => place(x, c + 1)); y = (ys[0] + ys[ys.length - 1]) / 2; } const [w, h] = MAP_SIZE[g.L]; pos[g.id] = {x: c * MAP_COL, y: MAP_TOP + y + (MAP_ROW - h) / 2 - 6, c, w, h}; maxC = Math.max(maxC, c); maxW = Math.max(maxW, w); nodes.push(g); return y; };
    roots.forEach(g => place(g, 0));
    nodes.forEach(g => (open.has(g.id) ? kidsOf(ctx.index, g) : []).forEach(c => links.push([g, c])));
    const heads = []; nodes.forEach(g => { const c = pos[g.id].c; if (!heads.some(h => h.c === c)) heads.push({c, L: g.L}); });
    return {pos, nodes, links, heads, W: maxC * MAP_COL + maxW + 8, H: MAP_TOP + Math.max(1, row) * MAP_ROW + 10};
  }, [ctx.index, pid, year, open, rootKey]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!goals.some(g => g.y === year)) return <EmptyPlan ctx={ctx}/>;
  if (!roots.length) return <div className="tj-goals-card tj-goals-empty"><b>{pid ? `${ctx.pillarOf(pid).name} has no goals yet` : 'No goals to map yet'}</b><p>Add a goal and the map will draw its whole tree.</p><div className="tj-goals-row"><button type="button" className="tj-goals-btn is-primary" disabled={ctx.readOnly} onClick={ctx.actions.create}>New goal</button></div></div>;
  const {pos, nodes, links, heads, W, H} = layout;
  const total = goals.filter(g => g.y === year && g.pillar === pid).length;
  const z = bw ? Math.max(.62, Math.min(1, (bw - 16) / W)) : 1;
  const outline = ctx.phone || design === 'outline';
  const tag = g => g.L === 'D' ? 'Day' : labelOf(g, ctx.now);
  const key = (event, fn) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); fn(); } };
  const dayTag = g => { const d = parseYmd(g.date); return d ? `${DOW[d.getDay()]} ${d.getDate()}` : ''; };
  const tick = g => <span className={cx('tj-goals-mtk', ctx.pct(g) >= 100 && 'is-done')} aria-hidden="true">{ctx.pct(g) >= 100 ? '✓' : ''}</span>;
  const count = (g, k) => k.length > 0 && !open.has(g.id) ? <span className="tj-goals-plus">+{k.length}</span> : null;
  // One card per level: the same look as the list headers.
  const card = g => {
    const k = kidsOf(ctx.index, g), p = ctx.pct(g), bar = <div className="tj-goals-mbar"><i style={{width: `${p}%`}}/></div>;
    const title = <div className="tj-goals-mtx"><b>{g.title}</b>{g.L !== 'Y' && g.L !== 'W' && g.L !== 'D' && bar}</div>;
    if (g.L === 'Y') return <><span className="tj-goals-mwm" aria-hidden="true">{g.y}</span><div className="tj-goals-mring" style={{'--p': p}}><span>{p}%</span></div><div className="tj-goals-mtx"><b>{g.title}</b>{count(g, k)}</div></>;
    if (g.L === 'Q') return <><div className="tj-goals-mqt"><strong>Q{g.p + 1}</strong><small>{MONTHS[g.p * 3]}–{MONTHS[g.p * 3 + 2]}</small></div>{title}<b className="tj-goals-mpc">{p}%</b>{count(g, k)}</>;
    if (g.L === 'M') return <><div className="tj-goals-mmt"><i>{MONTHS[g.p].toUpperCase()}</i><strong>{dueOf(g).getDate()}</strong></div>{title}<b className="tj-goals-mpc">{p}%</b>{count(g, k)}</>;
    if (g.L === 'W') return <><span className="tj-goals-mwc">W{g.p}</span>{title}<b className="tj-goals-mpc">{p}%</b>{count(g, k)}</>;
    return <>{tick(g)}{title}<span className={cx('tj-goals-dtag', g.date === ymd(ctx.now) && 'is-today')}>{dayTag(g)}</span></>;
  };
  // What sits inside a row: its periods as small chips, or a dashed note when nothing is under it yet.
  const inside = (g, k) => {
    if (g.L === 'D') return null;
    if (!k.length) return g.L === 'M' ? <span className="is-none">No weeks yet</span> : g.L === 'Q' ? <span className="is-none">No months yet</span> : null;
    if (k[0].L === 'D') return <span>{k.length} {k.length === 1 ? 'day' : 'days'}</span>;
    const sg = segsOf(k, ctx);
    return <>{sg.slice(0, 5).map(x => <span key={x.key}>{x.label}</span>)}{sg.length > 5 && <span>+{sg.length - 5}</span>}</>;
  };
  const Out = ({g}) => {
    const k = kidsOf(ctx.index, g), o = open.has(g.id), p = ctx.pct(g), tone = ctx.pillarOf(g.pillar).tone;
    return <div className="tj-goals-ol" style={{'--c': tone}}>
      <div className={cx('tj-goals-orow', `lv-${g.L}`, o && 'is-open', k.length > 0 && 'is-tap')} role={k.length ? 'button' : undefined} tabIndex={k.length ? 0 : undefined} aria-expanded={k.length ? o : undefined} onClick={() => k.length && toggle(g)} onKeyDown={event => key(event, () => k.length && toggle(g))}>
        {g.L === 'D' ? tick(g) : <span className="tj-goals-mwc">{g.L === 'Y' ? g.y : tag(g)}</span>}
        <b className="tj-goals-ot2">{g.title}</b>
        <span className="tj-goals-oin">{inside(g, k)}</span>
        {g.L === 'D' ? <><span className="tj-goals-odue is-day"><span className={cx('tj-goals-dtag', g.date === ymd(ctx.now) && 'is-today')}>{dayTag(g)}</span></span><span/><span/></> : <><span className="tj-goals-odue">{shortDate(dueOf(g))}</span><div className="tj-goals-mbar is-row"><i style={{width: `${p}%`}}/></div><b className="tj-goals-mpc">{p}%</b></>}
      </div>
      {o && k.length > 0 && <div className="tj-goals-okids">{k.map(c => <div className="tj-goals-oit" key={c.id}><Out g={c}/></div>)}</div>}
    </div>;
  };
  return <>
    <div className="tj-goals-mt"><span className="tj-goals-note">{ctx.pillarOf(pid).name} · {nodes.length} of {total} goals shown{pillar === 'all' ? ' · pick an area to switch' : ''}</span><span style={{flex: 1}}/>
      {!ctx.phone && <div className="tj-goals-seg" role="group" aria-label="Map design"><button type="button" className={cx(design === 'cards' && 'is-on')} aria-pressed={design === 'cards'} onClick={() => setDesign('cards')}>Cards</button><button type="button" className={cx(design === 'outline' && 'is-on')} aria-pressed={design === 'outline'} onClick={() => setDesign('outline')}>Outline</button></div>}
      <button type="button" className="tj-goals-btn" onClick={collapseAll}>Collapse all</button><button type="button" className="tj-goals-btn" onClick={openOneLevel}>Open one level</button></div>
    {outline
      ? <div className="tj-goals-card tj-goals-outline"><div className="tj-goals-oth" aria-hidden="true"><span>Goal</span><span>Inside</span><span>Due</span><span>Progress</span><span/></div>{roots.map(g => <Out key={g.id} g={g}/>)}</div>
      : <div className="tj-goals-mapbox" ref={boxRef}><div style={{width: W * z, height: H * z}}><div className="tj-goals-mapin" style={{width: W, height: H, transform: `scale(${z})`}}>
        <svg width={W} height={H} aria-hidden="true"><defs>{links.map(([p, c], i) => { const x1 = pos[p.id].x + pos[p.id].w, x2 = pos[c.id].x, tone = ctx.pillarOf(p.pillar).tone; return <linearGradient key={`g${p.id}-${c.id}`} id={`mlg-${i}`} gradientUnits="userSpaceOnUse" x1={x1} y1="0" x2={x2} y2="0"><stop offset="0" style={{stopColor: tone, stopOpacity: .95}}/><stop offset="1" style={{stopColor: tone, stopOpacity: .35}}/></linearGradient>; })}</defs>
          {links.map(([p, c], i) => { const x1 = pos[p.id].x + pos[p.id].w, y1 = pos[p.id].y + pos[p.id].h / 2, x2 = pos[c.id].x, y2 = pos[c.id].y + pos[c.id].h / 2, mx = (x1 + x2) / 2; return <path key={`${p.id}-${c.id}`} pathLength="1" d={`M${x1} ${y1} C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}`} style={{stroke: `url(#mlg-${i})`, strokeWidth: p.L === 'Y' ? 3 : p.L === 'Q' ? 2.4 : 1.8, '--k': pos[c.id].c}}/>; })}</svg>
        {heads.map(h => <div key={h.c} className="tj-goals-mh" style={{left: h.c * MAP_COL}}>{MAP_HEAD[h.L]}</div>)}
        {nodes.map((g, i) => { const k = kidsOf(ctx.index, g), o = open.has(g.id), q = pos[g.id]; return <div key={g.id} className={cx('tj-goals-nd2', `lv-${g.L}`, o && 'is-open', k.length > 0 && 'is-tap')} role={k.length ? 'button' : undefined} tabIndex={k.length ? 0 : undefined} aria-expanded={k.length ? o : undefined} style={{'--c': ctx.pillarOf(g.pillar).tone, '--k': q.c, '--i': i, left: q.x, top: q.y, width: q.w, height: q.h}} onClick={() => k.length && toggle(g)} onKeyDown={event => key(event, () => k.length && toggle(g))}>{card(g)}</div>; })}
      </div></div></div>}
  </>;
}
