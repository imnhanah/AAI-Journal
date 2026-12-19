// Desktop Goals: the plan-year bar, the full-width period tiles and the organised list
// (Split: account targets as cards above plan goals, or One list: every goal as the same row).
import React, {useEffect, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {MONTHS, MONTHS_LONG, kidsOf, dueOf, shortDate, isoWeekOf, isoWeekStart, monthWeeks, addDays, avg, ymd, parseYmd, currencySymbol} from './goalsModel.js';
import {Eye, SlidersHorizontal} from 'lucide-react';
import {Icon, Ring, cx, money} from './goalsUi.jsx';
import {accountLabel} from './goalsAccounts.js';
import GoalAccountProgress from './GoalAccountProgress.jsx';
import {goalDisplayPercent} from './goalAccountProgress.js';
import {DeleteBar, crumbOf, rangeText} from './GoalsViews.jsx';
import './goalsDesk.css';

// Opens and closes a row's insides smoothly: the content stays mounted until the closing slide finishes.
function Fold({open, children}) {
  const [mounted, setMounted] = useState(open);
  useEffect(() => { if (open) setMounted(true); }, [open]);
  return <div className={cx('tj-gx-fold', open && 'is-open')} aria-hidden={!open} inert={open ? undefined : ''} onTransitionEnd={event => { if (event.target === event.currentTarget && !open) setMounted(false); }}>
    <div className="tj-gx-foldi">{(open || mounted) && children}</div>
  </div>;
}

// Closing a row near the bottom of the page would make the page shorter than where she has scrolled to, and the
// browser would snap everything down. Hold the panel's height while it closes, then let it go as she scrolls back up.
const scrollerOf = node => { for (let el = node?.parentElement; el; el = el.parentElement) { const oy = getComputedStyle(el).overflowY; if ((oy === 'auto' || oy === 'scroll') && el.scrollHeight > el.clientHeight) return el; } return null; };
function useHeightHold(ref) {
  const stop = useRef(null);
  useEffect(() => () => stop.current?.(), []);
  return () => {
    const panel = ref.current; if (!panel || typeof window === 'undefined') return;
    stop.current?.();
    const box = scrollerOf(panel), target = box || window;
    const viewBottom = () => box ? box.getBoundingClientRect().bottom : window.innerHeight;
    const total = box ? box.scrollHeight : document.documentElement.scrollHeight;
    const scrolled = box ? box.scrollTop : window.scrollY, top0 = box ? box.getBoundingClientRect().top : 0;
    const below = total - (panel.getBoundingClientRect().bottom - top0 + scrolled);
    const start = panel.offsetHeight;
    panel.style.minHeight = `${start}px`;
    const fit = () => { const need = Math.min(start, viewBottom() - panel.getBoundingClientRect().top - below); if (need <= 0) { done(); return; } panel.style.minHeight = `${need}px`; };
    const done = () => { panel.style.minHeight = ''; target.removeEventListener('scroll', fit); stop.current = null; };
    target.addEventListener('scroll', fit, {passive: true});
    stop.current = done;
  };
}

const LAYOUT_KEY = 'aai-goals-list-layout';
const readLayout = () => { try { return globalThis.localStorage?.getItem(LAYOUT_KEY) === 'one' ? 'one' : 'split'; } catch { return 'split'; } };
const writeLayout = value => { try { globalThis.localStorage?.setItem(LAYOUT_KEY, value); } catch { /* per-device convenience only */ } };
const nextLevel = {Y: 'Q', Q: 'M', M: 'W', W: 'D'};
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const portal = node => typeof document === 'undefined' ? node : createPortal(node, document.querySelector('.tj-root') || document.body);

// "Week 9", "January", "Q1", "2027": a period's full name, never the three-letter or W1 short form.
export const periodName = goal => goal.L === 'W' ? `Week ${goal.p}` : goal.L === 'M' ? MONTHS_LONG[goal.p] : goal.L === 'Q' ? `Q${goal.p + 1}` : goal.L === 'Y' ? String(goal.y) : '';
const dueText = goal => goal.L === 'M' ? `due ${dueOf(goal).getDate()}` : `due ${shortDate(dueOf(goal))}`;
const accountOf = (goal, ctx) => { const a = ctx.autoOf(goal); return a?.amount ? a : null; };
const cash = (v, c) => money(Math.round((Number(v) || 0) * 100) / 100, currencySymbol(c || 'USD'));
const inArea = (ctx, g) => ctx.pillar === 'all' || g.pillar === ctx.pillar;
const goalsAt = (ctx, L, p) => ctx.goals.filter(g => g.y === ctx.year && g.L === L && inArea(ctx, g) && (L === 'Y' || g.p === p));
// Tiles, bars and summaries show 0–100: a losing account target counts as 0%, an overshoot as 100%.
const shown = (g, ctx) => Math.max(0, Math.min(100, Math.round(goalDisplayPercent(g, ctx) || 0)));
const periodPct = (ctx, L, p) => { const list = goalsAt(ctx, L, p); return list.length ? avg(list.map(g => shown(g, ctx))) : 0; };

function Badge({goal}) {
  return <span className={cx('tj-gx-badge', `is-${goal.L}`)}><b>{periodName(goal)}</b><small>{dueText(goal)}</small></span>;
}

function Menu({goal, ctx, kids}) {
  const open = ctx.ui.menu === goal.id, asking = ctx.ui.delAsk === goal.id, p = goalDisplayPercent(goal, ctx);
  if (!open) return null;
  if (asking) return <div className="tj-gx-acts" onClick={event => event.stopPropagation()}><DeleteBar goal={goal} ctx={ctx}/></div>;
  return <div className="tj-gx-acts" onClick={event => event.stopPropagation()}>
    {nextLevel[goal.L] && <button type="button" disabled={ctx.readOnly} onClick={() => ctx.actions.addUnder(goal)}><Icon.Plus size={15}/>Add under</button>}
    {goal.type !== 'Number' && !kids.length && p < 100 && goal.L !== 'Y' && <button type="button" disabled={ctx.readOnly} onClick={() => ctx.actions.next(goal)}><Icon.ChevronRight size={15}/>Next period</button>}
    <button type="button" disabled={ctx.readOnly} onClick={() => ctx.actions.edit(goal)}><Icon.Pencil size={15}/>Edit</button>
    <button type="button" className="is-danger" disabled={ctx.readOnly} onClick={() => ctx.ui.setDelAsk(goal.id)}><Icon.Trash2 size={15}/>Delete</button>
  </div>;
}

// The parts a plan goal is made of, as progress bars in its row: weeks of a month, months of a quarter, quarters of a year.
function Parts({goal, kids, ctx}) {
  if (goal.L === 'W') {
    const start = isoWeekStart(goal.y, goal.p);
    return <div className="tj-gx-days">{Array.from({length: 7}, (_, i) => { const day = ymd(addDays(start, i)), list = kids.filter(k => k.date === day); const st = !list.length ? 'none' : list.every(k => ctx.pct(k) >= 100) ? 'done' : 'open'; return <span key={i} className={`is-${st}`} title={DOW[addDays(start, i).getDay()]}>{DOW[addDays(start, i).getDay()].slice(0, 2)}</span>; })}</div>;
  }
  const groups = [];
  kids.forEach(k => { const key = `${k.L}${k.p}`; let g = groups.find(x => x.key === key); if (!g) { g = {key, goal: k, items: []}; groups.push(g); } g.items.push(k); });
  if (!groups.length) return <div className="tj-gx-parts is-empty"><span>Nothing inside yet</span></div>;
  return <div className="tj-gx-parts" style={{'--n': groups.length}}>{groups.map(g => { const v = avg(g.items.map(item => shown(item, ctx))); return <div key={g.key}><span><em>{periodName(g.goal)}</em><b>{v}%</b></span><i><u style={{width: `${v}%`}}/></i></div>; })}</div>;
}

function KidTiles({kids, ctx}) {
  if (!kids.length) return null;
  return <div className="tj-gx-kids" style={{'--n': Math.min(kids.length, 5)}}>{kids.map(k => {
    const v = shown(k, ctx), leaf = k.L === 'D', day = leaf ? parseYmd(k.date) : null;
    const label = leaf ? (day ? `${DOW[day.getDay()]} ${day.getDate()}` : 'Task') : periodName(k);
    return <div key={k.id} className={cx('tj-gx-kid', leaf && v >= 100 && 'is-done')} style={{'--c': ctx.pillarOf(k.pillar).tone}}>
      <div className="tj-gx-kidt"><span className="tj-gx-chip">{label}</span>{leaf ? <button type="button" className="tj-gx-ck" disabled={ctx.readOnly} aria-label={v >= 100 ? 'Mark not done' : 'Mark done'} onClick={() => ctx.actions.tick(k)}><Icon.Check size={14}/></button> : <Ring value={v} size={50} stroke={4} small/>}</div>
      <button type="button" className="tj-gx-kidb" onClick={() => (leaf ? ctx.actions.edit(k) : ctx.ui.openInList(k))}><b>{k.title}</b>{(k.note || kidsOf(ctx.index, k).length > 0) && <small>{k.note || `${kidsOf(ctx.index, k).length} inside`}</small>}</button>
      <i className="tj-gx-bar"><u style={{width: `${v}%`}}/></i>
    </div>; })}</div>;
}

function GoalHead({goal, ctx, kids, eyebrow, right, onToggle, open}) {
  const pillar = ctx.pillarOf(goal.pillar), auto = accountOf(goal, ctx), p = goalDisplayPercent(goal, ctx);
  const linked = (goal.accs || []).map(id => { const a = ctx.accounts.find(x => x.id === id); return a ? accountLabel(a) : ctx.accounts.find(x => x.workspaceId === id)?.workspaceName; }).filter(Boolean);
  const menuOpen = ctx.ui.menu === goal.id;
  return <div className="tj-gx-head" role="button" tabIndex={0} aria-expanded={open} onClick={onToggle} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onToggle(); } }}>
    <Badge goal={goal}/>
    <div className="tj-gx-main">
      <span className="tj-gx-eb">{eyebrow}</span>
      <b className="tj-gx-title">{goal.title}</b>
      <div className="tj-gx-meta">{auto && <span className="tj-gx-pill is-auto">Auto</span>}<span className="tj-gx-area"><i/>{pillar.name}</span>{linked.length > 0 && <span>{linked.join(' + ')}</span>}{!auto && goal.note && <span className="tj-gx-note">{goal.note}</span>}{auto?.carried > 0 && <span className="tj-gx-pill is-carry">+{cash(auto.carried, auto.currency)} carried</span>}</div>
    </div>
    {right}
    <Ring value={p} size={54} stroke={5} small/>
    <span className={cx('tj-gx-chev', open && 'is-open')} aria-hidden="true"><Icon.ChevronRight size={15}/></span>
    <button type="button" className="tj-gx-more" aria-label="Goal actions" aria-expanded={menuOpen} onClick={event => { event.stopPropagation(); ctx.ui.setMenu(menuOpen ? null : goal.id); ctx.ui.setDelAsk(null); }}>⋯</button>
  </div>;
}

function MoneyStrip({auto}) {
  const left = Math.max(0, (auto.target || 0) - (auto.actual || 0)), behind = (auto.pct || 0) < 100;
  return <div className="tj-gx-mini"><div><b>{cash(auto.actual, auto.currency)}</b><small>of {cash(auto.target, auto.currency)}</small>{behind ? <span className="tj-gx-pill is-behind">{cash(left, auto.currency)} to go</span> : <span className="tj-gx-pill is-auto">Reached</span>}</div><i className="tj-gx-bar"><u style={{width: `${Math.max(2, Math.min(100, auto.pct || 0))}%`}}/></i></div>;
}

function GoalRow({goal, ctx, compactAccount}) {
  const kids = kidsOf(ctx.index, goal), open = ctx.ui.exp.has(goal.id), auto = accountOf(goal, ctx), pillar = ctx.pillarOf(goal.pillar);
  const crumb = goal.L === 'Y' ? `${goal.y} · Annual` : goal.L === 'W' ? rangeText(goal) : crumbOf(goal, ctx.index.byId, ctx.now);
  const eyebrow = `${crumb}${auto ? ' · Account target' : kids.length ? ' · Parent' : ''}`;
  const toggle = () => ctx.ui.toggle(goal.id);
  const right = auto ? <MoneyStrip auto={auto}/> : <Parts goal={goal} kids={kids} ctx={ctx}/>;
  return <div data-gid={goal.id} className={cx('tj-gx-row', open && 'is-open', auto && 'is-account')} style={{'--c': pillar.tone}}>
    <GoalHead goal={goal} ctx={ctx} kids={kids} eyebrow={eyebrow} right={compactAccount || !auto ? right : null} onToggle={toggle} open={open}/>
    <Menu goal={goal} ctx={ctx} kids={kids}/>
    <Fold open={open}><div className="tj-gx-body">{auto && <GoalAccountProgress goal={goal} ctx={ctx}/>}<KidTiles kids={kids} ctx={ctx}/>{!auto && !kids.length && <p className="tj-gx-none">Nothing inside yet. Use ⋯ › Add under to break it down.</p>}</div></Fold>
  </div>;
}

function AccountCard({goal, ctx}) {
  const kids = kidsOf(ctx.index, goal), open = ctx.ui.exp.has(goal.id), pillar = ctx.pillarOf(goal.pillar);
  const crumb = goal.L === 'Y' ? `${goal.y} · Annual` : goal.L === 'W' ? rangeText(goal) : crumbOf(goal, ctx.index.byId, ctx.now);
  return <div data-gid={goal.id} className={cx('tj-gx-card', open && 'is-open')} style={{'--c': pillar.tone}}>
    <GoalHead goal={goal} ctx={ctx} kids={kids} eyebrow={crumb} onToggle={() => ctx.ui.toggle(goal.id)} open={open}/>
    <Menu goal={goal} ctx={ctx} kids={kids}/>
    <div className="tj-gx-money"><GoalAccountProgress goal={goal} ctx={ctx}/></div>
    {kids.length > 0 && <Fold open={open}><div className="tj-gx-body"><KidTiles kids={kids} ctx={ctx}/></div></Fold>}
  </div>;
}

const LEVEL_WORD = {Y: 'year', Q: 'quarter', M: 'month', W: 'week'};
const PARTS_WORD = {Y: 'quarters', Q: 'months', M: 'weeks', W: 'daily tasks'};

export function GoalsListDesk({ctx: base, level}) {
  const [layout, setLayout] = useState(readLayout);
  const panelRef = useRef(null), hold = useHeightHold(panelRef);
  const ctx = {...base, ui: {...base.ui, toggle: id => { if (base.ui.exp.has(id)) hold(); base.ui.toggle(id); }}};
  const {year, ui} = ctx;
  const items = ctx.goals.filter(g => g.y === year && g.L === level && inArea(ctx, g) && (level === 'Y' || g.p === ui.per[level]));
  const accounts = items.filter(g => accountOf(g, ctx)), plans = items.filter(g => !accountOf(g, ctx));
  const title = level === 'Y' ? String(year) : level === 'Q' ? `Q${ui.per.Q + 1} · ${MONTHS_LONG[ui.per.Q * 3]} – ${MONTHS_LONG[ui.per.Q * 3 + 2]}` : level === 'M' ? MONTHS_LONG[ui.per.M] : `Week ${ui.per.W}`;
  const range = level === 'Y' ? `January 1 – December 31, ${year}` : level === 'Q' ? `${year}` : level === 'M' ? `${MONTHS_LONG[ui.per.M]} 1 – ${new Date(year, ui.per.M + 1, 0).getDate()}, ${year}` : `${shortDate(isoWeekStart(year, ui.per.W))} – ${shortDate(addDays(isoWeekStart(year, ui.per.W), 6))}, ${year}`;
  const done = items.length ? avg(items.map(g => shown(g, ctx))) : 0;
  const pick = value => { setLayout(value); writeLayout(value); };
  return <section className="tj-gx-panel" ref={panelRef}>
    <header className="tj-gx-ph">
      <div><h3>{title}</h3><p>{range} · tap a goal to see its {PARTS_WORD[level]}</p></div>
      <div className="tj-gx-sum"><span><b>{items.length}</b> {items.length === 1 ? 'goal' : 'goals'}</span>{accounts.length > 0 && <span><b>{accounts.length}</b> account {accounts.length === 1 ? 'target' : 'targets'}</span>}<span><b>{done}%</b> done</span></div>
      <div className="tj-gx-lay" role="group" aria-label="List layout">{[['split', 'Split'], ['one', 'One list']].map(([k, n]) => <button type="button" key={k} aria-pressed={layout === k} className={cx(layout === k && 'is-on')} onClick={() => pick(k)}>{n}</button>)}</div>
    </header>
    {!items.length ? <div className="tj-gx-empty">No goals here yet. Use <b>New goal</b> to add one for this {LEVEL_WORD[level]}.</div>
      : layout === 'split' ? <>
        {accounts.length > 0 && <><div className="tj-gx-sec">Account targets · update from your trades</div><div className="tj-gx-cards">{accounts.map(g => <AccountCard key={g.id} goal={g} ctx={ctx}/>)}</div></>}
        {plans.length > 0 && <><div className="tj-gx-sec">Plan goals</div><div className="tj-gx-list">{plans.map(g => <GoalRow key={g.id} goal={g} ctx={ctx}/>)}</div></>}
      </> : <div className="tj-gx-list">{items.map(g => <GoalRow key={g.id} goal={g} ctx={ctx} compactAccount/>)}</div>}
  </section>;
}

// The period tiles across the top of the list: weeks with their dates, months by full name, quarters, the year.
export function GoalsPeriodStrip({ctx, level, per, setPer}) {
  const {year, now} = ctx;
  if (level === 'Y') {
    const yearPct = periodPct(ctx, 'Y', 0), n = goalsAt(ctx, 'Y', 0).length;
    return <div className="tj-gx-strip is-y"><div className="tj-gx-yb">
      <div className="tj-gx-ybh"><b>{year}</b><small>January – December · {n} annual {n === 1 ? 'goal' : 'goals'} · {yearPct}%</small></div>
      <div className="tj-gx-qs">{[0, 1, 2, 3].map(q => <div key={q}><span><b>Q{q + 1}</b><em>{periodPct(ctx, 'Q', q)}%</em></span><div className="tj-gx-ms">{[0, 1, 2].map(i => { const m = q * 3 + i; return <div key={m}><i className="tj-gx-bar"><u style={{width: `${periodPct(ctx, 'M', m)}%`}}/></i><small>{MONTHS_LONG[m]}</small></div>; })}</div></div>)}</div>
    </div></div>;
  }
  if (level === 'Q') return <div className="tj-gx-strip" style={{'--n': 4}}>{[0, 1, 2, 3].map(q => { const on = per.Q === q, here = year === now.getFullYear() && Math.floor(now.getMonth() / 3) === q; return <button type="button" key={q} className={cx('tj-gx-tile', on && 'is-on', here && 'is-now')} aria-pressed={on} onClick={() => setPer(p => ({...p, Q: q}))}>
    <b>Q{q + 1}</b><small>{MONTHS_LONG[q * 3]} · {MONTHS_LONG[q * 3 + 1]} · {MONTHS_LONG[q * 3 + 2]}</small>
    <div className="tj-gx-ms">{[0, 1, 2].map(i => <div key={i}><i className="tj-gx-bar"><u style={{width: `${periodPct(ctx, 'M', q * 3 + i)}%`}}/></i><small>{MONTHS[q * 3 + i]}</small></div>)}</div>
    <span className="tj-gx-tf"><em>{goalsAt(ctx, 'Q', q).length} goals</em><em>{periodPct(ctx, 'Q', q)}%</em></span></button>; })}</div>;
  if (level === 'M') return <div className="tj-gx-strip is-m" style={{'--n': 12}}>{MONTHS_LONG.map((name, m) => { const on = per.M === m, here = year === now.getFullYear() && now.getMonth() === m, v = periodPct(ctx, 'M', m); return <button type="button" key={m} className={cx('tj-gx-tile', on && 'is-on', here && 'is-now')} aria-pressed={on} onClick={() => setPer(p => ({...p, M: m}))}>
    <b>{name}</b><i className="tj-gx-bar"><u style={{width: `${v}%`}}/></i><span className="tj-gx-tf"><em>{goalsAt(ctx, 'M', m).length} goals</em><em>{v}%</em></span></button>; })}</div>;
  // Weeks: the weeks of the month the chosen week sits in, every one of them (four or five), with a month switcher.
  const month = addDays(isoWeekStart(year, per.W), 3).getMonth(), weeks = monthWeeks(year, month), cur = isoWeekOf(now);
  const step = d => { const m = Math.max(0, Math.min(11, month + d)); const list = monthWeeks(year, m); if (list.length) setPer(p => ({...p, W: list[0]})); };
  return <div className="tj-gx-wstrip">
    <div className="tj-gx-wm"><button type="button" aria-label="Previous month" disabled={month === 0} onClick={() => step(-1)}><Icon.ChevronRight size={15} className="is-flip"/></button><b>{MONTHS_LONG[month]}</b><small>{weeks.length} weeks</small><button type="button" aria-label="Next month" disabled={month === 11} onClick={() => step(1)}><Icon.ChevronRight size={15}/></button></div>
    <div className="tj-gx-strip" style={{'--n': weeks.length}}>{weeks.map(w => { const on = per.W === w, here = cur.year === year && cur.week === w, start = isoWeekStart(year, w), v = periodPct(ctx, 'W', w); return <button type="button" key={w} className={cx('tj-gx-tile', on && 'is-on', here && 'is-now')} aria-pressed={on} onClick={() => setPer(p => ({...p, W: w}))}>
      <b>Week {w}</b><small>{shortDate(start)} – {shortDate(addDays(start, 6))}</small><i className="tj-gx-bar"><u style={{width: `${v}%`}}/></i><span className="tj-gx-tf"><em>{goalsAt(ctx, 'W', w).length} goals</em><em>{v}%</em></span></button>; })}</div>
  </div>;
}

// Plan-year bar: a tile per year with its progress, hidden years tucked away, delete only inside Manage years.
export function GoalsPlanBar({years, year, current, hidden, statsOf, onPick, onHide, onUnhide, onDelete, onAddYear, nextYear, actions, readOnly}) {
  const [menu, setMenu] = useState(null), [manage, setManage] = useState(false);
  useEffect(() => { if (!menu) return undefined; const close = event => { if (!event.target.closest('.tj-gx-pop, .tj-gx-ymore, .tj-gx-hid')) setMenu(null); }; document.addEventListener('pointerdown', close); return () => document.removeEventListener('pointerdown', close); }, [menu]);
  const shown = years.filter(y => !hidden.includes(y) || y === year);
  const tile = y => { const s = statsOf(y), isHidden = hidden.includes(y); return <div key={y} className={cx('tj-gx-yt', y === year && 'is-on', menu === y && 'is-menu', isHidden && 'is-hidden')}>
    <button type="button" className="tj-gx-ytb" aria-pressed={y === year} onClick={() => onPick(y)}>{y === current && <span className="tj-gx-now">Now</span>}<Ring value={s.pct} size={50} stroke={4} small/><span><b>{y}</b><small>{s.text}</small></span></button>
    <button type="button" className="tj-gx-ymore" aria-label={`${y} options`} aria-expanded={menu === y} onClick={() => setMenu(menu === y ? null : y)}>⋯</button>
    {menu === y && <div className="tj-gx-pop" role="menu">
      <button type="button" role="menuitem" disabled={y === current || readOnly} onClick={() => { setMenu(null); isHidden ? onUnhide(y) : onHide(y); }}><Eye size={15}/><span>{isHidden ? 'Unhide year' : 'Hide year'}<small>{y === current ? "You can't hide the current year" : isHidden ? 'Put it back in the bar' : 'Keeps everything; find it under Hidden'}</small></span></button>
      <hr/>
      <button type="button" role="menuitem" onClick={() => { setMenu(null); setManage(true); }}><SlidersHorizontal size={15}/><span>Manage years…<small>Hide, show or delete years</small></span></button>
    </div>}
  </div>; };
  const tucked = hidden.filter(y => y !== year && years.includes(y));
  return <div className="tj-gx-pbar">
    <div className="tj-gx-yrs"><span className="tj-gx-pl">Plan year</span>
      <div className="tj-gx-ylist">{shown.map(tile)}
        {tucked.length > 0 && <div className={cx('tj-gx-yt is-ghost', menu === 'hidden' && 'is-menu')}><button type="button" className="tj-gx-hid" onClick={() => setMenu(menu === 'hidden' ? null : 'hidden')}><Eye size={14}/>Hidden ({tucked.length})</button>
          {menu === 'hidden' && <div className="tj-gx-pop" role="menu">{tucked.map(y => { const s = statsOf(y); return <div key={y} className="tj-gx-hy"><Ring value={s.pct} size={44} stroke={3} small/><b>{y}</b><button type="button" onClick={() => { setMenu(null); onPick(y); }}>View</button><button type="button" disabled={readOnly} onClick={() => { setMenu(null); onUnhide(y); }}>Unhide</button></div>; })}<hr/><button type="button" onClick={() => { setMenu(null); setManage(true); }}><SlidersHorizontal size={15}/><span>Manage years…</span></button></div>}
        </div>}
        <button type="button" className="tj-gx-yt is-add" disabled={readOnly} onClick={onAddYear}><Icon.Plus size={15}/>Add {nextYear}</button>
      </div>
    </div>
    <div className="tj-gx-pacts">
      <button type="button" className="tj-gx-pact is-blu" disabled={readOnly} onClick={actions.wizard}><span>✦</span><div><b>Build a plan</b><small>Year down to daily, step by step</small></div></button>
      <button type="button" className="tj-gx-pact is-warn" disabled={readOnly} onClick={actions.templates}><span>▦</span><div><b>Templates</b><small>Start from a ready plan</small></div></button>
      <button type="button" className="tj-gx-new" disabled={readOnly} onClick={actions.create}><Icon.Plus size={17}/>New goal</button>
    </div>
    {manage && <ManageYears years={years} current={current} hidden={hidden} statsOf={statsOf} onHide={onHide} onUnhide={onUnhide} onDelete={onDelete} onClose={() => setManage(false)} readOnly={readOnly}/>}
  </div>;
}

function ManageYears({years, current, hidden, statsOf, onHide, onUnhide, onDelete, onClose, readOnly}) {
  const deletable = years.filter(y => y !== current);
  const [pick, setPick] = useState(deletable[0] ?? null), [typed, setTyped] = useState(''), [open, setOpen] = useState(false);
  useEffect(() => { const key = event => { if (event.key === 'Escape') onClose(); }; document.addEventListener('keydown', key); return () => document.removeEventListener('keydown', key); }, [onClose]);
  return portal(<div className="tj-goals-layer tj-gx-scrim" role="presentation" onPointerDown={event => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="tj-gx-dlg" role="dialog" aria-modal="true" aria-labelledby="tj-gx-my">
      <header><div><span className="tj-gx-eb">Plan years</span><h3 id="tj-gx-my">Manage years</h3></div><button type="button" className="tj-gx-x" aria-label="Close" onClick={onClose}><Icon.X size={16}/></button></header>
      <div className="tj-gx-dlgb">
        {years.map(y => { const s = statsOf(y), isHidden = hidden.includes(y); return <div key={y} className="tj-gx-yrow"><Ring value={s.pct} size={50} stroke={4} small/><span><b>{y}{y === current ? ' · Now' : ''}</b><small>{s.text}</small></span>
          <button type="button" role="switch" aria-checked={!isHidden} className={cx('tj-gx-sw', !isHidden && 'is-on')} disabled={y === current || readOnly} onClick={() => (isHidden ? onUnhide(y) : onHide(y))}><i/>{isHidden ? 'Hidden' : 'Shown'}</button></div>; })}
        {deletable.length > 0 && <div className={cx('tj-gx-danger', open && 'is-open')}>
          <button type="button" className="tj-gx-dh" aria-expanded={open} onClick={() => setOpen(!open)}>Delete a year<Icon.ChevronRight size={15}/></button>
          {open && <div className="tj-gx-dz">
            <p>This permanently removes every goal in that year and its progress. Your trades and accounts are not touched. You can undo it right after, then it is gone.</p>
            <div className="tj-gx-dyears" role="radiogroup" aria-label="Year to delete">{deletable.map(y => <button type="button" role="radio" aria-checked={pick === y} key={y} className={cx(pick === y && 'is-on')} onClick={() => { setPick(y); setTyped(''); }}>{y}</button>)}</div>
            <label><span>Type {pick} to confirm</span><input value={typed} onChange={event => setTyped(event.target.value)} placeholder={String(pick)} inputMode="numeric" aria-label={`Type ${pick} to confirm`}/></label>
            <button type="button" className="tj-gx-del" disabled={readOnly || typed.trim() !== String(pick)} onClick={() => { onDelete(pick); onClose(); }}>Delete {pick} permanently</button>
          </div>}
        </div>}
      </div>
    </div>
  </div>);
}
