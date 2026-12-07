import React, {useEffect, useMemo, useRef, useState} from 'react';
import {LEVEL_NAMES, currencySymbol, currentBalance, pnlBetween, MONTHS, MONTHS_LONG, kidsOf, descendants, labelOf, dueOf, shortDate, periodRange, parseYmd, isoWeekOf, isoWeekStart, monthWeeks, ymd, addDays, avg} from './goalsModel.js';
import {Rail, Icon, Ring, Bar, Sheet, cx, money} from './goalsUi.jsx';
import {accountLabel} from './goalsAccounts.js';
import GoalAccountProgress from './GoalAccountProgress.jsx';
import {goalDisplayPercent} from './goalAccountProgress.js';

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
  const kids = kidsOf(ctx.index, goal), open = ctx.ui.exp.has(goal.id), p = goalDisplayPercent(goal, ctx), pillar = ctx.pillarOf(goal.pillar);
  const leaf = goal.L === 'D', menu = ctx.ui.menu === goal.id, asking = ctx.ui.delAsk === goal.id;
  const linked = (goal.accs || []).map(id => { const a = ctx.accounts.find(x => x.id === id); return a ? accountLabel(a) : ctx.accounts.find(x => x.workspaceId === id)?.workspaceName; }).filter(Boolean);
  const auto = ctx.autoOf(goal), svName = goal.sav ? ctx.savings.find(x => x.id === goal.sav)?.name : '';
  if (svName) linked.push(svName);
  const sub = [pillar.name, linked.length ? `Linked ${linked.join(' + ')}` : '', goal.note].filter(Boolean).join(' · ');
  const nx = nextLevel[goal.L], L = goal.L;
  // Every level that has goals under it has its own header. Its kids hang from it, a small chip for their period.
  const parent = kids.length > 0, nested = depth > 0, chip = nested && !leaf ? chipOf(goal) : '';
  const linkText = linked.length ? `Linked ${linked.join(' + ')}` : '';
  const subText = leaf ? (goal.note || '') : nested ? [rangeText(goal), parent ? `${kids.length} inside` : '', linkText, goal.note].filter(Boolean).join(' · ') : sub;
  // A month or quarter listed on its own with nothing under it yet keeps the same card, with a soft empty chip.
  const hollow = !parent && !nested && (L === 'Q' || L === 'M' || L === 'W'), shell = (parent && !nested) || hollow;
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
      <div className="tj-goals-ptail">{auto?.carried > 0 && <span className="tj-goals-badge is-carry">+{money(auto.carried, currencySymbol(auto.currency))} carried</span>}{auto && <span className="tj-goals-badge">Auto</span>}<b className="tj-goals-ppct">{p}%</b><span className="tj-goals-pring"><Ring value={p} label={`${p}%`} size={60} stroke={7} tone="var(--c)" small/></span><span className={cx('tj-goals-cr', open && 'is-open')}><Icon.ChevronRight size={14}/></span>{more}</div>
    </div>;
  }
  const day = leaf ? parseYmd(goal.date) : null, today = leaf && goal.date === ymd(ctx.now);
  return <div data-gid={goal.id} className={cx('tj-goals-lr', top && 'is-top', nested && parent && 'is-nparent', open && 'is-open', shell && 'is-parent', shell && `lv-${L}`, chip && 'is-kid', nested && leaf && 'is-dkid', leaf && p >= 100 && 'is-done')} style={{'--c': pillar.tone, '--d': depth, ...ordinal(index)}}>
    {shell ? head : <div className="tj-goals-lm" role={nested && parent ? 'button' : undefined} tabIndex={nested && parent ? 0 : undefined} aria-expanded={nested && parent ? open : undefined} onClick={nested && parent ? toggle : undefined} onKeyDown={nested && parent ? event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); toggle(); } } : undefined}>
      {leaf ? <button type="button" className="tj-goals-ck" disabled={ctx.readOnly} aria-label="Toggle done" onClick={event => { event.stopPropagation(); ctx.actions.tick(goal); }}>✓</button> : chip ? <span className="tj-goals-chip2" aria-hidden="true">{chip}</span> : <span className="tj-goals-cr is-none"><Icon.ChevronRight size={14}/></span>}
      <div className="tj-goals-ttl"><b>{!nested && <span className="tj-goals-tag">{LEVEL_NAMES[L]}{['M', 'Q', 'W'].includes(L) ? ` · ${labelOf(goal, ctx.now)}` : ''}</span>}{goal.title}</b>{subText && <small>{subText}</small>}</div>
      <div className="tj-goals-rt">{leaf ? <>{auto?.carried > 0 && <span className="tj-goals-badge is-carry">+{money(auto.carried, currencySymbol(auto.currency))} carried</span>}{auto && <span className="tj-goals-badge">Auto</span>}{day && <span className={cx('tj-goals-dtag', today && 'is-today')}>{today ? 'TODAY' : `${DOW[day.getDay()]} ${day.getDate()}`}</span>}</> : <>{auto && <span className="tj-goals-badge">Auto</span>}<b>{p}%</b><Bar value={p}/><small>{shortDate(dueOf(goal))}</small></>}</div>
      {more}
    </div>}
    {!nested && <GoalAccountProgress goal={goal} ctx={ctx}/>}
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

// Phone Goals: start at the annual goals and step down one level at a time, each level sliding in.
function GoalsDrill({ctx}) {
  const {goals, year, pillar, pct} = ctx;
  const [stack, setStack] = useState([]), [dir, setDir] = useState(1), [open, setOpen] = useState(null);
  useEffect(() => { setStack([]); setOpen(null); }, [year, pillar]);
  if (!goals.some(g => g.y === year)) return <EmptyPlan ctx={ctx}/>;
  const ids = new Set(goals.filter(g => g.y === year && (pillar === 'all' || g.pillar === pillar)).map(g => g.id));
  const live = stack.map(id => ctx.index.byId.get(id)).filter(Boolean);
  const cur = live[live.length - 1];
  const list = cur ? kidsOf(ctx.index, cur) : goals.filter(g => ids.has(g.id) && !(g.par && ids.has(g.par)));
  const tag = g => g.L === 'Y' ? String(g.y) : g.L === 'D' ? shortDate(parseYmd(g.date) || dueOf(g)) : chipOf(g);
  const into = g => { setDir(1); setOpen(null); setStack(s => [...s, g.id]); };
  const back = n => { setDir(-1); setOpen(null); setStack(s => s.slice(0, n)); };
  const linked = g => { const a = ctx.autoOf(g); return a?.amount ? a : null; };
  const cash = (v, c) => money(Math.round((Number(v) || 0) * 100) / 100, currencySymbol(c || 'USD'));
  const sub = g => { const n = kidsOf(ctx.index, g).length, a = linked(g); return [g.L === 'Y' ? 'Annual' : rangeText(g), n ? `${n} inside` : '', a ? `${cash(a.actual, a.currency)} of ${cash(a.target, a.currency)}` : ''].filter(Boolean).join(' · '); };
  return <div className="tj-gd">
    {cur && <div className="tj-gd-nav"><button type="button" className="tj-gd-back" aria-label="Back" onClick={() => back(live.length - 1)}>‹</button>
      <div className="tj-gd-crumb">{live.map((g, i) => <button type="button" key={g.id} className={cx(i === live.length - 1 && 'is-on')} onClick={() => back(i + 1)}>{tag(g)}</button>)}</div></div>}
    <div className="tj-gd-page" key={stack.join('/') || 'root'} style={{'--d': dir}}>
      {cur ? <div className="tj-gd-head" style={{'--c': ctx.pillarOf(cur.pillar).tone}}>
        <small>{ctx.pillarOf(cur.pillar).name} · {LEVEL_NAMES[cur.L]} goal</small><b>{cur.title}</b>
        <span className="tj-gt2-bar"><i style={{transform: `scaleX(${Math.max(0, Math.min(100, pct(cur))) / 100})`}}/></span>
        <p>{pct(cur)}% done · {sub(cur)}</p>
        {!ctx.readOnly && <div className="tj-gt2-acts tj-gd-hacts">
          {(cur.L === 'D' || cur.type !== 'Number') && !kidsOf(ctx.index, cur).length && <button type="button" onClick={() => ctx.actions.tick(cur)}>{pct(cur) >= 100 ? 'Not done' : 'Mark done'}</button>}
          <button type="button" onClick={() => ctx.actions.edit(cur)}>Edit</button>
          {cur.L !== 'Y' && <button type="button" onClick={() => ctx.actions.next(cur)}>{cur.L === 'D' ? 'Tomorrow' : 'Next period'}</button>}
          <button type="button" className="is-danger" onClick={() => ctx.ui.setDelAsk(cur.id)}>Delete</button>
        </div>}
        {ctx.ui.delAsk === cur.id && <DeleteBar goal={cur} ctx={ctx} compact/>}</div>
        : <div className="tj-gd-intro"><b>{year} plan</b><span>Tap a goal to step inside it.</span></div>}
      {list.length ? list.map((g, i) => { const p = pct(g), kids = kidsOf(ctx.index, g).length, isOpen = open === g.id, c = ctx.pillarOf(g.pillar).tone;
        return <div key={g.id} className="tj-gd-card" style={{'--c': c, '--i': i}}>
          <button type="button" className="tj-gd-main" onClick={() => (kids ? into(g) : setOpen(o => o === g.id ? null : g.id))}>
            <span className="tj-gd-tag">{tag(g)}</span>
            <span className="tj-gd-tt"><b>{g.title}</b><small>{sub(g)}</small></span>
            <span className="tj-gd-pc">{p}%{kids > 0 && <i>›</i>}</span>
            <span className="tj-gt2-bar is-sm"><i style={{transform: `scaleX(${Math.max(0, Math.min(100, p)) / 100})`}}/></span>
          </button>
          {isOpen && <div className="tj-gt2-acts">
            {(g.L === 'D' || g.type !== 'Number') && <button type="button" disabled={ctx.readOnly} onClick={() => ctx.actions.tick(g)}>{p >= 100 ? 'Not done' : 'Mark done'}</button>}
            <button type="button" disabled={ctx.readOnly} onClick={() => ctx.actions.edit(g)}>Edit</button>
            {nextLevel[g.L] && <button type="button" disabled={ctx.readOnly} onClick={() => ctx.actions.addUnder(g)}>Add under</button>}
            {g.L !== 'Y' && <button type="button" disabled={ctx.readOnly} onClick={() => ctx.actions.next(g)}>{g.L === 'D' ? 'Tomorrow' : 'Next period'}</button>}
            <button type="button" className="is-danger" disabled={ctx.readOnly} onClick={() => ctx.ui.setDelAsk(g.id)}>Delete</button>
          </div>}
          {isOpen && ctx.ui.delAsk === g.id && <DeleteBar goal={g} ctx={ctx} compact/>}
        </div>; })
        : <div className="tj-gt2-empty"><b>Nothing inside yet</b><span>Use + to add a goal under this one.</span></div>}
      {cur && nextLevel[cur.L] && !ctx.readOnly && <button type="button" className="tj-gd-add" onClick={() => ctx.actions.addUnder(cur)}>+ Add under {cur.title}</button>}
    </div>
  </div>;
}

export function ListView({ctx, level}) {
  if (ctx.phone) return <GoalsDrill ctx={ctx}/>;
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
  if (ctx.phone) return <TodayPhone ctx={ctx}/>;
  return <TodayDesk ctx={ctx}/>;
}

// Phone Today: a week strip, one clear card for the day, and a timeline of tasks grouped by area.
function TodayPhone({ctx}) {
  const {goals, now, pillars, pct, ui} = ctx;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const [day, setDay] = useState(today), [menu, setMenu] = useState(null), [pop, setPop] = useState(null);
  const area = g => ctx.pillar === 'all' || g.pillar === ctx.pillar;
  const wk = isoWeekOf(day), mon = isoWeekStart(wk.year, wk.week), key = ymd(day), isToday = key === ymd(today);
  const tasksOf = d => goals.filter(g => g.L === 'D' && g.date === ymd(d) && area(g));
  const tasks = tasksOf(day), done = tasks.filter(g => pct(g) >= 100).length, share = tasks.length ? Math.round(done / tasks.length * 100) : 0;
  const weekly = goals.filter(g => g.L === 'W' && g.y === wk.year && g.p === wk.week && area(g));
  const left = 7 - ((day.getDay() + 6) % 7) - 1;
  const linked = g => { const a = ctx.autoOf(g); return a?.amount ? a : null; };
  const cash = (v, c) => money(Math.round((Number(v) || 0) * 100) / 100, currencySymbol(c || 'USD'));
  const tick = g => { setPop(g.id); setTimeout(() => setPop(null), 420); ctx.actions.tick(g); };
  const groups = pillars.map(p => ({p, list: tasks.filter(t => t.pillar === p.id)})).filter(x => x.list.length);
  return <div className="tj-gt2">
    <div className="tj-gt2-week">{Array.from({length: 7}, (_, i) => { const d = addDays(mon, i), list = tasksOf(d), all = list.length && list.every(g => pct(g) >= 100);
      return <button type="button" key={i} className={cx(ymd(d) === key && 'is-on', ymd(d) === ymd(today) && 'is-today', all && 'is-done')} onClick={() => setDay(d)}>
        <span>{DOW[d.getDay()].slice(0, 2)}</span><i>{d.getDate()}</i>{list.length > 0 && !all && <em/>}</button>; })}</div>
    <div className="tj-gt2-hero" key={key}>
      <small>{isToday ? 'Today' : day.toLocaleDateString(undefined, {weekday: 'long'})} · Week {wk.week}</small>
      <b>{tasks.length ? `${done} of ${tasks.length} done` : 'Nothing planned'}</b>
      <span className="tj-gt2-bar"><i style={{transform: `scaleX(${share / 100})`}}/></span>
      <p>{left} day{left === 1 ? '' : 's'} left this week{weekly.length ? ` · ${weekly.length} weekly goal${weekly.length === 1 ? '' : 's'}` : ''}</p>
    </div>
    {groups.length ? <div className="tj-gt2-tl" key={`t${key}`}>{groups.map(({p, list}) => <div key={p.id} style={{'--c': p.tone}}>
      <div className="tj-gt2-tp">{p.name}</div>
      {list.map((g, i) => { const dn = pct(g) >= 100, par = g.par ? ctx.index.byId.get(g.par) : null, a = linked(g);
        return <div key={g.id} className={cx('tj-gt2-task', dn && 'is-done')} style={{'--i': i}}>
          <span className="tj-gt2-ic">{p.symbol || p.name[0]}</span>
          <div className="tj-gt2-tt" onClick={() => setMenu(m => m === g.id ? null : g.id)}><b>{g.title}</b>
            {par && <small>Feeds <em>{chipOf(par)} · {par.title}</em></small>}
            {a && <small><b>{cash(a.actual, a.currency)}</b> of {cash(a.target, a.currency)} profit</small>}</div>
          <button type="button" className={cx('tj-gt2-ck', pop === g.id && 'is-pop')} disabled={ctx.readOnly} aria-label={dn ? 'Mark not done' : 'Mark done'} onClick={() => tick(g)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4 8-9"/></svg></button>
          {menu === g.id && <div className="tj-gt2-acts"><button type="button" onClick={() => { setMenu(null); ctx.actions.edit(g); }}>Edit</button>{!dn && <button type="button" onClick={() => { setMenu(null); ctx.actions.next(g); }}>Tomorrow</button>}{par && <button type="button" onClick={() => { setMenu(null); ui.openInList(par); }}>Open goal</button>}<button type="button" className="is-danger" onClick={() => { setMenu(null); ui.setDelAsk(g.id); }}>Delete</button></div>}
          {ui.delAsk === g.id && <div className="tj-gt2-del"><DeleteBar goal={g} ctx={ctx} compact/></div>}
        </div>; })}
    </div>)}</div>
      : <div className="tj-gt2-empty"><b>{isToday ? 'A clear day' : 'Nothing on this day'}</b><span>Tap + to add a task under one of this week’s goals.</span></div>}
    {weekly.length > 0 && <><div className="tj-gt2-tp is-plain">This week · W{wk.week}</div>
      {weekly.map(g => { const p = pct(g), a = linked(g); return <button type="button" key={g.id} className="tj-gt2-wg" style={{'--c': ctx.pillarOf(g.pillar).tone}} onClick={() => ui.openInList(g)}>
        <span><b>{g.title}</b><small>{a ? `${cash(a.actual, a.currency)} of ${cash(a.target, a.currency)}` : `${p}% done`}</small></span><strong>{p}%</strong><span className="tj-gt2-bar is-sm"><i style={{transform: `scaleX(${Math.max(0, Math.min(100, p)) / 100})`}}/></span></button>; })}</>}
  </div>;
}

function TodayDesk({ctx}) {
  const {goals, now, pillars, pct, ui} = ctx;
  const [menu, setMenu] = useState(null);
  if (!goals.length) return <EmptyPlan ctx={ctx}/>;
  const area = g => ctx.pillar === 'all' || g.pillar === ctx.pillar;
  const todayKey = ymd(now), week = isoWeekOf(now), mon = isoWeekStart(week.year, week.week);
  const tasks = goals.filter(g => g.L === 'D' && g.date === todayKey && area(g));
  const done = tasks.filter(g => pct(g) >= 100).length, share = tasks.length ? Math.round(done / tasks.length * 100) : 0;
  const weekly = goals.filter(g => g.L === 'W' && g.y === week.year && g.p === week.week && area(g));
  const daysLeft = 7 - ((now.getDay() + 6) % 7) - 1;
  const usedAreas = pillars.filter(p => tasks.some(t => t.pillar === p.id));
  const accName = g => (g.accs || []).map(id => ctx.accounts.find(a => a.id === id || a.workspaceId === id)?.name).filter(Boolean).join(' + ');
  const linked = g => { const a = ctx.autoOf(g); return a?.amount ? a : null; };
  const cash = (v, c) => money(Math.round((Number(v) || 0) * 100) / 100, currencySymbol(c || 'USD'));
  const bal = g => (g.accs || []).reduce((t, id) => { const a = ctx.accounts.find(x => x.id === id); return t + (a ? currentBalance(a) : 0); }, 0);
  return <div className="tj-gt">
    <div className="tj-gt-hero">
      <div><small>Today · {now.toLocaleDateString(undefined, {weekday: 'long', month: 'long', day: 'numeric'})}</small>
        <h2>{done} of {tasks.length} done</h2>
        <p>Week {week.week} · {daysLeft} day{daysLeft === 1 ? '' : 's'} left{tasks.length ? ' · every task here feeds a weekly goal' : ''}</p>
        <div className="tj-gt-hb"><i style={{width: `${share}%`}}/></div></div>
      {usedAreas.length > 0 && <div className="tj-gt-areas">{usedAreas.map(p => { const t = tasks.filter(g => g.pillar === p.id), d = t.filter(g => pct(g) >= 100).length; return <div key={p.id} style={{'--c': p.tone, '--p': `${t.length ? d / t.length * 100 : 0}%`}}><small>{p.name}</small><b>{d}/{t.length}</b><i/></div>; })}</div>}
    </div>
    <div className="tj-gt-grid">
      <section className="tj-gt-box">
        <div className="tj-gt-bh"><div><b>Today’s tasks</b><small>Tick them off as you go</small></div><button type="button" className="tj-gt-add" disabled={ctx.readOnly} onClick={ctx.actions.create}>+ Add task</button></div>
        {tasks.length ? tasks.map(g => { const p = pct(g), par = g.par ? ctx.index.byId.get(g.par) : null, a = linked(g), names = accName(g) || (par && accName(par));
          return <div key={g.id}><div className={cx('tj-gt-task', p >= 100 && 'is-done')} style={{'--c': ctx.pillarOf(g.pillar).tone}}>
            <button type="button" className="tj-gt-ck" disabled={ctx.readOnly} aria-label={p >= 100 ? 'Mark not done' : 'Mark done'} onClick={() => ctx.actions.tick(g)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4 8-9"/></svg></button>
            <div className="tj-gt-tt"><b>{g.title}</b>
              {par && <button type="button" className="tj-gt-link" onClick={() => ui.openInList(par)}>Feeds <span>{chipOf(par)}</span>{par.title}{names ? ` · ${names}` : ''}</button>}
              {a && <div className="tj-gt-mini"><span><b>{cash(a.actual, a.currency)}</b> of {cash(a.target, a.currency)} profit</span><span>Bal <b>{cash(bal(g), a.currency)}</b></span></div>}</div>
            <span className="tj-gt-morew"><button type="button" className="tj-gt-more" aria-label="Task actions" aria-expanded={menu === g.id} disabled={ctx.readOnly} onClick={() => setMenu(m => m === g.id ? null : g.id)}>⋯</button>
              {menu === g.id && <div className="tj-gp-menu" role="menu"><button type="button" role="menuitem" onClick={() => { setMenu(null); ctx.actions.edit(g); }}>Edit task</button>{p < 100 && <button type="button" role="menuitem" onClick={() => { setMenu(null); ctx.actions.next(g); }}>Move to tomorrow</button>}<button type="button" role="menuitem" className="is-danger" onClick={() => { setMenu(null); ui.setDelAsk(g.id); }}>Delete task</button></div>}</span>
          </div>{ui.delAsk === g.id && <DeleteBar goal={g} ctx={ctx} compact/>}</div>; })
          : <div className="tj-gc-empty">Nothing planned for today. Add a task under one of this week’s goals.</div>}
      </section>
      <section className="tj-gt-box">
        <div className="tj-gt-bh"><div><b>This week · W{week.week}</b><small>{shortDate(mon)} – {shortDate(addDays(mon, 6))}</small></div></div>
        <div className="tj-gt-days">{Array.from({length: 7}, (_, i) => { const d = addDays(mon, i), has = goals.some(g => g.L === 'D' && g.date === ymd(d) && area(g)); return <span key={i} className={cx(ymd(d) === todayKey && 'is-on', has && 'is-dot')}>{DOW[d.getDay()].toUpperCase()}<b>{d.getDate()}</b></span>; })}</div>
        {weekly.length ? weekly.map(g => { const p = pct(g), a = linked(g), names = accName(g), late = p < 100;
          return <div key={g.id} className="tj-gc-g" style={{'--c': ctx.pillarOf(g.pillar).tone}}>
            <div className="tj-gc-gr"><span className="tj-gc-tag">W{g.p} · {names || ctx.pillarOf(g.pillar).name}</span><span className={cx('tj-gt-st', !late && 'is-ok')}>{late ? (daysLeft <= 2 ? 'Behind' : 'In progress') : 'Done'}</span></div>
            <b>{g.title}</b><span className="tj-gc-bar"><i style={{width: `${Math.max(0, Math.min(100, p))}%`}}/></span>
            <div className="tj-gc-gf"><span>{a ? <><b>{cash(a.actual, a.currency)}</b> of {cash(a.target, a.currency)} · bal {cash(bal(g), a.currency)}</> : <><b>{p}%</b> done</>}</span><button type="button" onClick={() => ui.openInList(g)}>Open ›</button></div>
          </div>; }) : <div className="tj-gc-empty">No weekly goals this week.</div>}
      </section>
    </div>
  </div>;
}



const REVIEW_KEY = 'tj:goals-week-review';
const readReview = () => { try { return JSON.parse(globalThis.localStorage?.getItem(REVIEW_KEY) || '{}'); } catch { return {}; } };

// Calendar: daily tasks sit on their day, weekly goals run across their week, monthly goals sit in a strip on top,
// and every Sunday carries a weekly review.
export function CalendarView({ctx}) {
  if (ctx.phone) return <ReviewPhone ctx={ctx}/>;
  return <CalendarGrid ctx={ctx}/>;
}

// Phone Review: a week grid of what got done, the weekend review, and the month calendar.
function ReviewPhone({ctx}) {
  const {goals, now, pct, pillars} = ctx;
  const [tab, setTab] = useState('week'), [off, setOff] = useState(0), [reviewed, setReviewed] = useState(readReview);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const mon = addDays(addDays(today, -((today.getDay() + 6) % 7)), off * 7), wk = isoWeekOf(addDays(mon, 3));
  const area = g => ctx.pillar === 'all' || g.pillar === ctx.pillar;
  const days = Array.from({length: 7}, (_, i) => addDays(mon, i));
  const dayTasks = d => goals.filter(g => g.L === 'D' && g.date === ymd(d) && area(g));
  const rows = pillars.filter(p => area({pillar: p.id}) && (goals.some(g => g.pillar === p.id && g.L === 'D' && days.some(d => g.date === ymd(d))) || goals.some(g => g.pillar === p.id && g.L === 'W' && g.y === wk.year && g.p === wk.week)));
  const cell = (p, d) => { const t = dayTasks(d).filter(g => g.pillar === p.id); return !t.length ? 'none' : t.every(g => pct(g) >= 100) ? 'full' : t.some(g => pct(g) >= 100) ? 'part' : 'open'; };
  const all = days.flatMap(dayTasks), doneN = all.filter(g => pct(g) >= 100).length;
  const perDay = days.map(d => dayTasks(d).filter(g => pct(g) >= 100).length), best = Math.max(0, ...perDay);
  let streak = 0, run = 0; days.forEach(d => { const t = dayTasks(d); if (t.length && t.every(g => pct(g) >= 100)) { run += 1; streak = Math.max(streak, run); } else if (t.length) run = 0; });
  const weekly = goals.filter(g => g.L === 'W' && g.y === wk.year && g.p === wk.week && area(g));
  const key = `${wk.year}-W${wk.week}`, rev = !!reviewed[key];
  const setRev = on => { const n = {...reviewed}; if (on) n[key] = 1; else delete n[key]; setReviewed(n); try { globalThis.localStorage?.setItem(REVIEW_KEY, JSON.stringify(n)); } catch { /* storage unavailable */ } };
  const linked = g => { const a = ctx.autoOf(g); return a?.amount ? a : null; };
  const cash = (v, c) => money(Math.round((Number(v) || 0) * 100) / 100, currencySymbol(c || 'USD'));
  return <div className="tj-rv2">
    <div className="tj-rv2-seg"><button type="button" className={cx(tab === 'week' && 'is-on')} onClick={() => setTab('week')}>Week</button><button type="button" className={cx(tab === 'month' && 'is-on')} onClick={() => setTab('month')}>Month</button><i style={{transform: `translate3d(${tab === 'week' ? 0 : 100}%,0,0)`}}/></div>
    {tab === 'month' ? <div className="tj-rv2-page" key="m"><CalendarGrid ctx={ctx}/></div> : <div className="tj-rv2-page" key={`w${off}`}>
      <div className="tj-rv2-card">
        <div className="tj-rv2-hd"><button type="button" aria-label="Previous week" onClick={() => setOff(o => o - 1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg></button><b>W{wk.week} · {shortDate(mon)} – {shortDate(addDays(mon, 6))}</b><button type="button" aria-label="Next week" onClick={() => setOff(o => o + 1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg></button></div>
        <div className="tj-rv2-grid"><span/>{days.map(d => <span key={ymd(d)} className={cx('tj-rv2-d', ymd(d) === ymd(today) && 'is-today')}>{DOW[d.getDay()][0]}</span>)}
          {rows.length ? rows.map(p => <React.Fragment key={p.id}><b style={{'--c': p.tone}}>{p.name}</b>{days.map(d => <i key={ymd(d)} className={`is-${cell(p, d)}`} style={{'--c': p.tone}}/>)}</React.Fragment>) : <em>No tasks this week yet.</em>}</div>
        <div className="tj-rv2-big"><div><b className="is-a">{all.length ? Math.round(doneN / all.length * 100) : 0}<small>%</small></b><small>Met</small></div><div><b className="is-b">{best}</b><small>Best day</small></div><div><b className="is-c">{doneN}</b><small>Done</small></div><div><b className="is-d">{streak}<small>d</small></b><small>Streak</small></div></div>
      </div>
      <div className="tj-rv2-review">
        <div className="tj-rv2-hd2"><b>Weekend review</b><small>{rev ? '✓ Reviewed' : 'Saturday or Sunday'}</small></div>
        <span className="tj-gt2-bar"><i style={{transform: `scaleX(${weekly.length ? weekly.filter(g => pct(g) >= 100).length / weekly.length : 0})`}}/></span>
        <p>{weekly.length} weekly goal{weekly.length === 1 ? '' : 's'} · {weekly.filter(g => pct(g) >= 100).length} finished</p>
        {weekly.map(g => { const a = linked(g), p = pct(g); return <button type="button" key={g.id} className="tj-gt2-wg" style={{'--c': ctx.pillarOf(g.pillar).tone}} onClick={() => ctx.ui.openInList(g)}><span><b>{g.title}</b><small>{a ? `${cash(a.actual, a.currency)} of ${cash(a.target, a.currency)}` : `${p}% done`}</small></span><strong>{p}%</strong></button>; })}
        <button type="button" className={cx('tj-rv2-btn', rev && 'is-done')} onClick={() => setRev(!rev)}>{rev ? '✓ Week reviewed' : 'Review this week'}</button>
      </div>
    </div>}
  </div>;
}

// Phone Progress: a pace line for every linked money goal this month, ahead or behind where it should be today.
export function ProgressPhone({ctx, children}) {
  const {goals, now, pct} = ctx;
  const [plans, setPlans] = useState(false);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const live = goals.filter(g => g.type === 'Number' && g.accs?.length && g.tg === 'Amount' && (ctx.pillar === 'all' || g.pillar === ctx.pillar) && (g.L === 'M' || g.L === 'Q') && periodRange(g)[0] <= today && periodRange(g)[1] > today);
  const cash = (v, c) => money(Math.round((Number(v) || 0) * 100) / 100, currencySymbol(c || 'USD'));
  const accts = ctx.accounts.filter(a => live.some(g => g.accs.includes(a.id) || g.accs.includes(a.workspaceId)));
  return <div className="tj-pg">
    {live.length ? live.map((g, gi) => { const a = ctx.autoOf(g); if (!a?.amount) return null;
      const [from, to] = periodRange(g), total = Math.round((to - from) / 86400000), gone = Math.min(total, Math.round((today - from) / 86400000) + 1);
      const accs = ctx.accounts.filter(x => g.accs.includes(x.id) || g.accs.includes(x.workspaceId));
      const pts = Array.from({length: gone}, (_, i) => accs.reduce((t, x) => t + pnlBetween(x, from, addDays(from, i + 1)), 0));
      const should = a.target * gone / total, diff = a.actual - should, state = a.actual >= a.target ? 'done' : diff >= -a.target * .03 ? 'ok' : 'bad';
      const W = 300, H = 96, max = Math.max(a.target, ...pts, 1), min = Math.min(0, ...pts), y = v => H - 8 - (v - min) / (max - min) * (H - 16), x = i => (i + 1) / total * W;
      const path = pts.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ');
      return <div key={g.id} className={cx('tj-pg-card', `is-${state}`)} style={{'--i': gi}}>
        <div className="tj-pg-r"><span><small>{accs.map(x => x.name).join(' + ')}</small><b>{g.title}</b></span><em>{state === 'done' ? 'Target hit' : state === 'ok' ? 'On pace' : 'Behind pace'}</em></div>
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true"><line x1="0" y1={y(0)} x2={W} y2={y(a.target)} className="tj-pg-goal"/>{path && <path d={path} className="tj-pg-line"/>}{pts.length > 0 && <circle cx={x(pts.length - 1)} cy={y(pts[pts.length - 1])} r="5" className="tj-pg-dot"/>}</svg>
        <div className="tj-pg-f"><span><b>{cash(a.actual, a.currency)}</b> of {cash(a.target, a.currency)} · should be at <b>{cash(should, a.currency)}</b></span><span>{total - gone} days left</span></div>
      </div>; }) : <div className="tj-gt2-empty"><b>No money goals running now</b><span>Link an account to a monthly goal with an amount target to see its pace.</span></div>}
    {accts.length > 0 && <div className="tj-pg-accts">{accts.map(x => <div key={x.id}><small>{x.name}</small><b>{cash(currentBalance(x), x.baseCurrency)}</b></div>)}</div>}
    <button type="button" className="tj-gd-add" onClick={() => setPlans(v => !v)}>{plans ? 'Hide account plans' : 'Account plans and targets'}</button>
    {plans && <div className="tj-rv2-page">{children}</div>}
  </div>;
}

function CalendarGrid({ctx}) {
  const {goals, pillar, now} = ctx, {y, m} = ctx.ui.cal, pct = ctx.pct;
  const [pick, setPick] = useState(null), [reviewed, setReviewed] = useState(readReview), panelRef = useRef(null);
  useEffect(() => { if (ctx.phone && pick && panelRef.current) panelRef.current.scrollIntoView({behavior: 'smooth', block: 'nearest'}); }, [pick, ctx.phone]);
  if (!goals.length) return <EmptyPlan ctx={ctx}/>;
  const area = g => pillar === 'all' || g.pillar === pillar;
  const inMonth = y === now.getFullYear() && m === now.getMonth();
  const sel = pick && pick.getFullYear() === y && pick.getMonth() === m ? pick : inMonth ? new Date(now.getFullYear(), now.getMonth(), now.getDate()) : new Date(y, m, 1);
  const monthGoals = goals.filter(g => area(g) && g.L === 'M' && g.y === y && g.p === m);
  const first = new Date(y, m, 1), start = addDays(first, -((first.getDay() + 6) % 7)), last = new Date(y, m + 1, 0);
  const weeks = []; for (let d = start; d <= last; d = addDays(d, 7)) weeks.push(d);
  const weekOf = mon => isoWeekOf(addDays(mon, 3));
  const weekGoals = wk => goals.filter(g => area(g) && g.L === 'W' && g.y === wk.year && g.p === wk.week);
  const dayTasks = d => goals.filter(g => area(g) && g.L === 'D' && g.date === ymd(d));
  const key = wk => `${wk.year}-W${wk.week}`;
  const setRev = (wk, on) => { const n = {...reviewed}; if (on) n[key(wk)] = 1; else delete n[key(wk)]; setReviewed(n); try { globalThis.localStorage?.setItem(REVIEW_KEY, JSON.stringify(n)); } catch { /* storage unavailable */ } };
  const tone = g => ctx.pillarOf(g.pillar).tone;
  const selMon = addDays(sel, -((sel.getDay() + 6) % 7)), selWk = weekOf(selMon), selWeek = weekGoals(selWk), selTasks = dayTasks(sel);
  const doneTasks = selTasks.filter(g => pct(g) >= 100).length;
  const isSun = sel.getDay() === 0 || sel.getDay() === 6, selToday = ymd(sel) === ymd(now);
  const linkedOf = g => { const a = ctx.autoOf(g); return a?.amount ? a : null; };
  const profit = selWeek.map(linkedOf).filter(Boolean);
  const cardOf = g => { const p = pct(g), a = linkedOf(g); return <div key={g.id} className="tj-gc-g" style={{'--c': tone(g)}}>
    <div className="tj-gc-gr"><span className="tj-gc-tag">{chipOf(g)} · {g.accs?.length ? (ctx.accounts.find(x => g.accs.includes(x.id))?.name || ctx.pillarOf(g.pillar).name) : ctx.pillarOf(g.pillar).name}</span><small>{a ? 'Auto' : `Due ${shortDate(dueOf(g))}`}</small></div>
    <b>{g.title}</b><span className="tj-gc-bar"><i style={{width: `${Math.max(0, Math.min(100, p))}%`}}/></span>
    <div className="tj-gc-gf"><span>{a ? <><b>{money0(a.actual, a.currency)}</b> of {money0(a.target, a.currency)}</> : <><b>{p}%</b> done</>}</span><button type="button" onClick={() => ctx.ui.openInList(g)}>Open ›</button></div></div>; };
  const money0 = (v, c) => money(Math.round((Number(v) || 0) * 100) / 100, currencySymbol(c || 'USD'));
  const toMonth = () => ctx.ui.stepCal((now.getFullYear() - y) * 12 + now.getMonth() - m);
  return <div className="tj-gc">
    <div className="tj-gc-main">
      <div className="tj-gc-hd"><button type="button" aria-label="Previous month" onClick={() => ctx.ui.stepCal(-1)}>‹</button><b>{MONTHS_LONG[m]} {y}</b><button type="button" aria-label="Next month" onClick={() => ctx.ui.stepCal(1)}>›</button>{!inMonth && <button type="button" className="tj-gc-now" onClick={toMonth}>This month</button>}</div>
      {monthGoals.length > 0 && <div className="tj-gc-mg"><small>{MONTHS_LONG[m]} goals</small>{monthGoals.map((g, i) => { const a = linkedOf(g), p = a ? a.pct : pct(g), who = g.accs?.length ? ctx.accounts.filter(x => g.accs.includes(x.id) || g.accs.includes(x.workspaceId)).map(x => x.name).join(' + ') : ctx.pillarOf(g.pillar).name;
        return <button type="button" key={g.id} className="tj-gc-mr" style={{'--c': tone(g), '--i': i}} onClick={() => ctx.ui.openInList(g)}><i/><span><b>{g.title}</b><small>{who}</small></span><em>{p}%{a && <small>{money0(a.actual, a.currency)} / {money0(a.target, a.currency)}</small>}</em><span className="tj-gc-mbar"><i style={{transform: `scaleX(${Math.max(0, Math.min(100, p)) / 100})`}}/></span></button>; })}</div>}
      <div className="tj-gc-dow">{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => <span key={d}>{d}</span>)}</div>
      <div className="tj-gc-weeks">{weeks.map(mon => { const wk = weekOf(mon), wg = weekGoals(wk); return <div key={ymd(mon)} className="tj-gc-wk">
        <div className="tj-gc-days">{Array.from({length: 7}, (_, i) => { const d = addDays(mon, i), out = d.getMonth() !== m, tasks = dayTasks(d), sun = i === 6, on = ymd(d) === ymd(sel), today = ymd(d) === ymd(now);
          return <button type="button" key={i} className={cx('tj-gc-d', out && 'is-out', on && 'is-sel', today && 'is-today', sun && 'is-sun')} onClick={() => setPick(d)}>
            <b>{d.getDate()}</b>{tasks.slice(0, 2).map(t => <span key={t.id} className={cx('tj-gc-t', pct(t) >= 100 && 'is-done')} style={{'--c': tone(t)}}>{t.title}</span>)}{tasks.length > 2 && <small>+{tasks.length - 2} more</small>}
            {sun && wg.length > 0 && <span className={cx('tj-gc-rv', reviewed[key(wk)] && 'is-done')}>{reviewed[key(wk)] ? '✓ Reviewed' : 'Weekly review'}</span>}</button>; })}</div>
      </div>; })}</div>
    </div>
    <aside ref={panelRef} className="tj-gc-panel">
      <div className="tj-gc-ph"><small>{selToday ? 'Today' : 'Selected day'}</small><h3>{sel.toLocaleDateString(undefined, {weekday: 'long', month: 'long', day: 'numeric'})}</h3>
        <div className="tj-gc-stat"><div><b>{selTasks.length}</b><span>Tasks this day</span></div><div><b>{selTasks.length ? Math.round(doneTasks / selTasks.length * 100) : 0}%</b><span>Done</span></div><div><b>{selWeek.length}</b><span>This week</span></div></div></div>
      <div className="tj-gc-pb">
        {isSun && selWeek.length > 0 && <div className="tj-gc-review"><b>Weekly review · W{selWk.week}</b>
          <div><span>Goals this week</span><b>{selWeek.length}</b></div><div><span>Finished</span><b>{selWeek.filter(g => pct(g) >= 100).length} of {selWeek.length}</b></div>
          {profit.length > 0 && <div><span>Profit this week</span><b>{profit.map(a => money0(a.actual, a.currency)).join(' / ')}</b></div>}
          {reviewed[key(selWk)] ? <button type="button" className="is-done" onClick={() => setRev(selWk, false)}>✓ Week reviewed</button> : <button type="button" onClick={() => setRev(selWk, true)}>Review this week</button>}
          <small>Tick off the week’s goals, move anything unfinished to next week, then plan the next one.</small>
          <div className="tj-gc-rlist">{selWeek.map(cardOf)}</div></div>}
        <div><div className="tj-gc-sec">{selToday ? 'Today’s tasks' : 'Tasks this day'}</div>
          {selTasks.length ? selTasks.map(t => <button type="button" key={t.id} className={cx('tj-gc-ck', pct(t) >= 100 && 'is-done')} style={{'--c': tone(t)}} disabled={ctx.readOnly} onClick={() => ctx.actions.tick(t)}><i>✓</i><span>{t.title}</span></button>) : <div className="tj-gc-empty">No tasks on this day.</div>}</div>
        {!(isSun && selWeek.length > 0) && <div><div className="tj-gc-sec">This week · W{selWk.week} · {shortDate(selMon)}–{shortDate(addDays(selMon, 6))}</div>
          {selWeek.length ? selWeek.map(cardOf) : <div className="tj-gc-empty">No weekly goals this week.</div>}</div>}
      </div>
    </aside>
  </div>;
}

const MAP_SIZE = {Y: [270, 92], Q: [262, 76], M: [240, 66], W: [232, 54], D: [250, 46]};
const MAP_COL = 330, MAP_ROW = 80, MAP_TOP = 34, MAP_HEAD = {Y: 'Year', Q: 'Quarter', M: 'Month', W: 'Week', D: 'Day'};
const MW = 220, MH = 100, MGX = 34, MGY = 78;
const mapKey = year => `tj:goals-map:${year}`;
const readMap = year => { try { return JSON.parse(globalThis.localStorage?.getItem(mapKey(year)) || '{}'); } catch { return {}; } };
const saveMap = (year, data) => { try { globalThis.localStorage?.setItem(mapKey(year), JSON.stringify(data)); } catch { /* storage unavailable */ } };
const mapLink = (a, b) => {
  const x1 = a.x + MW / 2, y1 = a.y + MH, x2 = b.x + MW / 2, y2 = b.y;
  if (y2 > y1 + 20 && Math.abs(x2 - x1) < 1) return `M${x1} ${y1}V${y2}`;
  if (y2 > y1 + 20) { const my = (y1 + y2) / 2, r = Math.min(14, Math.abs(x2 - x1) / 2, (y2 - y1) / 4), d = x2 > x1 ? 1 : -1; return `M${x1} ${y1}V${my - r}Q${x1} ${my} ${x1 + d * r} ${my}H${x2 - d * r}Q${x2} ${my} ${x2} ${my + r}V${y2}`; }
  const c = Math.max(60, Math.abs(y2 - y1) / 2 + 40); return `M${x1} ${y1}C${x1} ${y1 + c} ${x2} ${y2 - c} ${x2} ${y2}`;
};
const LVROW = {Y: 0, Q: 1, M: 2, W: 3, D: 4};
// rounded orthogonal path through the given points
const roundPath = pts => { const r = 12; let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length - 1; i++) { const [x0, y0] = pts[i - 1], [x, y] = pts[i], [x1, y1] = pts[i + 1];
    const a = Math.min(r, Math.hypot(x - x0, y - y0) / 2, Math.hypot(x1 - x, y1 - y) / 2); if (a < 1) { d += `L${x} ${y}`; continue; }
    const ux = Math.sign(x - x0), uy = Math.sign(y - y0), vx = Math.sign(x1 - x), vy = Math.sign(y1 - y);
    d += `L${x - ux * a} ${y - uy * a}Q${x} ${y} ${x + vx * a} ${y + vy * a}`; }
  const e = pts[pts.length - 1]; return `${d}L${e[0]} ${e[1]}`; };
const routeLink = (a, b, rt) => { const x1 = a.x + MW / 2, y1 = a.y + MH, x2 = b.x + MW / 2, y2 = b.y;
  if (rt.trunk == null) return Math.abs(x2 - x1) < 1 ? `M${x1} ${y1}V${y2}` : roundPath([[x1, y1], [x1, rt.bus], [x2, rt.bus], [x2, y2]]);
  return roundPath([[x1, y1], [x1, rt.firstBus], [rt.trunk, rt.firstBus], [rt.trunk, rt.bus], [x2, rt.bus], [x2, y2]]); };

export function MapView({ctx}) {
  const {goals, year, pillar} = ctx;
  const all = goals.filter(g => g.y === year && (pillar === 'all' || g.pillar === pillar));
  const ids = new Set(all.map(g => g.id));
  const roots = all.filter(g => !(g.par && ids.has(g.par)));
  const kidsIn = g => kidsOf(ctx.index, g).filter(k => ids.has(k.id));
  const [saved, setSaved] = useState(() => readMap(year));
  const [open, setOpen] = useState(() => new Set(saved.open || roots.map(g => g.id)));
  const [sel, setSel] = useState(null);
  const view = useRef({z: 1, tx: 0, ty: 0}), [, tick] = useState(0);
  const vpRef = useRef(null), raf = useRef(0), drag = useRef(null), fitted = useRef(false);
  const planeRef = useRef(null), zoomRef = useRef(null), touches = useRef(new Map()), pinch = useRef(null);
  const paint = o => { const pl = planeRef.current; if (!pl) return;
    pl.querySelectorAll('[data-mid]').forEach(el => { const q = o[el.dataset.mid]; if (q) el.style.transform = `translate3d(${q.x}px,${q.y}px,0)`; });
    pl.querySelectorAll('g[data-lid]').forEach(gl => { const a = o[gl.dataset.pid], b = o[gl.dataset.lid]; if (!a || !b) return; gl.firstChild.setAttribute('d', mapLink(a, b));
      const c = gl.querySelectorAll('circle'); c[0]?.setAttribute('cx', a.x + MW / 2); c[0]?.setAttribute('cy', a.y + MH); c[1]?.setAttribute('cx', b.x + MW / 2); c[1]?.setAttribute('cy', b.y); }); };
  const applyView = () => { const v = view.current; if (planeRef.current) planeRef.current.style.transform = `translate(${v.tx}px,${v.ty}px) scale(${v.z})`; if (zoomRef.current) zoomRef.current.textContent = `${Math.round(v.z * 100)}%`; };
  useEffect(() => { const d = readMap(year); setSaved(d); setOpen(new Set(d.open || roots.map(g => g.id))); fitted.current = false; }, [year, pillar]); // eslint-disable-line react-hooks/exhaustive-deps
  // visible tree and its tidy layout
  const visible = []; const walk = g => { visible.push(g); if (open.has(g.id)) kidsIn(g).forEach(walk); }; roots.forEach(walk);
  // Tidy layout: a parent sits centred over its children; a big family wraps into rows of four,
  // fed by a trunk down its left side, so the map stays compact and readable.
  const {autoPos, routes} = useMemo(() => {
    const ROW = 4;
    const lay = g => {
      const k = open.has(g.id) ? kidsIn(g) : [];
      if (!k.length) return {w: MW, h: MH, nodes: {[g.id]: {x: 0, y: 0}}, routes: {}};
      const subs = k.map(lay), rows = [];
      const per = k.length > 5 ? ROW : k.length;
      for (let i = 0; i < subs.length; i += per) rows.push(subs.slice(i, i + per).map((sub, j) => ({sub, id: k[i + j].id})));
      const multi = rows.length > 1, inset = multi ? 26 : 0;
      const rowW = rows.map(r => r.reduce((t, c) => t + c.sub.w, 0) + MGX * (r.length - 1));
      const groupW = Math.max(...rowW) + inset, w = Math.max(MW, groupW);
      const nodes = {}, rts = {}; let y = MH + MGY;
      const gx = (w - groupW) / 2 + inset, trunk = gx - 16;
      const firstBus = MH + MGY / 2;
      rows.forEach((r, ri) => {
        let x = gx + (Math.max(...rowW) - rowW[ri]) / 2, rh = 0;
        r.forEach(c => {
          Object.entries(c.sub.nodes).forEach(([id, p]) => { nodes[id] = {x: x + p.x, y: y + p.y}; });
          Object.entries(c.sub.routes).forEach(([id, rt]) => { rts[id] = {...rt, dx: (rt.dx || 0) + x, dy: (rt.dy || 0) + y}; });
          rts[c.id] = {bus: y - MGY / 2, firstBus, trunk: multi && ri > 0 ? trunk : null};
          x += c.sub.w + MGX; rh = Math.max(rh, c.sub.h);
        });
        y += rh + MGY;
      });
      const px = (w - MW) / 2; nodes[g.id] = {x: px, y: 0};
      return {w, h: y - MGY, nodes, routes: rts};
    };
    const pos = {}, rts = {}; let x = 0;
    roots.forEach(r => { const t = lay(r);
      Object.entries(t.nodes).forEach(([id, p]) => { pos[id] = {x: x + p.x, y: p.y}; });
      Object.entries(t.routes).forEach(([id, rt]) => { rts[id] = {bus: rt.bus + (rt.dy || 0), firstBus: rt.firstBus + (rt.dy || 0), trunk: rt.trunk == null ? null : rt.trunk + (rt.dx || 0) + x}; });
      x += t.w + MGX * 2.5; });
    return {autoPos: pos, routes: rts};
  }, [goals, year, pillar, open]); // eslint-disable-line react-hooks/exhaustive-deps
  const [live, setLive] = useState(null); // positions while animating or dragging
  const custom = saved.pos || {};
  const posOf = id => live?.[id] || custom[id] || autoPos[id];
  const store = next => { setSaved(next); saveMap(year, next); };
  const draw = () => tick(t => t + 1);
  const tween = (to, ms = 420, fromPos, toPos) => {
    cancelAnimationFrame(raf.current);
    if (globalThis.document?.hidden) { ['z', 'tx', 'ty'].forEach(p => { if (to[p] != null) view.current[p] = to[p]; }); setLive(null); draw(); return; }
    const f = {...view.current}, t0 = performance.now(), ease = t => 1 - Math.pow(1 - t, 3);
    const step = now => { const k = ease(Math.min(1, (now - t0) / ms));
      ['z', 'tx', 'ty'].forEach(p => { if (to[p] != null) view.current[p] = f[p] + (to[p] - f[p]) * k; });
      if (toPos) { const o = {}; Object.keys(toPos).forEach(id => { const a = fromPos[id] || toPos[id], b = toPos[id]; o[id] = {x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k}; }); if (k < 1) paint(o); else setLive(null); }
      applyView(); if (k >= 1) draw(); if (k < 1) raf.current = requestAnimationFrame(step); };
    raf.current = requestAnimationFrame(step);
  };
  const fitFor = pos => {
    const el = vpRef.current, list = visible.map(g => pos[g.id]).filter(Boolean); if (!el || !list.length) return null;
    const minX = Math.min(...list.map(p => p.x)), minY = Math.min(...list.map(p => p.y)), maxX = Math.max(...list.map(p => p.x + MW)), maxY = Math.max(...list.map(p => p.y + MH));
    const r = el.getBoundingClientRect(), pad = 28, z = Math.min(1, (r.width - pad * 2) / (maxX - minX), (r.height - pad * 2) / (maxY - minY));
    return {z, tx: (r.width - (maxX - minX) * z) / 2 - minX * z, ty: pad - minY * z};
  };
  const current = () => { const o = {}; visible.forEach(g => { o[g.id] = posOf(g.id); }); return o; };
  const fit = (anim = true) => { const t = fitFor(current()); if (!t) return; if (anim) tween(t); else { Object.assign(view.current, t); draw(); } };
  const zoomAt = (k, cx, cy, ms = 300) => { const el = vpRef.current; if (!el) return; const r = el.getBoundingClientRect(); if (cx == null) { cx = r.width / 2; cy = r.height / 2; } const v = view.current, nz = Math.max(.15, Math.min(2.2, v.z * k)); tween({z: nz, tx: cx - (cx - v.tx) * nz / v.z, ty: cy - (cy - v.ty) * nz / v.z}, ms); };
  const autoLayout = () => { const from = current(); store({...saved, pos: {}}); const t = fitFor(autoPos); tween(t || {}, 600, from, Object.fromEntries(visible.map(g => [g.id, autoPos[g.id]]))); };
  useEffect(() => {
    const el = vpRef.current; if (!el) return undefined;
    const wheel = e => { e.preventDefault(); const r = el.getBoundingClientRect(); zoomAt(Math.exp(-e.deltaY * .0015), e.clientX - r.left, e.clientY - r.top, 160); };
    el.addEventListener('wheel', wheel, {passive: false});
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => { if (!fitted.current) { fitted.current = true; const t = fitFor(current()); if (!t) return;
      // a phone opens at a readable size on the first goal, the whole map is one tap away
      if (ctx.phone && t.z < .62) { const first = posOf(roots[0]?.id) || {x: 0, y: 0}, r = el.getBoundingClientRect(), z = .62; Object.assign(view.current, {z: z * .85, tx: r.width / 2 - (first.x + MW / 2) * z, ty: 24}); draw(); tween({z, tx: r.width / 2 - (first.x + MW / 2) * z, ty: 24}, 600); }
      else { Object.assign(view.current, {...t, z: t.z * .88}); draw(); tween(t, 650); } } }) : null;
    ro?.observe(el);
    return () => { el.removeEventListener('wheel', wheel); ro?.disconnect(); };
  }); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  useEffect(() => {
    const gr = grow.current; if (!gr) return; grow.current = null;
    const to = {}, from = {}; const pp = gr.from[gr.parent] || autoPos[gr.parent];
    visible.forEach(g => { to[g.id] = custom[g.id] || autoPos[g.id]; from[g.id] = gr.from[g.id] || pp; });
    const fam = visible.map(g => g.id);
    let t = fitFor(Object.fromEntries((ctx.phone && gr.opened ? [gr.parent, ...kidsIn(ctx.index.byId.get(gr.parent)).map(k => k.id)] : fam).map(id => [id, to[id]]).filter(([, q]) => q)));
    if (t && gr.opened) t.z = Math.min(t.z, 1);
    if (t && ctx.phone && t.z < .5) { const ids = gr.opened ? [gr.parent, ...kidsIn(ctx.index.byId.get(gr.parent)).map(k => k.id)] : fam, ps = ids.map(id => to[id]).filter(Boolean), w = vpRef.current?.clientWidth || 360;
      const cx = (Math.min(...ps.map(q => q.x)) + Math.max(...ps.map(q => q.x + MW))) / 2; t = {z: .5, tx: w / 2 - cx * .5, ty: 28 - Math.min(...ps.map(q => q.y)) * .5}; }
    tween(t || {}, 650, from, to);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!goals.some(g => g.y === year)) return <EmptyPlan ctx={ctx}/>;
  if (!roots.length) return <div className="tj-goals-card tj-goals-empty"><b>No goals to map yet</b><p>Add a goal and the map will draw its whole tree.</p></div>;
  const fam = new Set(); if (sel && ids.has(sel)) { fam.add(sel); let g = ctx.index.byId.get(sel); while (g?.par && ids.has(g.par)) { fam.add(g.par); g = ctx.index.byId.get(g.par); } descendants(ctx.index, ctx.index.byId.get(sel)).forEach(d => fam.add(d.id)); }
  const grow = useRef(null), clickT = useRef(0), lastTap = useRef(null);
  const setFamily = (g, on) => { if (on === open.has(g.id)) return; const n = new Set(open); if (on) n.add(g.id); else { n.delete(g.id); descendants(ctx.index, g).forEach(d => n.delete(d.id)); }
    grow.current = {from: current(), parent: g.id, opened: on}; setOpen(n); store({...saved, open: [...n]}); };
  const tap = g => { clearTimeout(clickT.current); clickT.current = setTimeout(() => { setSel(g.id); if (kidsIn(g).length && !open.has(g.id)) setFamily(g, true); }, 220); };
  const dbl = g => { clearTimeout(clickT.current); if (open.has(g.id)) setFamily(g, false); };
  const down = e => { const n = e.target.closest('[data-mid]'), btn = e.target.closest('button'); if (btn && !n?.isSameNode(btn)) return; cancelAnimationFrame(raf.current); setLive(null);
    try { vpRef.current.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    touches.current.set(e.pointerId, {x: e.clientX, y: e.clientY});
    if (touches.current.size === 2) { const [a, b] = [...touches.current.values()], r = vpRef.current.getBoundingClientRect();
      pinch.current = {dist: Math.hypot(a.x - b.x, a.y - b.y), z: view.current.z, tx: view.current.tx, ty: view.current.ty, mx: (a.x + b.x) / 2 - r.left, my: (a.y + b.y) / 2 - r.top}; drag.current = null; return; }
    const id = n?.dataset.mid, p = id && !ctx.phone ? posOf(id) : null;
    drag.current = {id, pan: ctx.phone || !id, sx: e.clientX, sy: e.clientY, ox: p ? p.x : view.current.tx, oy: p ? p.y : view.current.ty, moved: false, vx: 0, vy: 0, lx: e.clientX, ly: e.clientY, lt: performance.now(), pos: null}; };
  const move = e => {
    if (touches.current.has(e.pointerId)) touches.current.set(e.pointerId, {x: e.clientX, y: e.clientY});
    const pz = pinch.current; if (pz && touches.current.size >= 2) { const [a, b] = [...touches.current.values()], r = vpRef.current.getBoundingClientRect();
      const nz = Math.max(.15, Math.min(2.2, pz.z * Math.hypot(a.x - b.x, a.y - b.y) / pz.dist)), mx = (a.x + b.x) / 2 - r.left, my = (a.y + b.y) / 2 - r.top;
      view.current.z = nz; view.current.tx = mx - (pz.mx - pz.tx) * nz / pz.z; view.current.ty = my - (pz.my - pz.ty) * nz / pz.z; applyView(); return; }
    const d = drag.current; if (!d) return; const dx = e.clientX - d.sx, dy = e.clientY - d.sy; if (Math.abs(dx) + Math.abs(dy) > (ctx.phone ? 8 : 4)) d.moved = true; if (!d.moved) return;
    const now = performance.now(), dt = Math.max(1, now - d.lt); d.vx = (e.clientX - d.lx) / dt; d.vy = (e.clientY - d.ly) / dt; d.lx = e.clientX; d.ly = e.clientY; d.lt = now;
    if (!d.pan) { d.pos = {x: d.ox + dx / view.current.z, y: d.oy + dy / view.current.z}; const o = current(); o[d.id] = d.pos; paint(o); if (!d.lift) { d.lift = true; planeRef.current?.querySelector(`[data-mid="${d.id}"]`)?.classList.add('is-lift'); } } else { view.current.tx = d.ox + dx; view.current.ty = d.oy + dy; applyView(); } };
  const up = e => { touches.current.delete(e?.pointerId);
    if (pinch.current) { if (touches.current.size < 2) { pinch.current = null; drag.current = null; draw(); } return; }
    const d = drag.current; drag.current = null; if (!d) return;
    if (!d.moved) { const g = d.id && ctx.index.byId.get(d.id); if (!g) { setSel(null); return; }
      const t = performance.now(), last = lastTap.current; if (last && last.id === g.id && t - last.t < 350) { lastTap.current = null; dbl(g); return; }
      lastTap.current = {id: g.id, t}; tap(g); return; }
    if (!d.pan && d.pos) { planeRef.current?.querySelector(`[data-mid="${d.id}"]`)?.classList.remove('is-lift'); store({...saved, pos: {...custom, [d.id]: d.pos}}); setLive(null); }
    else if (d.pan && Math.abs(d.vx) + Math.abs(d.vy) > .15) tween({tx: view.current.tx + d.vx * 240, ty: view.current.ty + d.vy * 240}, 560); else draw(); };
  const vpH = (() => { const list = visible.map(g => posOf(g.id)).filter(Boolean); if (!list.length) return 360; const minX = Math.min(...list.map(p => p.x)), maxX = Math.max(...list.map(p => p.x + MW)), minY = Math.min(...list.map(p => p.y)), maxY = Math.max(...list.map(p => p.y + MH));
    const w = vpRef.current?.clientWidth || 1000, z = Math.min(1, (w - 56) / (maxX - minX)); return `clamp(320px, ${Math.round((maxY - minY) * Math.max(z, .55) + 80)}px, 80vh)`; })();
  const v = view.current, moved = Object.keys(custom).length > 0, cur = sel ? ctx.index.byId.get(sel) : null;
  const tagOf = g => g.L === 'Y' ? String(g.y) : g.L === 'D' ? shortDate(parseYmd(g.date) || dueOf(g)) : chipOf(g);
  const linkCount = visible.filter(g => g.par && ids.has(g.par) && visible.includes(ctx.index.byId.get(g.par))).length;
  const mapBox = <div className={cx('tj-gm', sel && 'is-sel')}>
    <div className="tj-gm-bar"><small><b>{visible.length} goals</b> · {linkCount} links</small>
      <div className="tj-gm-tools"><button type="button" aria-label="Zoom out" onClick={() => zoomAt(1 / 1.2)}>−</button><span ref={zoomRef}>{Math.round(v.z * 100)}%</span><button type="button" aria-label="Zoom in" onClick={() => zoomAt(1.2)}>+</button><button type="button" onClick={() => fit(true)}>Fit all</button><button type="button" className="is-auto" onClick={autoLayout}>Auto layout</button></div></div>
    <div ref={vpRef} className="tj-gm-vp" style={{height: vpH}} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <div ref={planeRef} className="tj-gm-plane" style={{transform: `translate(${v.tx}px,${v.ty}px) scale(${v.z})`}}>
        <svg className="tj-gm-links" aria-hidden="true">{visible.filter(g => g.par && visible.some(x => x.id === g.par)).map(g => { const a = posOf(g.par), b = posOf(g.id), tidy = !live && !custom[g.id] && !custom[g.par] && routes[g.id], c = ctx.pillarOf(g.pillar).tone, on = !sel || (fam.has(g.id) && fam.has(g.par)); return <g key={g.id} data-lid={g.id} data-pid={g.par} className={on ? '' : 'is-mute'} style={{'--c': c}}><path d={tidy ? routeLink(a, b, routes[g.id]) : mapLink(a, b)}/><circle cx={a.x + MW / 2} cy={a.y + MH} r="4"/><circle cx={b.x + MW / 2} cy={b.y} r="4"/></g>; })}</svg>
        {visible.map(g => { const p = posOf(g.id), pc = ctx.pct(g), n = kidsIn(g).length, isOpen = open.has(g.id);
          return <div key={g.id} data-mid={g.id} title={n ? (isOpen ? 'Double-click to fold away' : 'Click to open') : undefined} className={cx('tj-gm-n', !g.par && 'is-root', n > 0 && 'has-kids', n > 0 && isOpen && 'is-open', sel && (sel === g.id ? 'is-me' : fam.has(g.id) ? 'is-fam' : 'is-dim'))} style={{transform: `translate3d(${p.x}px,${p.y}px,0)`, '--c': ctx.pillarOf(g.pillar).tone}}>
            <span className="tj-gm-tg"><span>{tagOf(g)}</span><em>{LEVEL_NAMES[g.L]}</em></span>
            <b>{g.title}</b>
            <span className="tj-gm-ft"><i style={{'--p': `${Math.max(0, Math.min(100, pc))}%`}}/><strong>{pc}%</strong><span>{shortDate(dueOf(g))}</span></span>
            
          </div>; })}
      </div>
    </div>
    <div className="tj-gm-foot">{cur ? <><span><b>{cur.title}</b> · {fam.size - 1} linked</span><button type="button" className="tj-gm-open" onClick={() => ctx.ui.openInList(cur)}>Open goal details</button></> : moved ? <span><b className="is-kept">Your layout is kept.</b> Press Auto layout to tidy it.</span> : <span>Click a goal to open its family. Double-click to fold it away. Scroll to zoom, drag to move.</span>}</div>
  </div>;
  return mapBox;
}
