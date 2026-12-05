import React, {useMemo, useRef, useState} from 'react';
import {LEVEL_NAMES, MONTHS, MONTHS_LONG, kidsOf, descendants, labelOf, dueOf, shortDate, isoWeekOf, isoWeekStart, weeksInYear, ymd, addDays, avg} from './goalsModel.js';
import {Rail, Icon, Ring, Bar, cx} from './goalsUi.jsx';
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

export function Row({goal, depth, top, ctx, index}) {
  const kids = kidsOf(ctx.index, goal), open = ctx.ui.exp.has(goal.id), p = ctx.pct(goal), pillar = ctx.pillarOf(goal.pillar);
  const leaf = goal.L === 'D', menu = ctx.ui.menu === goal.id, asking = ctx.ui.delAsk === goal.id;
  const linked = (goal.accs || []).map(id => { const a = ctx.accounts.find(x => x.id === id); return a ? accountLabel(a) : ctx.accounts.find(x => x.workspaceId === id)?.workspaceName; }).filter(Boolean);
  const auto = ctx.autoOf(goal), svName = goal.sav ? ctx.savings.find(x => x.id === goal.sav)?.name : '';
  if (svName) linked.push(svName);
  const sub = [pillar.name, linked.length ? `Linked ${linked.join(' + ')}` : '', goal.note].filter(Boolean).join(' · ');
  const nx = nextLevel[goal.L];
  return <div className={cx('tj-goals-lr', top && 'is-top', open && 'is-open', leaf && p >= 100 && 'is-done')} style={{'--c': pillar.tone, '--d': depth, ...ordinal(index)}}>
    <div className="tj-goals-lm" role={kids.length ? 'button' : undefined} tabIndex={kids.length ? 0 : undefined} onClick={() => kids.length && ctx.ui.toggle(goal.id)} onKeyDown={event => { if (kids.length && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); ctx.ui.toggle(goal.id); } }}>
      {leaf ? <button type="button" className="tj-goals-ck" disabled={ctx.readOnly} aria-label="Toggle done" onClick={event => { event.stopPropagation(); ctx.actions.tick(goal); }}>✓</button> : <span className={cx('tj-goals-cr', !kids.length && 'is-none', open && 'is-open')}><Icon.ChevronRight size={14}/></span>}
      <div className="tj-goals-ttl"><b><span className="tj-goals-tag">{leaf ? 'Day' : LEVEL_NAMES[goal.L]}{['M', 'Q', 'W'].includes(goal.L) ? ` · ${labelOf(goal, ctx.now)}` : ''}</span>{goal.title}</b><small>{sub}</small></div>
      <div className="tj-goals-rt">{leaf ? (auto ? <><span className="tj-goals-badge">Auto</span><b>{p}%</b></> : null) : <>{auto && <span className="tj-goals-badge">Auto</span>}<b>{p}%</b><Bar value={p}/><small>{shortDate(dueOf(goal))}</small></>}</div>
      <button type="button" className="tj-goals-more" aria-label="Goal actions" aria-expanded={menu} onClick={event => { event.stopPropagation(); ctx.ui.setMenu(menu ? null : goal.id); ctx.ui.setDelAsk(null); }}>⋯</button>
    </div>
    {menu && (asking ? <DeleteBar goal={goal} ctx={ctx}/> : <div className="tj-goals-acts">
      {nx && <button type="button" className="tj-goals-ib" disabled={ctx.readOnly} aria-label="Add under this" title="Add under this" onClick={() => ctx.actions.addUnder(goal)}><Icon.Plus size={17}/></button>}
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
    {items.length ? items.map((g, i) => <Row key={g.id} goal={g} depth={0} top ctx={ctx} index={i}/>) : <div className="tj-goals-none">No goals here yet. Use New goal to add one for this {({Y: 'year', Q: 'quarter', M: 'month', W: 'week'})[level]}.</div>}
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
    <div className="tj-goals-card tj-goals-hero"><Ring value={tasks.length ? Math.round(done / tasks.length * 100) : 0} size={84} stroke={9} label={`${done}/${tasks.length}`}/><div><small>{label}</small><b>{done} of {tasks.length} done</b><span>Week {week.week} · {daysLeft === 0 ? 'last day' : `${daysLeft} days left`}</span></div></div>
    <div className="tj-goals-card"><h3>This week</h3><p className="tj-goals-sb">Weekly goals the tasks below belong to.</p>
      {weekly.length ? <div className="tj-goals-wkc">{weekly.map((g, i) => <div key={g.id} style={{'--c': ctx.pillarOf(g.pillar).tone, ...ordinal(i)}}>
        <div className="tj-goals-wkline"><div><div className="tj-goals-wkt"><b>{g.title}</b><span>{pct(g)}%</span></div><Bar value={pct(g)}/></div>
          <button type="button" className="tj-goals-ib is-sm" disabled={ctx.readOnly} aria-label="Edit" title="Edit" onClick={() => ctx.actions.edit(g)}><Icon.Pencil size={15}/></button>
          <button type="button" className="tj-goals-ib is-sm is-danger" disabled={ctx.readOnly} aria-label="Delete" title="Delete" onClick={() => ui.setDelAsk(g.id)}><Icon.Trash2 size={15}/></button></div>
        {ui.delAsk === g.id && <DeleteBar goal={g} ctx={ctx} compact/>}
      </div>)}</div> : <div className="tj-goals-none">No weekly goal for this week yet.</div>}
    </div>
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
  </>;
}

export function BoardView({ctx, level}) {
  const {goals, year, now, pillar} = ctx;
  const [over, setOver] = useState(null), [drag, setDrag] = useState(null);
  const wk = isoWeekOf(now).week;
  let cols = level === 'Y' ? [0] : level === 'Q' ? [0, 1, 2, 3] : level === 'M' ? MONTHS.map((_, i) => i) : null;
  if (!cols) {
    const set = new Set(); for (let w = Math.max(1, wk - 1); w <= Math.min(weeksInYear(year), wk + 4); w++) set.add(w);
    goals.filter(g => g.y === year && g.L === 'W').forEach(g => set.add(g.p));
    cols = [...set].sort((a, b) => a - b);
  }
  const name = p => level === 'Y' ? String(year) : level === 'Q' ? `Q${p + 1} · ${MONTHS[p * 3]}–${MONTHS[p * 3 + 2]}` : level === 'M' ? MONTHS_LONG[p] : `Week ${p}`;
  const drop = p => { const g = goals.find(x => x.id === drag); setDrag(null); setOver(null); if (!ctx.readOnly && g && g.p !== p) ctx.actions.move(g, p, name(p)); };
  if (!goals.some(g => g.y === year)) return <EmptyPlan ctx={ctx}/>;
  return <>
    <p className="tj-goals-note">{ctx.phone ? 'Swipe across the columns. Drag to reschedule works on desktop.' : 'Scroll sideways or use the arrows for more columns. Drag a card into another column to reschedule it.'}</p>
    <Rail className="tj-goals-scroll"><div className="tj-goals-board">{cols.map((p, ci) => {
      const items = goals.filter(g => g.y === year && g.L === level && g.p === p && (pillar === 'all' || g.pillar === pillar));
      return <div key={p} className={cx('tj-goals-col', over === p && 'is-over')} style={ordinal(ci)} onDragOver={event => { if (drag) { event.preventDefault(); setOver(p); } }} onDragLeave={() => setOver(o => o === p ? null : o)} onDrop={event => { event.preventDefault(); drop(p); }}>
        <h5>{name(p)}<em>{items.length ? `${avg(items.map(ctx.pct))}%` : ''}</em></h5>
        {items.map((g, j) => <div key={g.id} className={cx('tj-goals-bc', drag === g.id && 'is-drag', ctx.landed === g.id && 'is-land')} style={{'--c': ctx.pillarOf(g.pillar).tone, '--i': ci * 2 + j}} draggable={!ctx.readOnly} onDragStart={event => { if (ctx.readOnly) { event.preventDefault(); return; } setDrag(g.id); event.dataTransfer.effectAllowed = 'move'; try { event.dataTransfer.setData('text/plain', g.id); } catch { /* ignore */ } }} onDragEnd={() => { setDrag(null); setOver(null); }}>
          <b>{g.title}</b><small><span>{ctx.pillarOf(g.pillar).name}</span><span>{ctx.pct(g)}%</span></small><Bar value={ctx.pct(g)}/></div>)}
      </div>;
    })}</div></Rail>
  </>;
}

export function CalendarView({ctx}) {
  const {goals, pillar, now} = ctx, {y, m} = ctx.ui.cal, limit = ctx.phone ? 4 : 3;
  if (!goals.length) return <EmptyPlan ctx={ctx}/>;
  const first = new Date(y, m, 1), offset = (first.getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate();
  const byDay = {};
  goals.filter(g => pillar === 'all' || g.pillar === pillar).forEach(g => { const d = dueOf(g); if (d.getFullYear() === y && d.getMonth() === m) (byDay[d.getDate()] = byDay[d.getDate()] || []).push(g); });
  const cells = [];
  ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].forEach(d => cells.push(<div key={`h${d}`} className="tj-goals-dw">{d}</div>));
  for (let i = 0; i < offset; i++) cells.push(<div key={`o${i}`} className="tj-goals-cd is-out"/>);
  for (let d = 1; d <= days; d++) {
    const list = byDay[d] || [], today = y === now.getFullYear() && m === now.getMonth() && d === now.getDate();
    cells.push(<div key={d} className={cx('tj-goals-cd', today && 'is-today')} style={ordinal(offset + d)}><span>{d}</span>
      {list.slice(0, limit).map(g => <span key={g.id} className="tj-goals-cp" style={{'--c': ctx.pillarOf(g.pillar).tone}} title={g.title}>{LEVEL_NAMES[g.L][0]} · {g.title}</span>)}
      {list.length > limit && !ctx.phone && <span className="tj-goals-more-n">+{list.length - limit} more</span>}</div>);
  }
  return <div className="tj-goals-card"><div className="tj-goals-cn"><button type="button" className="tj-goals-btn" aria-label="Previous month" onClick={() => ctx.ui.stepCal(-1)}>‹</button><b>{MONTHS_LONG[m]} {y}</b><button type="button" className="tj-goals-btn" aria-label="Next month" onClick={() => ctx.ui.stepCal(1)}>›</button></div>
    <div className="tj-goals-cal">{cells}</div><p className="tj-goals-note">Goals sit on the day they are due. Annual and quarterly goals land on the last day of their period.</p></div>;
}

export function MapView({ctx}) {
  const {goals, year, pillar, ui} = ctx;
  const pid = pillar === 'all' ? (ctx.pillars.find(p => goals.some(g => g.y === year && g.pillar === p.id))?.id) : pillar;
  const roots = goals.filter(g => g.y === year && g.pillar === pid && !(g.par && ctx.index.byId.has(g.par)));
  const layout = useMemo(() => {
    const colIndex = {Y: 0, Q: 1, M: 2, W: 3, D: 4}, width = 190, rowH = 62, pos = {}, nodes = [], links = [];
    let row = 0;
    const place = g => { const k = kidsOf(ctx.index, g); let y; if (!k.length) { y = row * rowH; row++; } else { const ys = k.map(place); y = (ys[0] + ys[ys.length - 1]) / 2; } pos[g.id] = {x: colIndex[g.L] * width, y, c: colIndex[g.L]}; nodes.push(g); return y; };
    roots.forEach(place);
    nodes.forEach(g => kidsOf(ctx.index, g).forEach(c => links.push([g, c])));
    return {pos, nodes, links, W: 4 * width + 160, H: Math.max(1, row) * rowH + 10};
  }, [ctx.index, pid, year]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!goals.some(g => g.y === year)) return <EmptyPlan ctx={ctx}/>;
  if (!roots.length) return <div className="tj-goals-card tj-goals-empty"><b>{pid ? `${ctx.pillarOf(pid).name} has no goals yet` : 'No goals to map yet'}</b><p>Add a goal and the map will draw its whole tree.</p><div className="tj-goals-row"><button type="button" className="tj-goals-btn is-primary" disabled={ctx.readOnly} onClick={ctx.actions.create}>New goal</button></div></div>;
  const z = ui.zoom, {pos, nodes, links, W, H} = layout;
  return <>
    <div className="tj-goals-mt"><span className="tj-goals-note">{ctx.pillarOf(pid).name} · {nodes.length} goals, {links.length} links{pillar === 'all' ? ' · pick an area to switch' : ''}</span><span style={{flex: 1}}/>
      <button type="button" className="tj-goals-btn" aria-label="Zoom out" onClick={() => ui.setZoom(Math.max(.4, +(z - .1).toFixed(2)))}>−</button><span className="tj-goals-note">{Math.round(z * 100)}%</span><button type="button" className="tj-goals-btn" aria-label="Zoom in" onClick={() => ui.setZoom(Math.min(1.4, +(z + .1).toFixed(2)))}>＋</button><button type="button" className="tj-goals-btn" onClick={() => ui.setZoom(ctx.phone ? .5 : .8)}>Fit all</button></div>
    <div className="tj-goals-mapbox"><div style={{width: W * z, height: H * z}}><div className="tj-goals-mapin" style={{width: W, height: H, transform: `scale(${z})`}}>
      <svg width={W} height={H} aria-hidden="true">{links.map(([p, c]) => { const x1 = pos[p.id].x + 160, y1 = pos[p.id].y + 27, x2 = pos[c.id].x, y2 = pos[c.id].y + 27, mx = (x1 + x2) / 2; return <path key={`${p.id}-${c.id}`} pathLength="1" d={`M${x1} ${y1} C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}`} style={{stroke: ctx.pillarOf(p.pillar).tone, '--k': pos[c.id].c}}/>; })}</svg>
      {nodes.map((g, i) => <div key={g.id} className="tj-goals-nd" style={{'--c': ctx.pillarOf(g.pillar).tone, '--k': pos[g.id].c, '--i': i, left: pos[g.id].x, top: pos[g.id].y}}><small><span>{g.L === 'D' ? 'Day' : labelOf(g, ctx.now)}</span><span>{g.L === 'D' ? (ctx.pct(g) >= 100 ? 'Done' : 'Open') : `${ctx.pct(g)}%`}</span></small><b>{g.title}</b></div>)}
    </div></div></div>
  </>;
}
