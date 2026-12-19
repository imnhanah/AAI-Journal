import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {accountPeriodTarget, currentBalance, LEVELS, LEVEL_SHORT, MONTHS, MONTHS_LONG, STARTER_PILLARS, SUGGESTIONS, genericSuggestion, makeIndex, makePct, goalAuto, pendingCarry, labelOf, parseYmd, descendants, kidsOf, newId, planGoals, copyYear, readStore, writeStore, isoWeekOf, isoWeekStart, weeksInYear, monthWeeks, shortDate, ymd, addDays, currencySymbol, replanPlan, rebasePlan, defaultAccountPlan, accountGoals, monthKey, planTargets, avg, parseTarget} from './goalsModel.js';
import {Rail, Icon, SlidePill, PickerSheet, Sheet, Toast, cx, money, useMedia} from './goalsUi.jsx';
import {ListView, TodayView, CalendarView, MapView, ProgressPhone} from './GoalsViews.jsx';
import {Glance, AccountsView} from './GoalsGlance.jsx';
import {GoalSheet, WizardSheet, MonthTargetSheet} from './GoalsSheets.jsx';
import {PlanSheet, AdjustSheet} from './GoalsTargetSheets.jsx';
import {TemplatesSheet} from './GoalsTemplates.jsx';
import {GoalsPlanBar, GoalsPeriodStrip, GoalsListDesk} from './GoalsDesk.jsx';
import {AREA_TEMPLATES} from './goalsTemplates.js';
import {collectSavings} from './goalsSavings.js';
import {collectTradingAccounts, goalsPatch, accountLabel} from './goalsAccounts.js';
import {useGoalsCloud} from './useGoalsCloud.js';
import './goals.css';

const TABS = [['G', 'Glance'], ['A', 'Accounts'], ['D', 'Today'], ['W', 'Week'], ['M', 'Month'], ['Q', 'Quarter'], ['Y', 'Year']];
const VIEWS = [['list', 'List'], ['cal', 'Calendar'], ['map', 'Map']];

export default function GoalsPage({userId, accounts: workspaces = [], readOnly = false, onOpenFinance, onSaveGoals, accountFigures}) {
  const phone = useMedia('(max-width:767px)');
  const now = useMemo(() => new Date(), []);
  const [store, setStore] = useState(() => readStore(userId));
  const syncStatus = useGoalsCloud({userId, store, setStore, readOnly});
  const [lv, setLv] = useState('G'), [view, setView] = useState('list'), [pillar, setPillar] = useState('all');
  const [year, setYear] = useState(now.getFullYear());
  const [per, setPer] = useState({Q: Math.floor(now.getMonth() / 3), M: now.getMonth(), W: isoWeekOf(now).week});
  const [exp, setExp] = useState(() => new Set()), [menu, setMenu] = useState(null), [delAsk, setDelAsk] = useState(null);
  const [cal, setCal] = useState({y: now.getFullYear(), m: now.getMonth()}), [zoom, setZoom] = useState(.8);
  const [adjust, setAdjust] = useState(null);
  const [acct, setAcct] = useState(null), [sheet, setSheet] = useState(null), [form, setForm] = useState(null), [wiz, setWiz] = useState(null), [planFor, setPlanFor] = useState(null);
  const [yearPick, setYearPick] = useState(false), [toast, setToast] = useState(null), [landed, setLanded] = useState(null);
  const undoRef = useRef(null), toastTimer = useRef(null), dirRef = useRef({idx: 0, dir: 1}), firstSave = useRef(true);

  // A plan year other than this one opens on its own first period, not on today's date.
  const yearSeen = useRef(year);
  useEffect(() => {
    if (yearSeen.current === year) return;
    yearSeen.current = year;
    const first = (L, fallback) => { const ps = goals.filter(g => g.y === year && g.L === L).map(g => g.p); return ps.length ? Math.min(...ps) : fallback; };
    const here = year === now.getFullYear();
    const next = here ? {Q: Math.floor(now.getMonth() / 3), M: now.getMonth(), W: isoWeekOf(now).week} : {Q: first('Q', 0), M: first('M', 0), W: first('W', 1)};
    setPer(next); setCal({y: year, m: next.M});
  }, [year]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (firstSave.current) { firstSave.current = false; return; } writeStore(userId, store); }, [store, userId]);
  useEffect(() => () => clearTimeout(toastTimer.current), []);
  const goals = store.goals;
  const pillars = useMemo(() => [...STARTER_PILLARS, ...store.pillars.map(p => ({id: p.id, name: p.name, tone: p.c, symbol: p.sym}))], [store.pillars]);
  const pillarOf = useCallback(id => pillars.find(p => p.id === id) || pillars[0], [pillars]);
  const index = useMemo(() => makeIndex(goals), [goals]);
  const accounts = useMemo(() => collectTradingAccounts(workspaces, accountFigures), [workspaces, accountFigures]);
  const savings = useMemo(() => collectSavings(workspaces), [workspaces]);
  const dayKey = new Date().toDateString();
  // An account with goals in Account Settings starts on them. A plan saved here always wins.
  const curKey = monthKey(now.getFullYear(), now.getMonth());
  const rawPlan = useCallback(a => store.plans[a.id] || (accountGoals(a, year).yearly ? defaultAccountPlan(a, year) : undefined), [store.plans, year]);
  const plans = useMemo(() => {
    const out = {}; accounts.forEach(a => { if (accountGoals(a, year).yearly) out[a.id] = defaultAccountPlan(a, year); });
    const all = {...out, ...store.plans};
    // this month's target is whatever Account Settings holds right now
    accounts.forEach(a => { const p = all[a.id], gm = accountGoals(a, year).monthly, pending = p?.mt?.[curKey] != null && p?.ms?.[curKey] !== p.mt[curKey]; if (p && !pending && year === now.getFullYear() && gm?.amount > 0) all[a.id] = {...p, mt: {...(p.mt || {}), [curKey]: +gm.amount.toFixed(2)}}; });
    return all;
  }, [accounts, store.plans, year, curKey, now]);
  // Each account's own target for a goal's period: its plan, overridden by goals linked to that account alone.
  const targetFor = useCallback((a, goal, excludeId = null) => accountPeriodTarget(plans[a.id], a, goal, store.goals, excludeId), [plans, store.goals]);
  const carry = useMemo(() => ({goals: store.goals, now: new Date(), targetFor}), [store.goals, targetFor, dayKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const pct = useMemo(() => makePct(index, accounts, savings, carry), [index, accounts, savings, carry]);
  // One answer per goal per data change: every view asks for the same goals many times while rendering.
  const autoOf = useMemo(() => { const seen = new WeakMap(); return g => { if (!g || typeof g !== 'object') return goalAuto(g, accounts, savings, carry); if (!seen.has(g)) seen.set(g, goalAuto(g, accounts, savings, carry)); return seen.get(g); }; }, [accounts, savings, carry]);
  // Targets set here reach Account Settings: the month's target when its month is the current one, and the yearly target on save.
  const syncing = useRef(new Set());
  const pushToSettings = useCallback(async (a, amounts) => {
    if (!onSaveGoals || readOnly) return {skipped: true};
    const patch = goalsPatch(a, amounts);
    if (!Object.keys(patch).length) return {skipped: true};
    return (await onSaveGoals(a.workspaceId, a.balanceId || null, patch)) || {};
  }, [onSaveGoals, readOnly]);
  useEffect(() => {
    if (!onSaveGoals || readOnly) return;
    accounts.forEach(a => {
      const p = store.plans[a.id], want = p?.mt?.[curKey];
      if (want == null || p?.ms?.[curKey] === want) return;
      const token = `${a.id}:${curKey}:${want}`;
      if (syncing.current.has(token)) return;
      syncing.current.add(token);
      pushToSettings(a, {monthly: want}).then(r => {
        if (r?.error) { syncing.current.delete(token); return; }
        setStore(s => s.plans[a.id] ? {...s, plans: {...s.plans, [a.id]: {...s.plans[a.id], ms: {...(s.plans[a.id].ms || {}), [curKey]: want}}}} : s);
      });
    });
  }, [accounts, store.plans, curKey, onSaveGoals, readOnly, pushToSettings]);
  const yearOptions = useMemo(() => { const ys = new Set([now.getFullYear(), now.getFullYear() + 1, year]); goals.forEach(g => ys.add(g.y)); return [...ys].sort(); }, [goals, year, now]);

  const say = useCallback((text, undo, ms) => { setToast({text, undo}); clearTimeout(toastTimer.current); toastTimer.current = setTimeout(() => { setToast(null); undoRef.current = null; }, ms || (undo ? 6000 : 2800)); }, []);

  // Tell her when goals could not reach her account, and when they are back; stay quiet otherwise.
  const lastSync = useRef(syncStatus);
  useEffect(() => {
    const prev = lastSync.current; lastSync.current = syncStatus;
    if (prev === syncStatus) return;
    if (syncStatus === 'offline') say("Couldn't reach your account. Your goals are saved on this device and will sync when you're back online.", null, 7000);
    else if (syncStatus === 'backup-error') say('Cloud sync stopped. Your goals are safe on this device.', null, 7000);
    else if (syncStatus === 'paused') say('Cloud saving is paused. Your goals are saved on this device.', null, 7000);
    else if (syncStatus === 'synced' && (prev === 'offline' || prev === 'backup-error' || prev === 'paused')) say('Back online. Your goals are saved to your account.', null, 4000);
    else if (syncStatus === 'synced' && prev === 'saving') say('Saved to your account.', null, 2200);
  }, [syncStatus, say]);
  const mutate = useCallback(fn => { if (!readOnly) setStore(s => ({...s, ...fn(s)})); }, [readOnly]);
  const setGoals = useCallback(fn => mutate(s => ({goals: fn(s.goals)})), [mutate]);

  const newForm = useCallback((o = {}) => {
    const L = o.L || (LEVELS.includes(lv) ? lv : 'M');
    return {edit: null, pillar: pillar === 'all' ? pillars[0].id : pillar, L, p: L === 'Q' ? per.Q : L === 'M' ? per.M : L === 'W' ? per.W : 0, day: 'today', par: '', title: '', note: '', type: 'Task', tg: 'Percent', tgv: '', cu: '₵', accs: [], sav: '', sm: 'bal', cf: '', own: 0, confirmDelete: false, ...o};
  }, [lv, pillar, pillars, per]);
  const ctxCount = id => { const g = index.byId.get(id); return g ? descendants(index, g).length : 0; };

  const editActions = {
    create: () => { setForm(newForm()); setSheet('goal'); },
    task: () => { setForm(newForm({L: 'D', day: 'today', step0: 1})); setSheet('goal'); },
    newArea: () => { setForm(newForm({newPillar: true})); setSheet('goal'); },
    addUnder: g => {
      const L = {Y: 'Q', Q: 'M', M: 'W', W: 'D'}[g.L];
      const inQuarter = per.M >= g.p * 3 && per.M < g.p * 3 + 3 ? per.M : g.p * 3;
      const weekOfMonth = isoWeekOf(now).week && now.getMonth() === g.p && now.getFullYear() === g.y ? isoWeekOf(now).week : isoWeekOf(new Date(g.y, g.p, Math.min(7, 4))).week;
      const p = L === 'Q' ? per.Q : L === 'M' ? inQuarter : L === 'W' ? (g.L === 'M' ? weekOfMonth : per.W) : 0;
      setForm(newForm({pillar: g.pillar, L, par: g.id, p})); setSheet('goal'); setMenu(null);
    },
    edit: g => { setForm(newForm({edit: g.id, pillar: g.pillar, L: g.L, p: g.p, par: g.par || '', title: g.title, note: g.note || '', type: g.type || 'Task', tg: g.tg || 'Percent', tgv: g.tgv || '', cu: g.cu || '₵', accs: g.accs || [], cf: g.cf || '', sav: g.sav || '', sm: g.sm || 'bal', own: g.own || 0})); setSheet('goal'); setMenu(null); },
    templates: () => setSheet('tpl'),
    wizard: () => { const id = pillar === 'all' ? pillars[0].id : pillar; setWiz(wizFor(id)); setSheet('wiz'); },
    wizardPillar: id => setWiz(w => ({...wizFor(id), step: w?.step || 0})),
    addPillar: data => { const id = `p${Date.now().toString(36)}`; mutate(s => ({pillars: [...s.pillars, {id, name: data.name, c: data.c, sym: data.sym}]})); say(`${data.name} area created. Pick a level and add its first goal.`); return id; },
    tick: g => { setGoals(list => list.map(x => x.id === g.id ? {...x, own: pct(g) >= 100 ? 0 : 100} : x)); },
    next: g => {
      if (g.L === 'D') { const d = ymd(addDays(parseYmd(g.date) || now, 1)); setGoals(list => list.map(x => x.id === g.id ? {...x, date: d} : x)); say(`Moved “${g.title}” to tomorrow.`); return; }
      const last = {Q: 3, M: 11, W: weeksInYear(g.y)}[g.L];
      if (last == null || g.p >= last) { say(`“${g.title}” is in the last period of ${g.y}. Add next year to move it there.`); return; }
      const name = g.L === 'Q' ? `Q${g.p + 2}` : g.L === 'M' ? MONTHS_LONG[g.p + 1] : `week ${g.p + 1}`;
      setGoals(list => list.map(x => x.id === g.id ? {...x, p: g.p + 1} : x)); setLanded(g.id); setTimeout(() => setLanded(null), 900); say(`Moved “${g.title}” to ${name}.`, () => setGoals(list => list.map(x => x.id === g.id ? {...x, p: g.p} : x)));
    },
    carry: (item, yes) => { setGoals(list => list.map(x => x.id === item.goal.id ? {...x, cfd: yes ? 'carried' : 'left'} : x)); setCarried(yes ? {id: item.goal.id, amt: item.amt, early: item.early, title: item.next.title, to: labelOf(item.next, now), goal: item.goal, sym: item.sym} : null); },
    wait: item => { setGoals(list => list.map(x => x.id === item.goal.id ? {...x, cfw: true} : x)); setCarried({id: item.goal.id, wait: true, to: labelOf(item.next, now)}); },
    uncarry: id => { setGoals(list => list.map(x => x.id === id ? {...x, cfd: undefined, cfw: undefined} : x)); setCarried(null); },
    move: (g, p, name) => { setGoals(list => list.map(x => x.id === g.id ? {...x, p} : x)); setLanded(g.id); setTimeout(() => setLanded(null), 900); say(`Moved “${g.title}” to ${name}.`); },
    remove: g => { const gone = [g, ...descendants(index, g)]; undoRef.current = gone; setGoals(list => list.filter(x => !gone.includes(x))); setMenu(null); setDelAsk(null); say(`Deleted “${g.title}”${gone.length > 1 ? ` and ${gone.length - 1} goals under it` : ''}.`, true); },
    editPlan: a => { setPlanFor(a); setSheet('plan'); },
    // Loss limits are the account's own guardrails: saved through the same Account Settings save as goals.
    saveLimits: async (a, patch) => { if (!onSaveGoals) return {error: 'Saving is not available here.'}; const r = (await onSaveGoals(a.workspaceId, a.balanceId || null, patch)) || {}; if (!r.error) say(`Loss limits saved for ${accountLabel(a)}.`); return r; },
    editMonth: a => { setPlanFor(a); setSheet('month'); },
    keepMonth: a => { const v = +planTargets(plans[a.id], a, now.getFullYear()).month(now.getMonth()).toFixed(2); mutate(s => ({plans: {...s.plans, [a.id]: {...rawPlan(a), mt: {...(s.plans[a.id]?.mt || {}), [curKey]: v}, ms: {...(s.plans[a.id]?.ms || {}), [curKey]: v}, fromSettings: undefined}}})); },
    // Re-plan and Re-base ask first (AdjustSheet shows what changes), then apply with Undo.
    replan: a => setAdjust({kind: 'replan', account: a, open: true}),
    rebase: a => setAdjust({kind: 'rebase', account: a, open: true}),
  };
  const actions = Object.fromEntries(Object.entries(editActions).map(([key, action]) => [key, (...args) => readOnly ? undefined : action(...args)]));
  useEffect(() => { if (readOnly) { setSheet(null); setForm(null); setWiz(null); setMenu(null); setDelAsk(null); } }, [readOnly]);
  function wizFor(id) { const z = SUGGESTIONS[id] || genericSuggestion(); return {step: 0, pillar: id, ann: z.ann, q: [...z.q], m: z.m, w: z.w, d: z.d}; }

  const save = () => { if (readOnly) return;
    const f = form, title = f.title.trim(); if (!title) return;
    if (f.edit) {
      setGoals(list => list.map(g => g.id === f.edit ? {...g, title, note: f.note, par: f.par || undefined, type: f.type, tg: f.tg, tgv: f.tgv, cu: f.cu, accs: f.accs.length ? f.accs : undefined, cf: f.cf && f.tg === 'Amount' && f.accs.length ? f.cf : undefined, sav: f.sav || undefined, sm: f.sav ? f.sm : undefined, own: f.own} : g));
      setSheet(null); say(`Saved changes to “${title}”.`); return;
    }
    const date = f.L === 'D' ? ymd(addDays(now, f.day === 'tomorrow' ? 1 : 0)) : undefined;
    const goal = {id: newId(), y: year, pillar: f.pillar, L: f.L, p: f.L === 'D' ? 0 : f.L === 'Y' ? 0 : f.p, date, title, note: f.note, own: 0, par: f.par || undefined, type: f.type, tg: f.tg, tgv: f.tgv, cu: f.cu, accs: f.accs.length ? f.accs : undefined, cf: f.cf && f.tg === 'Amount' && f.accs.length ? f.cf : undefined, sav: f.sav || undefined, sm: f.sav ? f.sm : undefined};
    setGoals(list => [...list, goal]);
    setSheet(null); setLv(f.L === 'D' ? 'D' : f.L); setView('list'); setPillar(f.pillar);
    if (f.L !== 'D' && f.L !== 'Y') setPer(p => ({...p, [f.L]: goal.p}));
    if (f.par) setExp(e => new Set(e).add(f.par));
    say(`Goal added under ${pillarOf(f.pillar).name}.`);
  };
  const applyTemplates = picks => { if (readOnly) return;
    if (!picks.length) return;
    const known = [...pillars], fresh = [], made = [];
    picks.forEach(pk => {
      const area = AREA_TEMPLATES.find(a => a.id === pk.areaId), t = area.tpls[pk.tpl] || area.tpls[0], e = pk.edits || {};
      let target = known.find(p => p.id === area.id) || known.find(p => p.name.toLowerCase() === area.name.toLowerCase());
      if (!target) { target = {id: area.id, name: area.name, tone: area.tone, symbol: area.sym}; known.push(target); fresh.push({id: area.id, name: area.name, c: area.tone, sym: area.sym}); }
      const text = (v, d) => (String(v ?? d).trim() || d);
      const plan = planGoals({pillar: target.id, year, today: now, ann: text(e.y, t.y), q: t.q, m: text(e.m, t.m), w: text(e.w, t.w), d: text(e.d, t.d)});
      if (pk.sav) plan[0] = {...plan[0], type: 'Number', sav: pk.sav, sm: 'bal'};
      made.push(...plan);
    });
    mutate(s => ({pillars: [...s.pillars, ...fresh.filter(f => !s.pillars.some(p => p.id === f.id))], goals: [...s.goals, ...made]}));
    setSheet(null); setView('list'); setPillar('all'); go('G');
    say(`${picks.length} plan${picks.length > 1 ? 's' : ''} created${fresh.length ? `, with ${fresh.length} new area${fresh.length > 1 ? 's' : ''}` : ''}.`);
  };
  const createPlan = () => { if (readOnly) return;
    const made = planGoals({pillar: wiz.pillar, year, today: now, ann: wiz.ann.trim(), q: wiz.q.map(x => x.trim()), m: wiz.m.trim(), w: wiz.w.trim(), d: wiz.d.trim()});
    setGoals(list => [...list, ...made]);
    setSheet(null); setLv('Y'); setView('list'); setPillar(wiz.pillar);
    setExp(e => { const n = new Set(e); made.filter(g => g.L === 'Y' || g.L === 'Q' && g.p === Math.floor(now.getMonth() / 3)).forEach(g => n.add(g.id)); return n; });
    say('Plan created: 1 annual, 4 quarterly, 1 monthly, 1 weekly and 1 daily goal.');
  };
  const addNextYear = () => { if (readOnly) return;
    if (goals.some(g => g.y === year + 1)) { setYear(year + 1); return; }
    const copies = copyYear(goals, year, year + 1);
    if (!copies.length) { say('Add some goals to this year first.'); return; }
    setGoals(list => [...list, ...copies]); setYear(year + 1); say(`${year + 1} plan created from ${year}. Progress starts on 1 January.`);
  };
  // Plan years on desktop: hide a year out of the bar, bring it back, or delete it for good (typed confirm, undo right after).
  const thisYear = now.getFullYear();
  const hiddenYears = store.hiddenYears || [];
  const setHidden = list => mutate(() => { const ys = [...new Set(list)].sort(); return {hiddenYears: ys.length ? ys : undefined}; });
  const hideYear = y => { if (readOnly || y === thisYear) return; setHidden([...hiddenYears, y]); if (year === y) setYear(thisYear); say(`${y} is hidden. Find it under Hidden in the plan bar.`); };
  const unhideYear = y => { if (readOnly) return; setHidden(hiddenYears.filter(x => x !== y)); say(`${y} is back in the plan bar.`); };
  const deleteYear = y => { if (readOnly || y === thisYear) return;
    const gone = goals.filter(g => g.y === y);
    setHidden(hiddenYears.filter(x => x !== y));
    if (year === y) setYear(thisYear);
    if (!gone.length) { say(`${y} removed.`); return; }
    undoRef.current = gone; setGoals(list => list.filter(g => g.y !== y));
    say(`Deleted ${y} and its ${gone.length} ${gone.length === 1 ? 'goal' : 'goals'}.`, true, 9000);
  };
  const deskYears = [...new Set([...yearOptions.filter(y => y !== thisYear + 1 || goals.some(g => g.y === y) || y === year)])].sort();
  const nextDeskYear = Math.max(thisYear, ...deskYears) + 1;
  const addDeskYear = () => { if (readOnly) return;
    const from = nextDeskYear - 1, copies = copyYear(goals, from, nextDeskYear);
    setHidden(hiddenYears.filter(x => x !== nextDeskYear));
    if (copies.length) { setGoals(list => [...list, ...copies]); say(`${nextDeskYear} plan created from ${from}. Progress starts on 1 January.`); }
    else say(`${nextDeskYear} added. Use New goal to start its plan.`);
    setYear(nextDeskYear);
  };
  const yearStats = y => {
    const list = goals.filter(g => g.y === y && g.L !== 'D'), top = list.filter(g => g.L === 'Y');
    const p = list.length ? avg((top.length ? top : list).map(pct)) : 0;
    if (!list.length) return {pct: 0, text: 'Not planned'};
    return {pct: p, text: y < thisYear ? `Closed · ${p}%` : `${list.length} ${list.length === 1 ? 'goal' : 'goals'} · ${p}%`};
  };
  const undo = () => { if (readOnly) return; const back = undoRef.current; if (typeof back === 'function') { back(); undoRef.current = null; } else if (back) { setGoals(list => [...list, ...back]); undoRef.current = null; } setToast(null); clearTimeout(toastTimer.current); };
  const applyAdjust = (a, kind) => {
    if (readOnly) return;
    const before = store.plans[a.id], plan = plans[a.id] || defaultAccountPlan(a, year), sym = currencySymbol(a.baseCurrency);
    if (kind === 'replan') {
      const r = replanPlan(plan, a, year, now);
      mutate(s => ({plans: {...s.plans, [a.id]: r.plan}}));
      say(`Re-planned: ${money(r.left, sym)} left, ${money(r.value, sym)} a month over ${r.monthsLeft} month${r.monthsLeft === 1 ? '' : 's'}.`, true);
    } else {
      mutate(s => ({plans: {...s.plans, [a.id]: rebasePlan(plan, a, now)}}));
      say(`Re-based on today’s balance of ${money(currentBalance(a), sym)}.`, true);
    }
    undoRef.current = () => mutate(s => { const next = {...s.plans}; if (before === undefined) delete next[a.id]; else next[a.id] = before; return {plans: next}; });
    setAdjust(x => x && {...x, open: false});
  };

  const ui = {per, exp, menu, delAsk, cal, zoom, acct: acct || accounts[0]?.id, setMenu, setDelAsk, setZoom, setAcct,
    setWeek: w => setPer(q => ({...q, W: w})),
    openInList: g => {
      const t = g.L === 'D' ? index.byId.get(g.par) : g; if (!t) return;
      const L = t.L; if (L !== 'Y') setPer(q => ({...q, [L]: t.p}));
      setView('list'); go(L); setExp(e => new Set(e).add(t.id));
      setTimeout(() => { const el = document.querySelector(`[data-gid="${g.id}"]`) || document.querySelector(`[data-gid="${t.id}"]`); el?.scrollIntoView({behavior: 'smooth', block: 'center'}); el?.classList.add('is-flash'); setTimeout(() => el?.classList.remove('is-flash'), 1600); }, 450);
    },
    toggle: id => setExp(e => { const n = new Set(e); n.has(id) ? n.delete(id) : n.add(id); return n; }),
    stepCal: d => setCal(c => { const t = new Date(c.y, c.m + d, 1); return {y: t.getFullYear(), m: t.getMonth()}; })};
  const clearAccountGoal = useCallback(async (a, which) => {
    const patch = {[`${which}GoalPct`]: 0, ...(a.balanceId ? {} : {[`${which}GoalAmount`]: 0, [`${which}GoalSource`]: 'pct'})};
    const r = onSaveGoals && !readOnly ? await onSaveGoals(a.workspaceId, a.balanceId || null, patch) : {error: 'read-only'};
    say(r?.error ? `Could not clear the ${which} goal.` : `Cleared the ${which} goal.`);
  }, [onSaveGoals, readOnly, say]);
  const ctx = {targetFor, workspaces, accountFigures, clearAccountGoal, readOnly, goals, index, pct, autoOf, savings, onOpenFinance, pillars, pillarOf, year, now, accounts, plans, fromSettings: id => !store.plans[id] && !!plans[id], monthConfirmed: id => store.plans[id]?.mt?.[curKey] != null, phone, pillar, ui, actions, landed, countUnder: ctxCount};

  const go = key => { const idx = TABS.findIndex(t => t[0] === key); dirRef.current = {idx, dir: idx >= dirRef.current.idx ? 1 : -1}; setLv(key); setMenu(null); setDelAsk(null); };
  const showBar = LEVELS.includes(lv);
  const showView = ['Y', 'Q', 'M', 'W'].includes(lv);
  const [carried, setCarried] = useState(null);
  const pend = useMemo(() => pendingCarry(goals, accounts, now).map(it => ({...it, sym: currencySymbol(accounts.find(a => it.goal.accs.includes(a.id) || it.goal.accs.includes(a.workspaceId))?.baseCurrency)})), [goals, accounts, now]);
  const stats = useMemo(() => {
    const plan = goals.filter(g => g.y === year), yearly = plan.filter(g => g.L === 'Y');
    const todayTasks = goals.filter(g => g.L === 'D' && g.date === ymd(now)), wk = isoWeekOf(now);
    const weekGoals = plan.filter(g => g.L === 'W' && g.p === wk.week);
    const closed = plan.filter(g => g.L !== 'D' && pct(g) >= 100).length, total = plan.filter(g => g.L !== 'D').length;
    return {health: avg(yearly.map(pct)), total, open: todayTasks.filter(g => pct(g) < 100).length, weekOpen: weekGoals.filter(g => pct(g) < 100).length + todayTasks.filter(g => pct(g) < 100).length, closed};
  }, [goals, pct, year, now]);

  const perChips = () => {
    if (!phone && view === 'list' && showView) return <GoalsPeriodStrip ctx={ctx} level={lv} per={per} setPer={setPer}/>;
    let items = [];
    if (lv === 'Q') items = [0, 1, 2, 3].map(q => [q, `Q${q + 1} · ${MONTHS[q * 3]}–${MONTHS[q * 3 + 2]}`]);
    if (lv === 'M') items = MONTHS.map((n, i) => [i, n]);
    if (lv === 'W') {
      if (view === 'cal' || view === 'map') return null;
      const m = addDays(isoWeekStart(year, per.W), 3).getMonth();
      return <Rail className="tj-goals-chips is-per is-weeks">{monthWeeks(year, m).map(v => <button type="button" key={v} className={cx('tj-goals-chip', per.W === v && 'is-on')} onClick={() => setPer(p => ({...p, W: v}))}>{`Wk ${v}`}<small>{shortDate(isoWeekStart(year, v))}–{shortDate(addDays(isoWeekStart(year, v), 6))}</small></button>)}</Rail>;
    }
    if (!items.length || view === 'cal' || view === 'map') return null;
    return <Rail className="tj-goals-chips is-per">{items.map(([v, label]) => <button type="button" key={v} className={cx('tj-goals-chip', per[lv] === v && 'is-on')} onClick={() => setPer(p => ({...p, [lv]: v}))}>{label}</button>)}</Rail>;
  };
  const content = lv === 'G' ? <Glance ctx={ctx}/> : lv === 'A' ? (phone ? <ProgressPhone ctx={ctx}><AccountsView ctx={ctx}/></ProgressPhone> : <AccountsView ctx={ctx}/>) : lv === 'D' ? <TodayView ctx={ctx}/>
    : view === 'cal' ? <CalendarView ctx={ctx}/> : view === 'map' ? <MapView ctx={ctx}/> : phone ? <ListView ctx={ctx} level={lv}/> : <GoalsListDesk ctx={ctx} level={lv}/>;
  const pageKey = [lv, view, pillar, lv === 'Q' || lv === 'M' || lv === 'W' ? per[lv] : '', year, acct || ''].join('|');

  return <div className={cx('tj-goals', phone ? 'is-phone' : 'is-desk')} data-readonly={readOnly || undefined} style={{'--sx': `${dirRef.current.dir * 30}px`}}>
    {readOnly && <div className="tj-goals-readonly" role="status">Goals are read-only. Your saved goals remain available.</div>}
    {!phone && <GoalsPlanBar years={deskYears} year={year} current={thisYear} hidden={hiddenYears} statsOf={yearStats} onPick={setYear} onHide={hideYear} onUnhide={unhideYear} onDelete={deleteYear} onAddYear={addDeskYear} nextYear={nextDeskYear} actions={actions} readOnly={readOnly}/>}
    {!phone && hiddenYears.includes(year) && <div className="tj-gx-hidbar" role="status"><span>You're {year < thisYear ? 'looking back at' : 'viewing'} <b>{year}</b>, a hidden year.</span><button type="button" disabled={readOnly} onClick={() => unhideYear(year)}>Unhide</button><button type="button" className="is-primary" onClick={() => setYear(thisYear)}>Back to {thisYear}</button></div>}
    {phone && <div className={cx('tj-goals-year', (lv === 'D' || lv === 'A' || view === 'cal') && 'is-hidden')}>
      <label>Plan year</label>
      <button type="button" className="tj-goals-btn tj-goals-ypk" onClick={() => setYearPick(true)}>{year} <Icon.ChevronRight size={14}/></button>
      <button type="button" className="tj-goals-btn tj-goals-yadd" disabled={readOnly} onClick={addNextYear}><Icon.Plus size={15}/> {phone ? 'Next year' : 'Add next year'}</button>
      {!phone && <button type="button" className="tj-goals-btn" disabled={readOnly} onClick={actions.wizard}>✦ Build a plan</button>}
      {!phone && <button type="button" className="tj-goals-btn" disabled={readOnly} onClick={actions.templates}>▦ Templates</button>}
      {!phone && <button type="button" className="tj-goals-btn is-primary tj-goals-new" disabled={readOnly} onClick={actions.create}><Icon.Plus size={16}/> New goal</button>}
    </div>}
    {!readOnly && (carried ? <div className="tj-goals-carry is-done" role="status"><i>✓</i><div>{carried.wait ? <><b>Okay, I will ask again when the period ends</b><small>Nothing moves until it is final.</small></> : <><b>{money(carried.amt, carried.sym)} {carried.early ? 'will carry' : 'carried'} into {carried.to}</b><small>{carried.early ? 'If you trade more before it ends, the amount shrinks to what is really left.' : `${carried.title} now needs it on top of its own target, spread over its weeks.`}</small></>}</div><button type="button" className="tj-goals-btn" onClick={() => actions.uncarry(carried.id)}>Undo</button></div>
      : pend[0] && <div className="tj-goals-carry" role="status"><i>!</i><div><b>{pend[0].early ? `On track to finish ${money(pend[0].amt, pend[0].sym)} short` : `${labelOf(pend[0].goal, now)} finished ${money(pend[0].amt, pend[0].sym)} short`}</b><small>{pend[0].goal.title} · made {money(Math.max(0, pend[0].actual), pend[0].sym)} of {money(pend[0].target, pend[0].sym)}{pend[0].early ? ` · ${pend[0].days + 1} day${pend[0].days ? 's' : ''} left` : ''}</small></div><span className="tj-goals-carrybtns"><button type="button" className="tj-goals-btn is-primary" onClick={() => actions.carry(pend[0], true)}>Carry {money(pend[0].amt, pend[0].sym)} into {labelOf(pend[0].next, now)}{pend[0].early ? ' now' : ''}</button>{pend[0].early && <button type="button" className="tj-goals-btn" onClick={() => actions.wait(pend[0])}>Wait to the end</button>}<button type="button" className="tj-goals-btn" onClick={() => actions.carry(pend[0], false)}>Leave it</button></span></div>)}
    {phone && (() => { const sec = lv === 'D' ? 'today' : lv === 'A' ? 'progress' : view === 'cal' ? 'review' : 'goals';
      const items = [['today', 'Today', () => go('D')], ['goals', 'Goals', () => { if (view === 'cal') setView('list'); if (!['Y', 'Q', 'M', 'W'].includes(lv)) go('Y'); }], ['review', 'Review', () => { setView('cal'); if (!['Y', 'Q', 'M', 'W'].includes(lv)) go('M'); }], ['progress', 'Progress', () => go('A')]];
      return <nav className="tj-gph-tabs" aria-label="Goals sections">{items.map(([k, n, f]) => <button type="button" key={k} className={cx(sec === k && 'is-on')} aria-current={sec === k ? 'page' : undefined} onClick={f}>{n}</button>)}<i style={{'--i': items.findIndex(x => x[0] === sec)}}/></nav>; })()}
    <div className="tj-goals-strip">
      <div className="tj-goals-st"><small>Plan health</small><b>{stats.health}%</b><span>{stats.total} connected goals</span></div>
      <div className="tj-goals-st"><small>Levels</small><b>5</b><span>Annual down to daily</span></div>
      <div className="tj-goals-st"><small>Daily tasks</small><b>{stats.open}</b><span>Still to complete today</span></div>
      <div className="tj-goals-st"><small>This week</small><b>{stats.weekOpen}</b><span>Open actions · {stats.closed} of {stats.total} closed</span></div>
    </div>
    {!phone && <SlidePill activeKey={lv} className="tj-goals-lv" label="Goals views">{(phone ? TABS.filter(t => ['Y', 'Q', 'M', 'W'].includes(t[0])) : TABS).map(([k, n]) => <button type="button" role="tab" key={k} aria-selected={lv === k} onClick={() => go(k)}>{n}{k !== 'G' && k !== 'A' && <em>{goals.filter(g => g.y === year && g.L === k).length}</em>}</button>)}</SlidePill>}
    {showBar && <div className="tj-goals-row2">
      <Rail className="tj-goals-chips"><button type="button" className={cx('tj-goals-chip', pillar === 'all' && 'is-on')} style={{'--c': 'var(--tj-accent)'}} onClick={() => setPillar('all')}><i/>All areas</button>
        {pillars.map(p => <button type="button" key={p.id} className={cx('tj-goals-chip', pillar === p.id && 'is-on')} style={{'--c': p.tone}} onClick={() => setPillar(p.id)}><i/>{p.symbol ? `${p.symbol} ` : ''}{p.name}</button>)}</Rail>
      {showView && !(phone && view === 'cal') && <SlidePill activeKey={view} className="tj-goals-vw" label="Layout">{(phone ? VIEWS.filter(x => x[0] !== 'cal') : VIEWS).map(([k, n]) => <button type="button" key={k} aria-pressed={view === k} onClick={() => { setView(k); }}>{n}</button>)}</SlidePill>}
    </div>}
    {showBar && perChips()}
    <div className="tj-goals-pgc" key={pageKey}>{content}</div>
    {phone && <button type="button" className="tj-goals-fab is-round" aria-label="Add" disabled={readOnly} onClick={() => setSheet('add')}><Icon.Plus size={24}/></button>}
    {phone && <Sheet open={sheet === 'add'} onClose={() => setSheet(null)} title="Add">{(() => { const pick = f => () => { setSheet(null); setTimeout(f, 260); };
      return <div className="tj-gadd">{[['goal', 'New goal', 'Area, period and target, step by step', actions.create], ['task', 'Task for today', 'A quick task for today', actions.task], ['tpl', 'From a template', 'A full plan for one area or all of them', actions.templates], ['wiz', 'Build a plan', 'From the year down to today', actions.wizard], ['area', 'New area', 'Add your own area with its own colour', actions.newArea]].map(([k, t, d, f], i) => <button type="button" key={k} className={`tj-gadd-it is-${k}`} style={{'--i': i}} onClick={pick(f)}><i/><span><b>{t}</b><small>{d}</small></span><em>›</em></button>)}</div>; })()}</Sheet>}
    <GoalSheet ctx={{...ctx, countUnder: ctxCount}} form={form || newForm()} setForm={setForm} open={sheet === 'goal'} onClose={() => setSheet(null)} onSave={save} onDelete={() => { const g = index.byId.get(form.edit); setSheet(null); if (g) actions.remove(g); }}/>
    <TemplatesSheet ctx={ctx} open={sheet === 'tpl'} onClose={() => setSheet(null)} onCreate={applyTemplates}/>
    {wiz && <WizardSheet ctx={ctx} wiz={wiz} setWiz={setWiz} open={sheet === 'wiz'} onClose={() => setSheet(null)} onCreate={createPlan}/>}
    <PlanSheet ctx={ctx} account={planFor} open={sheet === 'plan'} onClose={() => setSheet(null)} onSave={(a, {mt: _mt, ms: _ms, ...plan}) => { if (readOnly) return; mutate(s => ({plans: {...s.plans, [a.id]: {...(rawPlan(a) || {}), ...plan, fromSettings: undefined}}})); setSheet(null); say(`Targets saved for ${accountLabel(a)}.`); if (year === now.getFullYear()) pushToSettings(a, {yearly: planTargets(plan, a, year).yearly}).then(r => r?.error && say('Saved here, but the account goal could not be updated.')); }}/>
    <AdjustSheet ctx={ctx} adjust={adjust} onClose={() => setAdjust(x => x && {...x, open: false})} onConfirm={applyAdjust}/>
    <MonthTargetSheet ctx={ctx} account={planFor} open={sheet === 'month'} onClose={() => setSheet(null)} onSave={(a, m, amount) => { if (readOnly) return; mutate(s => ({plans: {...s.plans, [a.id]: {...rawPlan(a), mt: {...(rawPlan(a)?.mt || {}), [monthKey(year, m)]: amount}, fromSettings: undefined}}})); setSheet(null); say(`${MONTHS_LONG[m]} target saved for ${accountLabel(a)}.`); }}/>
    <PickerSheet open={yearPick} title="Plan year" options={yearOptions.map(y => ({value: y, label: String(y), sub: y === now.getFullYear() ? 'This year' : goals.some(g => g.y === y) ? 'Has a plan' : 'Empty'}))} value={year} onClose={() => setYearPick(false)} onPick={y => { setYear(y); setYearPick(false); }}/>
    <Toast toast={toast} onUndo={undo}/>
  </div>;
}
