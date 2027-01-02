import React, {useEffect, useRef, useState} from 'react';
import {MONTHS, MONTHS_LONG, avg, weekValues, monthGrid, dayValues, isoWeekOf, isoWeekStart, addDays, weeksInYear, accountStats, currencySymbol, accountLinks} from './goalsModel.js';
import './goalsLinks.css';
import {Ring, Bar, SlidePill, cx, money, useMedia} from './goalsUi.jsx';
import {EmptyPlan} from './GoalsViews.jsx';
import {accountLabel} from './goalsAccounts.js';
import {LimitsPill, LossLimitsSheet, LossRoom, limitsFor} from './GoalsLimits.jsx';

const ordinal = i => ({'--i': i});
const mix = (c, pct) => `color-mix(in srgb, ${c} ${pct}%, var(--tj-panel-alt))`;
const quarterOf = now => Math.floor(now.getMonth() / 3);
const SHOW_KEY = 'aaicorefx:goals:summary-view';

export function Glance({ctx}) {
  const {goals, year, pct, pillars, now, phone} = ctx;
  const plan = goals.filter(g => g.y === year);
  const [pick, setPick] = useState(null);
  if (!plan.length) return <EmptyPlan ctx={ctx}/>;
  const yearGoals = plan.filter(g => g.L === 'Y');
  const yp = avg(yearGoals.map(pct));
  const live = year === now.getFullYear();
  const dayOfYear = Math.floor((now - new Date(year, 0, 0)) / 86400000), yearDays = (year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0)) ? 366 : 365;
  const grid = monthGrid(plan, pillars, year, pct), wv = weekValues(plan, year, pct), dv = dayValues(goals, now, pct);
  const qNow = quarterOf(now);
  const qv = [0, 1, 2, 3].map(q => { const list = plan.filter(g => g.L === 'Q' && g.p === q); return list.length ? avg(list.map(pct)) : null; });
  const qStatus = q => !live ? 'Planned' : q < qNow ? 'Closed' : q === qNow ? 'In progress' : 'Upcoming';
  const sel = pick || {p: pillars[0]?.id, m: live ? now.getMonth() : 0};
  const selGoal = plan.find(g => g.L === 'M' && g.pillar === sel.p && g.p === sel.m);
  const selPillar = ctx.pillarOf(sel.p);
  const selQuarter = plan.find(g => g.L === 'Q' && g.pillar === sel.p && g.p === Math.floor(sel.m / 3));
  const closedMonths = grid.flatMap(r => r.months.map((v, m) => [m, v])).filter(([m, v]) => v != null && (!live || m < now.getMonth()));
  const monthAvg = MONTHS.map((_, m) => { const vals = grid.map(r => r.months[m]).filter(v => v != null); return vals.length ? avg(vals) : null; });
  const closedAvg = monthAvg.map((v, m) => [m, v]).filter(([m, v]) => v != null && (!live || m < now.getMonth()));
  const weakest = closedAvg.length ? closedAvg.reduce((a, b) => b[1] < a[1] ? b : a) : null;
  const ay = pillars.map(p => { const list = yearGoals.filter(g => g.pillar === p.id); return [p, list.length ? avg(list.map(pct)) : null]; }).filter(([, v]) => v != null).sort((a, b) => b[1] - a[1]);
  const bestQ = qv.map((v, q) => [q, v]).filter(([q, v]) => v != null && (!live || q < qNow)).sort((a, b) => b[1] - a[1])[0];
  const wkNow = isoWeekOf(now);
  const wkClosed = wv.map((v, i) => [i + 1, v]).filter(([i, v]) => v != null && (!live || i < wkNow.week));
  const strong = wkClosed.filter(([, v]) => v >= 80).length;
  const daysLeft = Math.max(0, yearDays - dayOfYear);
  const weeks = weeksInYear(year);
  const rows = [0, 1, 2, 3].map(() => []);
  wv.forEach((v, i) => { const q = Math.floor(addDays(isoWeekStart(year, i + 1), 3).getMonth() / 3); rows[q].push([i + 1, v]); });
  const cols = Math.max(...rows.map(r => r.length));
  const cell = (p, m, v) => {
    const future = !live ? true : m > now.getMonth(), isNow = live && m === now.getMonth();
    const selected = sel.p === p.id && sel.m === m;
    return <button type="button" key={`${p.id}${m}`} className={cx('tj-goals-mc', (future && v == null) && 'is-empty', future && 'is-future', isNow && 'is-now', selected && 'is-sel')} style={{'--c': p.tone, '--vp': `${Math.max(8, v || 0)}%`, '--i': m}} aria-label={`${p.name} ${MONTHS_LONG[m]} ${v == null ? 'no goal' : `${v}%`}`} onClick={() => setPick({p: p.id, m})}>{phone ? '' : v == null ? '–' : v}</button>;
  };
  return <>
    <div className="tj-goals-card tj-goals-hero"><Ring value={yp} size={phone ? 84 : 96} stroke={9}/><div><small>{year} plan</small><b>{yp}% complete</b><span>{live ? `Day ${dayOfYear} of ${yearDays} · ${daysLeft} days left` : 'Starts 1 January'} · {pillars.filter(p => plan.some(g => g.pillar === p.id)).length} areas</span></div></div>
    <div className="tj-goals-qs">{[0, 1, 2, 3].map(q => <div key={q} className={cx('tj-goals-q', live && q === qNow && 'is-now')} style={ordinal(q)}><Ring value={qv[q] || 0} size={54} stroke={6} small label={qv[q] == null ? '–' : `${qv[q]}%`}/><div><h4>Q{q + 1}</h4><small>{MONTHS[q * 3]}–{MONTHS[q * 3 + 2]} · {qStatus(q)}</small><div className="tj-goals-mb">{pillars.map(p => { const list = plan.filter(g => g.L === 'Q' && g.p === q && g.pillar === p.id); return list.length ? <i key={p.id} style={{'--c': p.tone, height: `${Math.max(14, avg(list.map(pct)) * .26 + 4)}px`}}/> : null; })}</div></div></div>)}</div>
    <div className="tj-goals-card"><h3>Year at a glance</h3><p className="tj-goals-sb">Each square is a month of plan completion, built up from its weeks and daily tasks. Tap one for detail.</p>
      <div className={cx('tj-goals-mx', phone && 'is-phone')}>
        {!phone && <><span/>{[0, 1, 2, 3].map(q => <div key={q} className="tj-goals-qh">Q{q + 1}{qv[q] != null ? ` · ${qv[q]}%` : ''}</div>)}<span className="h">Year</span><span/>{MONTHS.map(n => <span className="h" key={n}>{n}</span>)}<span/></>}
        {phone && MONTHS.map(n => <span className="h" key={n}>{n[0]}</span>)}
        {grid.map(({pillar: p, months}) => {
          const list = yearGoals.filter(g => g.pillar === p.id), total = list.length ? avg(list.map(pct)) : null;
          return phone ? <React.Fragment key={p.id}><div className="tj-goals-pr"><span className="tj-goals-an" style={{'--c': p.tone}}><i/>{p.symbol ? `${p.symbol} ` : ''}{p.name}</span><b style={{color: `color-mix(in srgb, ${p.tone} 62%, var(--tj-text))`}}>{total == null ? '–' : `${total}%`}</b></div>{months.map((v, m) => cell(p, m, v))}</React.Fragment>
            : <React.Fragment key={p.id}><div className="tj-goals-an" style={{'--c': p.tone}}><i/>{p.symbol ? `${p.symbol} ` : ''}{p.name}</div>{months.map((v, m) => cell(p, m, v))}<div className="tj-goals-tot" style={{'--c': p.tone}}>{total == null ? '–' : `${total}%`}</div></React.Fragment>;
        })}
      </div>
      <div className="tj-goals-detail" style={{borderLeftColor: selPillar.tone}} key={`${sel.p}${sel.m}`}><b>{selPillar.name} · {MONTHS_LONG[sel.m]}</b> — {selGoal ? selGoal.title : 'No goal set for this month yet'}<br/><span className="tj-goals-note">{selGoal ? `${(live && sel.m > now.getMonth()) ? 'Upcoming' : `${pct(selGoal)}% complete`}` : 'Add a monthly goal to see it here'}{selQuarter ? ` · part of Q${Math.floor(sel.m / 3) + 1}: ${selQuarter.title}` : ''}</span></div>
      <div className="tj-goals-leg"><span>Less</span><i/><span>Complete</span></div>
    </div>
    <SavingsCard ctx={ctx}/>
    <div className="tj-goals-two">
      <div className="tj-goals-card"><h3>{weeks} weeks</h3><p className="tj-goals-sb">Weekly completion, one row per quarter.</p><div className="tj-goals-wk">{rows.map((row, r) => <div className="tj-goals-wkr" key={r} style={{'--cols': cols}}><span>Q{r + 1}</span>{row.map(([i, v], k) => <div key={i} className={cx('tj-goals-wc', v == null && 'is-empty', live && i === wkNow.week && 'is-now')} style={{'--vp': `${Math.max(10, v || 0)}%`, '--i': i}} title={`Week ${i}${v == null ? '' : `: ${v}%`}`}>{i === 53 && <b>53</b>}</div>)}{Array.from({length: cols - row.length}, (_, k) => <i key={`f${k}`} className="tj-goals-wcf" aria-hidden="true"/>)}</div>)}</div></div>
      <div className="tj-goals-card"><h3>Last 12 weeks, day by day</h3><p className="tj-goals-sb">Share of planned tasks done each day.</p><div className="tj-goals-dh">{['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((n, d) => <React.Fragment key={d}><span>{n}</span>{dv.map((col, w) => <div key={w} className={cx('tj-goals-dc', col[d] == null && 'is-empty')} style={{'--vp': `${Math.max(8, col[d] || 0)}%`, '--i': w * 7 + d}}/>)}</React.Fragment>)}</div></div>
    </div>
    <div className="tj-goals-card"><h3>Reading the year</h3><p className="tj-goals-sb">The story of the plan in four pictures.</p>
      <div className="tj-goals-ig">
        <div className="tj-goals-it" style={ordinal(0)}><small>Leading area</small>{ay.length ? <><div className="big" style={{color: ay[0][0].tone}}>{ay[0][1]}%</div><b>{ay[0][0].name}</b><div className="tj-goals-rk">{ay.map(([p, v]) => <div key={p.id}><span>{p.name}</span><u><i style={{width: `${v}%`, background: p.tone}}/></u></div>)}</div></> : <span className="tj-goals-note">Add an annual goal to see how your areas compare.</span>}</div>
        <div className="tj-goals-it" style={ordinal(1)}><small>Strongest quarter</small>{bestQ ? <><div className="big">Q{bestQ[0] + 1} <em>{bestQ[1]}%</em></div><div className="tj-goals-qc">{qv.map((v, q) => <div key={q} className={cx(q === bestQ[0] && 'is-top', live && q === qNow && 'is-now')}><i style={{height: `${Math.max(8, v || 0)}%`}}/><span>Q{q + 1}</span></div>)}</div><span className="tj-goals-note">{weakest ? `Weakest closed month: ${MONTHS_LONG[weakest[0]]} at ${weakest[1]}%` : ''}</span></> : <span className="tj-goals-note">Shows once a quarter has closed.</span>}</div>
        <div className="tj-goals-it" style={ordinal(2)}><small>Strong weeks</small><div className="big">{strong}<em> of {wkClosed.length}</em></div><div className="tj-goals-dots">{wkClosed.map(([i, v]) => <i key={i} className={v >= 80 ? 'is-y' : ''} style={ordinal(i)}/>)}</div><span className="tj-goals-note">Finished at 80% or more{live ? ` · week ${wkNow.week} in progress` : ''}</span></div>
        <div className="tj-goals-it" style={ordinal(3)}><small>Finish line</small><div className="tj-goals-fline"><Ring value={Math.round(dayOfYear / yearDays * 100)} size={72} stroke={7} label={`${Math.round(dayOfYear / yearDays * 100)}%`} small/><b>{daysLeft}<em> days left</em></b></div><span className="tj-goals-note">{live ? `${MONTHS_LONG[now.getMonth()]} is ${now.getDate()} of ${new Date(year, now.getMonth() + 1, 0).getDate()} days in.` : 'The year has not started.'} Q{qNow + 1} stands at {qv[qNow] == null ? '–' : `${qv[qNow]}%`}</span></div>
      </div>
    </div>
  </>;
}


function SavingsCard({ctx}) {
  const list = ctx.savings || [];
  const cur = new Set(list.map(x => x.currency)), one = cur.size === 1 ? list[0].currency : null;
  const sum = list.reduce((t, x) => t + (x.saved || 0), 0), tg = list.reduce((t, x) => t + x.target, 0), sym = one ? currencySymbol(one) : '';
  const tone = p => p >= 80 ? 'var(--tj-green)' : p >= 50 ? 'var(--tj-blue)' : 'var(--tj-amber)';
  if (!list.length) return <div className="tj-goals-card"><h3>Savings</h3><p className="tj-goals-sb">Add a savings account on the Finance page and its progress shows up here, ready to link to a Money goal.</p>{ctx.onOpenFinance && <div className="tj-goals-row"><button type="button" className="tj-goals-btn" onClick={ctx.onOpenFinance}>Open Finance</button></div>}</div>;
  return <div className="tj-goals-card">
    <div className="tj-goals-sav-h"><div><h3>Savings</h3><p className="tj-goals-sb" style={{margin: 0}}>Pulled from your Finance page</p></div>{one && tg > 0 && <div className="tj-goals-sav-t"><b>{money(sum, sym)}</b><span>of {money(tg, sym)} · {Math.min(100, Math.round(sum / tg * 100))}%</span></div>}</div>
    <div className="tj-goals-sav">{list.map((x, i) => { const p = x.target > 0 && x.saved != null ? Math.min(100, Math.round(x.saved / x.target * 100)) : null; return <button type="button" key={x.id} className="tj-goals-svc" style={{'--i': i}} onClick={ctx.onOpenFinance} disabled={!ctx.onOpenFinance}>
      <Ring value={p || 0} size={64} stroke={7} tone={p == null ? 'var(--tj-muted)' : tone(p)} label={p == null ? '–' : `${p}%`} small/>
      <span><b>{x.name}</b><small>{x.saved == null ? 'Balance unavailable' : x.target > 0 ? `${money(x.saved, currencySymbol(x.currency))} of ${money(x.target, currencySymbol(x.currency))}` : `${money(x.saved, currencySymbol(x.currency))} saved`}</small><em style={{'--c': p == null ? 'var(--tj-muted)' : tone(p)}}>{p == null ? 'No target set' : p >= 80 ? 'Almost there' : p >= 50 ? 'On track' : 'Needs a top-up'}</em></span></button>; })}</div>
  </div>;
}

export function AccountsView({ctx}) {
  const {accounts, now, year} = ctx, ui = ctx.ui;
  const [limitsOpen, setLimitsOpen] = useState(false);
  const [mode, setMode] = useState(() => { try { return localStorage.getItem(SHOW_KEY) === 'pct' ? 'pct' : 'fig'; } catch { return 'fig'; } });
  const pick = m => { setMode(m); try { localStorage.setItem(SHOW_KEY, m); } catch { /* storage unavailable */ } };
  // Only accounts with goals of their own show here. Any other account gets a goal through the goal form.
  const withGoals = accounts.filter(a => accountLinks(ctx.goals, a, year).any);
  if (!accounts.length) return <div className="tj-goals-card tj-goals-empty"><b>No trading account yet</b><p>Add a journal first, then give it a goal and it tracks itself from your closed trades.</p></div>;
  if (!withGoals.length) return <div className="tj-goals-card tj-goals-empty"><b>No account goals in {year}</b><p>Add a goal linked to one trading account and it shows here, tracking itself from that account's closed trades.</p><div className="tj-goals-row"><button type="button" className="tj-goals-btn is-primary" disabled={ctx.readOnly} onClick={() => ctx.actions.addForAccount(null)}>Add goal to an account</button></div></div>;
  const current = withGoals.find(a => a.id === ui.acct) || withGoals[0];
  const chip = a => <button type="button" key={a.id} className={cx('tj-goals-chip', a.id === current.id && 'is-on')} style={{'--c': 'var(--tj-accent)'}} onClick={() => ui.setAcct(a.id)}><i/>{a.name} · {currencySymbol(a.baseCurrency)}</button>;
  const wsGroups = []; withGoals.forEach(a => { const w = wsGroups.find(x => x.id === a.workspaceId); w ? w.list.push(a) : wsGroups.push({id: a.workspaceId, name: a.workspaceName, list: [a]}); });
  const chips = <div className="tj-goals-chips is-ws">{wsGroups.map(w => w.list.length > 1 ? <div className="tj-goals-wsg" key={w.id}><small>{w.name}</small><div>{w.list.map(chip)}</div></div> : chip(w.list[0]))}<button type="button" className="tj-gk-addacc" disabled={ctx.readOnly} onClick={() => ctx.actions.addForAccount(null)}>+ Add goal to an account</button></div>;
  // The goals linked to this account alone are its targets.
  const links = accountLinks(ctx.goals, current, year);
  const sym = currencySymbol(current.baseCurrency);
  const g = limitsFor(current, ctx.workspaces);
  const limitsSheet = <LossLimitsSheet account={current} g={g} open={limitsOpen} onClose={() => setLimitsOpen(false)} onSave={ctx.actions.saveLimits}/>;
  const s = accountStats(null, current, year, now, links), t = s.targets;
  const qNow = s.ladder[1].quarter, mNow = s.ladder[2].month, wNow = s.ladder[3].week;
  // Right now: the goal running this quarter, month and week. The year shows once, in the Yearly target card.
  const nowRows = [
    {key: 'Q', tag: `Q${qNow + 1}`, goal: links.Q[qNow], r: s.ladder[1], add: {L: 'Q', p: qNow}},
    {key: 'M', tag: MONTHS_LONG[mNow], goal: links.M[mNow], r: s.ladder[2], add: {L: 'M', p: mNow}},
    // In the days before week 1 (the last ISO week of the old year), this year's week 1 is the one to show.
    isoWeekOf(now).year === year ? {key: 'W', tag: `Week ${wNow}`, goal: links.W.get(wNow) || null, r: s.ladder[3], add: {L: 'W', p: wNow}}
      : {key: 'W', tag: 'Week 1', goal: links.W.get(1) || null, r: {actual: 0, target: t.weekOf(1), pct: 0}, add: {L: 'W', p: 1}, note: `Starts ${isoWeekStart(year, 1).toLocaleDateString(undefined, {weekday: 'short', day: 'numeric', month: 'short'})}`},
  ];
  const pace = ctx.paceOf ? ctx.paceOf(current.id) : null;
  const amt = n => mode === 'fig' ? money(n, sym) : `${s.balance > 0 ? +(n / s.balance * 100).toFixed(2) : 0}%`;
  const allGoals = [...new Set([links.M[mNow], links.Q[qNow], links.Y, links.W.get(wNow), ...links.M, ...links.Q, ...links.W.values()].filter(Boolean))];
  const maxV = Math.max(t.month(now.getMonth()) * 2, ...s.months.map(m => m.actual), 1) * 1.1;
  const phone = !!ctx.phone, W = phone ? 500 : 1000, H = phone ? 250 : 190, pad = 14, bw = phone ? 22 : 44, gap = (W - pad * 2 - 12 * bw) / 11, ch = H - 44;
  const ty = H - 26 - t.month(Math.min(11, now.getMonth())) / maxV * ch;
  return <>{chips}<div key={current.id}>
    <SummaryCard ctx={ctx} current={current} s={s} sym={sym} mode={mode} pick={pick} g={g} onLimits={() => setLimitsOpen(true)} goal={links.M[mNow]}/>
    <div className="tj-goals-sect">Right now<small>The goals running this quarter, month and week. Open one to see or change it.</small></div>
    <div className="tj-gk-now">{nowRows.map((row, i) => <div key={row.key} className={cx('tj-gk-nowl', row.key === 'M' && 'is-on')} style={ordinal(i)}>
      <span className="tj-gk-nowt">{row.tag}</span>
      <span className="tj-gk-nowb"><b>{row.goal ? row.goal.title : 'No goal of its own'}</b><small>{row.note ? `${row.note}${row.r.target > 0 ? ` · target ${amt(row.r.target)}` : ''}` : row.r.target > 0 ? `${amt(row.r.actual)} of ${amt(row.r.target)} · ${row.r.pct}%` : row.goal ? 'No target yet' : 'Shares what the goal above it has left'}</small></span>
      {row.goal ? <button type="button" className="tj-gk-open" onClick={() => ui.openInList(row.goal)}>Open goal ›</button>
        : <button type="button" className="tj-gk-open" disabled={ctx.readOnly} onClick={() => ctx.actions.addForAccount(current, row.add)}>Add goal ›</button>}
    </div>)}</div>
    {pace && <div className="tj-gk-pace"><div className="tj-gk-paceh"><b>Your pace</b>{ctx.onOpenChallenge && <button type="button" className="tj-gk-open" onClick={ctx.onOpenChallenge}>Change pace ›</button>}</div>
      <dl>
        <div><dt>Actual</dt><dd>{pace.perWeekActual >= 0.05 ? `${+pace.perWeekActual.toFixed(1)} level${pace.perWeekActual === 1 ? '' : 's'} a week` : 'Not moving yet'}</dd></div>
        <div><dt>Plan</dt><dd>at least {pace.pace.perWeek ? `${pace.pace.perWeek} a week, ` : ''}{pace.pace.perMonth} a month</dd></div>
        <div><dt>Level {pace.count} at this pace</dt><dd>{pace.done ? 'Finished' : pace.finish ? pace.finish.toLocaleDateString(undefined, {month: 'long', year: 'numeric'}) : 'Needs a first level'}</dd></div>
        <div><dt>Against plan</dt><dd className={cx(pace.diff > 0 && 'is-ahead', pace.diff < 0 && 'is-behind')}>{pace.diff === 0 ? 'On plan' : `${Math.abs(Math.round(pace.diff))} level${Math.abs(Math.round(pace.diff)) === 1 ? '' : 's'} ${pace.diff > 0 ? 'ahead' : 'behind'}`}</dd></div>
      </dl></div>}
    <div className="tj-goals-sect">Balance, profit and target</div>
    <div className="tj-goals-nums">
      <div className="tj-goals-nc is-bal"><small>Balance</small><b className="tj-goals-nb">{money(s.balance, sym)}</b><span>{accountLabel(current)}</span>
        <svg viewBox="0 0 200 90" preserveAspectRatio="none" aria-hidden="true"><path className="ar" d="M0 70 C30 66 50 72 80 58 S130 40 160 30 S190 18 200 14 L200 90 L0 90Z"/><path className="ln" d="M0 70 C30 66 50 72 80 58 S130 40 160 30 S190 18 200 14"/></svg></div>
      <div className="tj-goals-nc is-pro"><small>Profit this year</small><b className="tj-goals-nb">{s.ladder[0].actual > 0 ? '+' : ''}{mode === 'fig' ? money(s.ladder[0].actual, sym) : `${s.ladder[0].target > 0 ? +(s.ladder[0].actual / s.ladder[0].target * 100).toFixed(2) : 0}%`}</b>
        <em className={cx(s.ladder[0].actual < 0 && 'is-neg')}>{s.ladder[0].actual < 0 ? '▼' : '▲'} {s.ladder[0].target > 0 ? +(Math.abs(s.ladder[0].actual) / s.ladder[0].target * 100).toFixed(2) : 0}% of the yearly goal</em><span>Closed trades since 1 January</span></div>
      <div className="tj-goals-nc is-tg"><small>Yearly target</small><b className="tj-goals-nb">{mode === 'fig' ? money(s.ladder[0].target, sym) : `${s.ladder[0].pct}% reached`}</b>
        <div className="tj-goals-trk"><u style={{width: `${Math.max(2, Math.min(100, s.ladder[0].pct))}%`}}/><i style={{left: '25%'}}/><i style={{left: '50%'}}/><i style={{left: '75%'}}/></div>
        <div className="tj-goals-tks"><span>0</span><span>Q1</span><span>Q2</span><span>Q3</span><span>Goal</span></div>
        <span>{s.ladder[0].remaining > 0 ? (mode === 'fig' ? `${money(s.ladder[0].remaining, sym)} to go · about ${money(s.ladder[0].perWeek, sym)} a week` : `${Math.max(0, 100 - s.ladder[0].pct)}% to go`) : 'Goal reached. Anything extra is a bonus.'}</span></div>
    </div>
    <div className="tj-goals-card"><h3>Monthly result vs target</h3><p className="tj-goals-sb">{s.metMonths} of {s.closedMonths} closed months met the {mode === 'fig' ? money(t.month(Math.min(11, now.getMonth())), sym) : 'monthly'} target.</p>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Monthly result against the monthly target">{s.months.map((m, i) => { const h = Math.max(4, Math.max(0, m.actual) / maxV * ch), x = pad + i * (bw + gap); return <g key={i}><rect className={cx('tj-goals-bb', m.state === 'met' && 'is-up', m.state === 'below' && 'is-dn', m.state === 'current' && 'is-cur', m.state === 'future' && 'is-future')} x={x} y={H - 26 - h} width={bw} height={h} rx="8" style={ordinal(i)}><title>{MONTHS_LONG[i]}: {money(m.actual, sym)} of {money(m.target, sym)}</title></rect><text x={x + bw / 2} y={H - 8} textAnchor="middle" className="tj-goals-bl">{MONTHS[i][0]}</text></g>; })}
        <line x1={pad - 4} x2={W - pad + 4} y1={ty} y2={ty} className="tj-goals-tl"/><text x={W - pad} y={ty - 6} textAnchor="end" className="tj-goals-bl">Target {mode === 'fig' ? money(t.month(Math.min(11, now.getMonth())), sym) : '100%'}</text></svg>
      <div className="tj-goals-leg2"><span className="is-up">■</span> met <span className="is-dn">■</span> below <span>▭</span> this month</div></div>
    <div className="tj-goals-card"><h3>This account</h3><p className="tj-goals-sb">Its targets come only from its goals.</p>
      <div className="tj-goals-acts2 is-three">{[
        ['is-pri', 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z', 'Open goals', allGoals.length ? `${allGoals.length} goal${allGoals.length === 1 ? '' : 's'} linked to ${current.name}` : 'See this account\'s goals', () => allGoals[0] && ui.openInList(allGoals[0]), !allGoals.length],
        pace ? ['', 'M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5', 'Change challenge pace', 'Its level goals are made from the pace', () => ctx.onOpenChallenge && ctx.onOpenChallenge(), !ctx.onOpenChallenge] : ['', 'M12 5v14M5 12h14', 'Add a goal', `A new goal for ${current.name}`, () => ctx.actions.addForAccount(current), ctx.readOnly],
        ['', 'M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6l-8-3Z', 'Loss limits', 'Daily and monthly limits that pause trading on this account', () => setLimitsOpen(true), ctx.readOnly],
      ].map(([cl, d, title, sub, fn, off]) => <button type="button" key={title} className={cx('tj-goals-act2', cl)} disabled={!!off} onClick={fn}><span className="ic"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d}/></svg></span><span><b>{title}</b><small>{sub}</small></span></button>)}</div>
      <p className="tj-goals-note" style={{marginTop: 10}}>Only closed trades count. Deposits and withdrawals stay on the Capital page and never change these numbers.</p></div>
  </div>{limitsSheet}</>;
}

function SummaryCard({ctx, current, s, sym, mode, pick, g, onLimits, goal}) {
  const fig = mode === 'fig', mo = s.ladder[2];
  const base = s.balance > 0 ? s.balance : s.start;
  const v = n => fig ? money(n, sym) : base > 0 ? `${+(n / base * 100).toFixed(2)}%` : '–';
  const monthName = MONTHS_LONG[mo.month];
  return <div className="tj-goals-card tj-goals-hero is-sum">
    <div className="tj-goals-sumtop"><small>{accountLabel(current)} · {String(current.baseCurrency || 'USD').toUpperCase()}</small>
      <div className="tj-goals-sumr"><LimitsPill g={g} now={ctx.now}/><div className="tj-goals-vsw" role="group" aria-label="Show figures or percent">{[['fig', 'Figures'], ['pct', 'Percent']].map(([k, n]) => <button type="button" key={k} className={cx(mode === k && 'is-on')} aria-pressed={mode === k} onClick={() => pick(k)}>{n}</button>)}</div></div></div>
    <div className="tj-goals-sumgrid2">
      <Ring value={mo.pct} size={ctx.phone ? 104 : 130} stroke={ctx.phone ? 11 : 13} label={`${mo.pct}%`}/>
      <div><small>{monthName} target</small>
        <div className="tj-goals-sbig"><b>{v(mo.actual)}</b><span> of {v(mo.target)}</span></div>
        <div className="tj-goals-note">{mo.remaining > 0 ? <>{mo.daysLeft} day{mo.daysLeft === 1 ? '' : 's'} left · about <b>{v(mo.perDay)} a day</b> to hit it</> : 'Target met. Anything extra is a bonus.'}</div>
        {goal && <button type="button" className="tj-gk-from" onClick={() => ctx.ui.openInList(goal)}><i/>From “{goal.title}”</button>}</div>
    </div>
    <LossRoom g={g} sym={sym} now={ctx.now} onEdit={onLimits} readOnly={ctx.readOnly}/></div>;
}
