import ChallengePaceFields from './ChallengePaceFields.jsx';
import { ChallengeModeIcon } from './ChallengeTag.jsx';
import { useEffect, useMemo, useRef, useState } from 'react';
import ChallengeControls, { ChallengePausedBanner } from './ChallengeControls.jsx';
import { createPortal } from 'react-dom';
import { AlertTriangle, ArrowDownToLine, ArrowRight, BookOpen, Check, Flag, Info, LayoutGrid, List, Lock, Minus, Plus, Settings, ShieldCheck, Star, Target, Trash2, Undo2, Wallet, X } from 'lucide-react';
import { buildChallengePlan, challengeModeActivationRule, challengeRewardRange, defaultChallengeReward, maxFundedChallengeLevel, snapChallengeReward } from './challengeModel.js';
import { ADAPTIVE_STEP_BACK_RULES, normaliseAdaptiveStepBack } from './challengeRules.js';
import { challengeVisual } from './DesktopChallenge.jsx';
import { projectedFinishGap } from './challengeDisplay.js';
import ChallengeStartDesk from './ChallengeStartDesk.jsx';
import { simulateChallengeOutcome } from './challengeSimulate.js';
import { CHALLENGE_ALERTS, challengeAlertFor, readAlertPrefs, readSeen, writeAlertPrefs, writeSeen } from './challengeAlerts.js';
import './challengeDeskV3.css';

// Desktop Challenge v3: one card per challenge with four views (Overview, Level list, Rules, Settings)
// and the challenge alerts. Built from the same view props as the phone layout; every number comes
// from the lifecycle/automation code. Prefix: cx3-.
const VIEWS = [['overview', 'Overview', LayoutGrid], ['list', 'Level list', List], ['rules', 'Rules', BookOpen], ['settings', 'Settings', Settings]];
const STATUS = [['', 'not', 'Not started'], ['In progress', 'progress', 'In progress'], ['Pass', 'passed', 'Passed'], ['Step back', 'step', 'Step back']];
const LABEL = { not: 'Ahead', progress: 'In progress', passed: 'Passed', step: 'Stepped back', funded: 'Funded' };
const MODES = {
  risk: ['Fixed risk ladder', 'Loss Limit', 'Each level has a set risk and lot size. One loss bigger than 40% of the level’s risk steps you back a level.'],
  streak: ['Fixed risk ladder', 'Loss Streak', 'Each level has a set risk and lot size. Two losses on the same level step you back a level.'],
  adaptive: ['Sized from your balance', 'Adaptive Risk', 'Each level is sized from your real balance, so risk grows and shrinks with your account. You choose what steps you back.'],
};
const STEP_BACK = { one: ['One loss', 'Any loss steps back'], two: ['Two losses', 'The second loss steps back'], net: ['Net loss', 'Wins and losses add up'] };
const LENGTHS = [10, 15, 20, 30];
const r1 = (value) => Math.round(value * 10) / 10;
const cents = (value) => Math.round(value * 100) / 100;
const portal = (node) => createPortal(node, document.querySelector('.tj-root') || document.body);

function Ring({ value, total, size = 132 }) {
  const stroke = 10, r = (size - stroke) / 2, length = 2 * Math.PI * r, share = total ? Math.min(1, value / total) : 0;
  return <div className="cx3-ring" style={{ width: size, height: size }} role="img" aria-label={`${Math.round(share * 100)}% of the journey, ${value} of ${total} levels`}>
    <svg width={size} height={size} aria-hidden="true"><circle className="tr" cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke}/><circle className="vl" cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} strokeDasharray={length} strokeDashoffset={length * (1 - share)}/></svg>
    <div><small>Journey</small><b>{Math.round(share * 100)}<sup>%</sup></b><small>{value} of {total} levels</small></div>
  </div>;
}

function NoteField({ level, value, disabled, onSave }) {
  const [draft, setDraft] = useState(value || '');
  useEffect(() => setDraft(value || ''), [level, value]);
  return <textarea className="cx3-note" aria-label={`Level ${level} notes`} placeholder="What’s your plan for this level?" maxLength={2000} disabled={disabled} value={draft} onChange={(event) => setDraft(event.target.value)} onBlur={() => { if (draft !== (value || '')) onSave(level, draft); }}/>;
}

const tradeName = (trade) => [trade?.asset || trade?.symbol || trade?.pair, trade?.direction || trade?.side].filter(Boolean).join(' ') || 'Trade';
const shortDay = (at) => Number.isFinite(at) ? new Date(at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '';

export default function ChallengeDeskV3(p) {
  const { account, plan, goal, projectedFinish, current, state, life, failed, complete, mode, modeName, rewardLabel, reward, adaptive, failureFloor, linked, fmt, challenge, openSetup, setup, setSetup, saveSetup, savingSetup, deleting, setDeleting, onDelete, locked, settingsLocked, rules, saving, error, completionArchived, onContinueAdaptive, onViewCertificate, unitToggle, display, money, paused, pausedSince, onPauseChallenge } = p;
  const { wins, losses, closed, net } = p.tradeStats;
  const trail = challenge?.trail || [];
  const [view, setView] = useState('overview');
  const [flash, setFlash] = useState('');
  useEffect(() => { if (!flash) return undefined; const timer = setTimeout(() => setFlash(''), 2800); return () => clearTimeout(timer); }, [flash]);
  const [selected, setSelected] = useState(current.level);
  useEffect(() => setSelected(current.level), [current.level]);
  const stepRule = normaliseAdaptiveStepBack(state.automation?.adaptiveStepBack);
  const countsLosses = mode === 'streak' || (adaptive && stepRule === 'two');
  const risk = state.currentRisk ?? current.risk;
  const profitTarget = state.currentProfitTarget ?? current.profit;
  const balanceTarget = state.currentBalanceTarget ?? current.end;
  const live = Number(life.liveBalance) || 0;
  // Growth is measured from the balance the run started with (deposits never count), not the plan’s Level 1.
  const start = Number(money?.startingBalance) || Number(state.automation?.startingBalance) || plan[0]?.start || 0;
  const maxFund = adaptive ? null : maxFundedChallengeLevel(plan.length);
  const reached = Object.values(state.statuses || {}).filter((status) => status === 'Pass' || status === 'Jumped').length;
  const trades = useMemo(() => new Map((account.trades || []).map((trade) => [trade.id, trade])), [account.trades]);

  // Alerts: compare the trail with what this device saw last time.
  const [prefs, setPrefs] = useState(readAlertPrefs);
  const [alert, setAlert] = useState(null);
  const run = state.automation?.startedAt || '';
  useEffect(() => {
    if (challenge?.loading) return;
    const seen = readSeen(account.id, run);
    const next = challengeAlertFor(seen, trail, { losses: state.lossStreak || 0, countsLosses, prefs: readAlertPrefs() });
    writeSeen(account.id, run, { n: trail.length });
    if (next && !complete) setAlert(next);
  }, [account.id, run, trail.length, challenge?.loading]); // eslint-disable-line react-hooks/exhaustive-deps
  const setPref = (key, on) => { const next = { ...prefs, [key]: on }; setPrefs(next); writeAlertPrefs(next); };

  const viewProps = { ...p, trail, trades, risk, profitTarget, balanceTarget, live, start, maxFund, reached, countsLosses, stepRule, selected, setSelected, setView };
  const statusChip = failed ? ['is-loss', 'Paused'] : complete ? ['is-gain', 'Complete'] : ['is-gain', 'Active'];
  return <article className="cx3" data-percent={display.percent} aria-label={`${account.name} challenge`}>
    {paused && <ChallengePausedBanner since={pausedSince} onResume={locked ? null : () => onPauseChallenge?.('resume')}/>}
    <header className="cx3-bar">
      <div className="cx3-tt"><h2>{account.name}</h2><span className="cx3-chip">{modeName}</span>{rewardLabel && <span className="cx3-chip">{rewardLabel}</span>}<span className="cx3-chip">{plan.length} levels</span><span className={`cx3-chip cx3-st ${statusChip[0]}`}><i/>{statusChip[1]}</span>{challenge?.syncing && <span className="cx3-chip" role="status">Syncing</span>}</div>
      <nav className="cx3-tabs" aria-label="Challenge views">{VIEWS.map(([key, label, Icon]) => <button type="button" key={key} aria-pressed={view === key} className={view === key ? 'is-on' : ''} onClick={() => setView(key)}><Icon size={15}/>{label}</button>)}</nav>
    </header>
    {flash && <p className="cx3-flash" role="status"><Check size={15}/>{flash}</p>}
    {error && <p className="cx3-alert" role="alert">{error} <button type="button" onClick={challenge.retry}>Retry</button></p>}
    {failed && <p className="cx3-alert" role="alert"><b>Challenge is paused.</b> Live capital {fmt(live)} is {adaptive ? 'at or below' : 'below'} the {fmt(failureFloor)} minimum. Deposit at least {fmt(Math.max(0, failureFloor - live + (adaptive ? 0.01 : 0)))} in Finance to reactivate it, or delete this run and start again.</p>}
    {complete && <section className="cx3-complete"><span className="cx3-bigic"><Star size={22}/></span><div><span className="cx3-eb">Challenge completed</span><strong>All {plan.length} levels are complete.</strong><p>{completionArchived ? 'Your certificate is saved in Journal Setup.' : 'Claim your certificate to archive this achievement.'}</p></div>{completionArchived ? <button type="button" className="cx3-btn is-pri" onClick={onContinueAdaptive}>Continue with Adaptive <ArrowRight size={15}/></button> : <button type="button" className="cx3-btn is-pri" onClick={onViewCertificate}>Claim your certificate</button>}</section>}
    {setup?.restartCompleted ? <ChallengeStartDesk title="Continue with Adaptive" setup={setup} setSetup={setSetup} currency={account.baseCurrency || 'USD'} accounts={[{ id: account.id, name: account.name, balance: Number(setup.startingBalance) }]} accountId={account.id} saving={savingSetup} onCancel={() => setSetup(null)} onSave={saveSetup}/> : <div className="cx3-view" key={view}>
      {view === 'overview' && <Overview {...viewProps}/>}
      {view === 'list' && <LevelList {...viewProps}/>}
      {view === 'rules' && <Rules {...viewProps}/>}
      {view === 'settings' && <SettingsView {...viewProps} prefs={prefs} setPref={setPref} onDone={(message) => { setView('overview'); if (message) setFlash(message); }}/>}
    </div>}
    {alert && <AlertLayer name={account.name} alert={alert} plan={plan} fmt={fmt} trades={trades} onClose={() => setAlert(null)} onOpen={(level) => { setAlert(null); setView('overview'); setSelected(level); }}/>}
  </article>;
}

function Overview(p) {
  const { plan, current, state, complete, failed, mode, adaptive, reward, fmt, display, unitToggle, linked, risk, profitTarget, balanceTarget, live, start, countsLosses, stepRule, money, goal, projectedFinish } = p;
  const { wins, losses, closed, net } = p.tradeStats;
  const lossCount = state.lossStreak || 0;
  const above = live - current.start;
  const growth = start > 0 ? net / start * 100 : 0;
  const nextRow = plan[current.level] || null;
  const guardTitle = countsLosses ? `${lossCount} of 2 losses on this level` : mode === 'risk' ? 'One-loss limit' : stepRule === 'net' ? 'Net loss on this level' : 'Any loss steps back';
  const backTo = Math.max(1, current.level - 1);
  const outcomes = [
    ['is-gain', `Win of ${fmt(profitTarget)}+`, complete ? '' : current.level === plan.length ? 'Finish' : `→ Level ${current.level + 1}`],
    ['is-warn', 'Smaller win or breakeven', countsLosses ? 'Stay · count kept' : 'Stay'],
    ['is-loss', mode === 'risk' ? `Loss over ${fmt(risk * 0.4)}` : 'A loss', current.level === 1 ? 'Stay on Level 1' : countsLosses ? (lossCount >= 1 ? `→ Level ${backTo}` : '1 of 2') : stepRule === 'net' && adaptive ? 'Counts toward risk' : `→ Level ${backTo}`],
    ['is-blue', adaptive ? `Balance at ${fmt(p.failureFloor)}` : `Balance under ${fmt(current.start)}`, adaptive ? 'Pauses' : 'Step back'],
  ];
  return <>
    <div className="cx3-hero">
      <section className="cx3-card cx3-lvl">
        <div className="cx3-lvt"><span className="cx3-eb">{p.modeName}</span>{unitToggle}</div>
        <div className="cx3-lvr"><Ring value={Math.min(p.reached, plan.length)} total={plan.length}/>
          <div className="cx3-live"><small><i/>{display.percent ? 'Trading growth' : 'Live balance'}</small><b className={live >= start ? 'is-gain' : 'is-loss'}>{display.percent ? display.growth(net) : fmt(live)}</b><span>Started with {fmt(start)}</span></div>
        </div>
        <div className="cx3-tgt"><small>{projectedFinish != null ? 'Goal' : 'Final target'}</small><b>{display.balance(goal ?? plan.at(-1).end)}</b>
          {projectedFinish != null && (() => { const gap = projectedFinishGap(goal ?? plan.at(-1).end, projectedFinish); return <div className="cx3-proj">Projected finish <strong>{display.balance(projectedFinish)}</strong>{gap && <span className={`cx3-gap is-${gap.tone}`}>{gap.label}</span>}</div>; })()}</div>
      </section>

      <section className="cx3-card cx3-ticket">
        <span className="cx3-eb">{complete ? 'Challenge complete' : `Your next trade · Level ${current.level}`}</span>
        <h3>{complete ? 'Every level is passed' : failed ? 'Trading is paused' : 'One trade passes this level'}</h3>
        <p className="cx3-mut">{complete ? 'Well done. Your record is safe.' : 'Size it like this. Small wins don’t add up.'}</p>
        {!complete && <>
          <div className="cx3-tgrid">
            <div><small>Risk</small><b className="is-loss">{fmt(risk)}</b><small>{(risk / Math.max(current.start, 0.01) * 100).toFixed(2)}%</small></div>
            <div><small>Lot size</small><b>{adaptive ? '—' : current.lots.toFixed(2)}</b><small>{adaptive ? 'from your sizing' : 'lots'}</small></div>
            <div><small>Stop loss</small><b>{adaptive ? '1R' : current.sl.toFixed(2)}</b><small>{adaptive ? fmt(risk) : 'pips'}</small></div>
            <div><small>Take profit</small><b className="is-gain">{adaptive ? `${current.tp}R` : current.tp}</b><small>{adaptive ? fmt(profitTarget) : `pips · ${reward}R`}</small></div>
          </div>
          <div className="cx3-pass">
            <div><span className="cx3-ck">1</span><span>That one trade nets at least</span><b className="is-gain">{fmt(profitTarget)}</b></div>
            <div><span className="cx3-ck">2</span><span>Balance after it, fees included, is at least</span><b className="is-gain">{fmt(balanceTarget)}</b></div>
          </div>
          <p className="cx3-mut cx3-sm">Both on the same trade. {above >= 0 ? <>You are <b>{fmt(above)}</b> above this level’s starting balance.</> : <>You are <b className="is-loss">{fmt(-above)}</b> below this level’s starting balance.</>}</p>
        </>}
      </section>

      <section className={`cx3-card cx3-guard ${countsLosses && lossCount >= 1 ? 'is-warned' : ''}`}>
        <span className="cx3-eb">Step-back guard</span>
        <h4>{complete ? 'Nothing to guard' : guardTitle}</h4>
        {!complete && <>
          {countsLosses ? <div className="cx3-strikes"><span className={lossCount >= 1 ? 'is-hit' : ''}>1</span><span className={lossCount >= 2 ? 'is-hit' : ''}>2</span><em>{current.level === 1 ? 'Level 1 losses stay on Level 1.' : lossCount >= 1 ? `One more loss → Level ${backTo}` : `Two losses here → Level ${backTo}`}</em></div>
            : mode === 'risk' ? <p className="cx3-mut cx3-sm">A single loss bigger than <b>{fmt(risk * 0.4)}</b> (40% of the {fmt(risk)} risk) steps you back. Smaller losses don’t add up.</p>
            : stepRule === 'net' ? <div className="cx3-netbar"><i><u style={{ width: `${Math.min(100, Math.max(0, -(state.levelPnl || 0)) / Math.max(risk, 0.01) * 100)}%` }}/></i><span>{fmt(Math.max(0, -(state.levelPnl || 0)))} of {fmt(risk)} net loss</span></div>
            : <p className="cx3-mut cx3-sm">Any losing trade steps you back one level. Level 1 losses stay on Level 1.</p>}
          <div className="cx3-outs">{outcomes.map(([tone, label, result]) => <div key={label}><i className={tone}/><span>{label}</span><em>{result}</em></div>)}</div>
        </>}
      </section>
    </div>

    <div className="cx3-stats">
      <div className="cx3-stat"><small>Trades taken</small><b>{linked}</b></div>
      <div className="cx3-stat"><small>Wins</small><b className="is-gain">{display.count(wins, closed)}</b><i><u style={{ width: `${closed ? wins / closed * 100 : 0}%` }}/></i></div>
      <div className="cx3-stat"><small>Losses</small><b className="is-loss">{display.count(losses, closed)}</b></div>
      <div className="cx3-stat"><small>Win rate</small><b>{closed ? Math.round(wins / closed * 100) : 0}%</b></div>
      <div className="cx3-stat"><small>Step-backs</small><b>{state.stepBacks || 0}</b></div>
      {money && money.depositsAfterStart > 0
        ? <div className="cx3-stat" title="Deposits never count as growth"><small>Net profit</small><b className={money.netProfit >= 0 ? 'is-gain' : 'is-loss'}>{(money.netProfit >= 0 ? '+' : '−') + fmt(Math.abs(money.netProfit))}</b><small>{fmt(money.totalDeposited)} deposited</small></div>
        : <div className="cx3-stat"><small>Trading growth</small><b className={net >= 0 ? 'is-gain' : 'is-loss'}>{net >= 0 ? '+' : '−'}{Math.abs(growth).toFixed(0)}%</b><small>from {fmt(start)}</small></div>}
    </div>

    <Ladder {...p}/>
    <Journey {...p}/>
  </>;
}

function Ladder(p) {
  const { plan, current, state, complete, maxFund, fmt, display, selected, setSelected, setView, challenge, locked, saving, error, adaptive, reward, trail, trades } = p;
  const [log, setLog] = useState(true);
  const top = plan.at(-1)?.end || 1, low = Math.max(plan[0]?.start || 1, 0.01);
  const height = (value) => Math.max(3, log ? (Math.log(value) - Math.log(low)) / (Math.log(top) - Math.log(low) || 1) * 100 : value / top * 100);
  const row = plan.find((item) => item.level === selected) || current;
  const v = challengeVisual(state, row.level);
  const isCurrent = row.level === current.level && !complete;
  const visualOf = (level) => level === current.level && !complete ? 'cur' : challengeVisual(state, level);
  const attempts = trail.filter((entry) => entry.kind === 'trade' && entry.level === row.level).slice(-6).reverse();
  const statusLocked = locked || saving || !!error || v === 'funded';
  const growth = row.start ? row.end / row.start : 0;
  return <section className="cx3-card cx3-lad">
    <header className="cx3-lh"><div><span className="cx3-eb">Compounding ladder</span><h3>One step at a time, build the life you once only imagined.</h3></div>
      <div className="cx3-leg"><span><i className="is-passed"/>Passed</span><span><i className="is-cur"/>Current</span><span><i className="is-step"/>Stepped back</span><span><i/>Ahead</span></div>
      <button type="button" className="cx3-btn" onClick={() => setView('list')}><List size={15}/>Level list</button>
      <button type="button" className="cx3-btn" onClick={() => setLog(!log)}>{log ? 'Log scale' : 'Linear scale'}</button></header>
    <div className="cx3-chart" style={{ '--n': plan.length }}>
      {plan.map((item) => <button type="button" key={item.level} aria-label={`Level ${item.level}, ends at ${fmt(item.end)}`} aria-pressed={item.level === row.level} className={`is-${visualOf(item.level)}${item.level === row.level ? ' is-sel' : ''}`} style={{ height: `${height(item.end)}%` }} onClick={() => setSelected(item.level)}/>)}
    </div>
    <div className="cx3-xl" style={{ '--n': plan.length }}>{plan.map((item) => <span key={item.level} className={item.level === row.level ? 'is-sel' : ''}>{item.level}</span>)}</div>
    <div className="cx3-lvd">
      <div className="cx3-box">
        <span className="cx3-eb">Level {row.level} · {isCurrent ? 'in progress' : LABEL[v].toLowerCase()}</span>
        <div className="cx3-se"><div><small>Starts at</small><b>{display.balance(row.start)}</b></div><span className="cx3-chip">×{growth.toFixed(2)}</span><div className="is-r"><small>Ends at</small><b className="is-gain">{display.balance(row.end)}</b></div></div>
        <div className="cx3-kv"><span>Risk</span><b className="is-loss">{display.risk(row, isCurrent ? state.currentRisk : row.risk)}</b></div>
        <div className="cx3-kv"><span>Profit target</span><b className="is-gain">{display.profit(row, isCurrent ? state.currentProfitTarget ?? row.profit : row.profit)}</b></div>
        <div className="cx3-kv"><span>{adaptive ? 'Target' : 'Lots · SL · TP'}</span><b>{adaptive ? `${row.tp}R` : `${row.lots.toFixed(2)} · ${row.sl.toFixed(2)} · ${row.tp}`}</b></div>
        <div className="cx3-stb" role="radiogroup" aria-label={`Level ${row.level} status`}>{STATUS.map(([value, key, label]) => { const on = (state.statuses?.[row.level] || '') === value && v !== 'funded'; return <button type="button" role="radio" key={key} aria-checked={on} className={`${on ? 'is-on' : ''} is-${key}`} disabled={statusLocked} onClick={() => challenge.setStatus(row.level, value)}>{label}</button>; })}</div>
        {v === 'funded' && <p className="cx3-mut cx3-sm">A deposit funded this level, so it doesn’t count as a trading pass.</p>}
      </div>
      <div className="cx3-box"><span className="cx3-eb">Trades on this level</span>
        {attempts.length ? <div className="cx3-att">{attempts.map((entry, index) => { const trade = trades.get(entry.id); const good = entry.pnl > 0; return <div key={`${entry.id}-${index}`} className={good ? 'is-w' : entry.pnl < 0 ? 'is-l' : ''}><i>{entry.outcome === 'pass' ? <Check size={13}/> : good ? 'W' : entry.pnl < 0 ? 'L' : '–'}</i><span><b>{tradeName(trade)}</b><small>{shortDay(entry.at)} · {entry.outcome === 'pass' ? 'passed the level' : entry.outcome === 'back' ? 'stepped back' : entry.outcome === 'loss' ? (p.countsLosses ? `loss ${entry.losses} of 2` : 'loss') : entry.outcome === 'win' ? 'not enough to pass' : entry.outcome === 'paused' ? 'while paused' : 'breakeven'}</small></span><em className={good ? 'is-gain' : entry.pnl < 0 ? 'is-loss' : ''}>{good ? '+' : entry.pnl < 0 ? '−' : ''}{fmt(Math.abs(entry.pnl))}</em></div>; })}</div>
          : <p className="cx3-mut cx3-sm">{row.level > current.level ? 'Ahead of you. Nothing traded here yet.' : 'No trades recorded on this level.'}</p>}
      </div>
      <div className="cx3-box"><span className="cx3-eb">Level notes</span><NoteField level={row.level} value={state.notes?.[row.level]} disabled={saving || !!error} onSave={challenge.setNote}/></div>
    </div>
  </section>;
}

// Every level change of the run (newest first, grouped by day) beside the milestones; both cards share one height.
const niceBelow = (value) => { const p = 10 ** Math.floor(Math.log10(Math.max(value, 1))); return [5, 2, 1].map((m) => m * p).find((n) => n <= value) || p; };
function Journey({ trail, trades, plan, current, fmt, state, complete, start, countsLosses, mode, adaptive, stepRule, live, linked, risk }) {
  const [filter, setFilter] = useState('all');
  const moves = trail.filter((entry) => entry.to !== entry.level && (entry.kind === 'cash' || entry.outcome === 'pass' || entry.outcome === 'back'));
  const kindOf = (entry) => entry.kind === 'cash' ? 'ca' : entry.to > entry.level ? 'up' : 'dn';
  const started = state.automation?.startedAt ? Date.parse(state.automation.startedAt) : NaN;
  const rows = [...moves].reverse().filter((entry) => filter === 'all' || kindOf(entry) === filter);
  const days = []; rows.forEach((entry) => { const day = shortDay(entry.at) || 'Earlier'; let group = days.find((item) => item.day === day); if (!group) { group = { day, rows: [] }; days.push(group); } group.rows.push(entry); });
  const count = (key) => moves.filter((entry) => kindOf(entry) === key).length;
  const why = (entry) => {
    if (entry.kind === 'cash') return entry.type === 'deposit' ? 'Deposits never count as growth' : `The balance left funds Level ${entry.to}`;
    if (entry.to > entry.level) return null;
    if (countsLosses && entry.losses >= 2) return `Second loss on Level ${entry.level}`;
    if (mode === 'risk' && entry.pnl < 0) return `Loss over 40% of Level ${entry.level}’s risk`;
    if (adaptive && stepRule === 'net') return `Net loss reached Level ${entry.level}’s risk`;
    if (adaptive && entry.pnl < 0) return `Loss on Level ${entry.level}`;
    return `Balance fell below Level ${entry.level}’s start`;
  };
  const title = (entry) => entry.kind === 'cash' ? `${entry.type === 'deposit' ? 'Deposit' : entry.type === 'withdrawal' ? 'Withdrawal' : 'Transfer'} moved you to Level ${entry.to}` : entry.to > entry.level ? `Passed Level ${entry.level}` : `Stepped back to Level ${entry.to}`;

  // Milestones: every fifth level, the halfway level and the finish, sharing the card height.
  const half = plan.length / 2;
  const levels = [...new Set([5, 10, 15, 20, 25, 30].filter((level) => level <= plan.length).concat(plan.length))].sort((a, b) => a - b);
  const passes = trail.filter((entry) => entry.kind === 'trade' && entry.outcome === 'pass');
  const nextIndex = complete ? -1 : levels.findIndex((level) => level >= current.level);
  const marks = levels.map((level, index) => {
    const row = plan[level - 1], done = complete || level < current.level, next = index === nextIndex;
    const name = level === plan.length ? 'Finish line' : level === half ? 'Halfway' : index === 0 ? 'First steps' : `First ${fmt(niceBelow(row.end)).replace(/\.00$/, '')}+`;
    const lastPass = [...passes].reverse().find((entry) => entry.level === level);
    const tradesTaken = lastPass ? trail.slice(0, trail.indexOf(lastPass) + 1).filter((entry) => entry.kind === 'trade').length : null;
    const from = index ? plan[levels[index - 1] - 1].end : start;
    const progress = done ? 100 : Math.max(0, Math.min(100, (live - from) / Math.max(row.end - from, 0.01) * 100));
    return { level, row, done, next, name, lastPass, tradesTaken, progress, passesAway: level - current.level + 1, toGo: Math.max(0, row.end - live) };
  });
  const few = marks.length <= 3;
  const reachedCount = marks.filter((mark) => mark.done).length;
  return <div className="cx3-jr">
    <section className="cx3-card cx3-jcard">
      <header className="cx3-jh"><div><span className="cx3-eb">Challenge journey</span><h3>Every level change</h3></div><span className="cx3-chip">{rows.length} {rows.length === 1 ? 'move' : 'moves'}</span></header>
      <div className="cx3-jsum" role="group" aria-label="Filter the journey">{[['all', 'All moves', moves.length], ['up', 'Passes', count('up')], ['dn', 'Step-backs', count('dn')], ['ca', 'Deposits', count('ca')]].map(([key, label, n]) => <button type="button" key={key} aria-pressed={filter === key} className={`is-${key}${filter === key ? ' is-on' : ''}`} onClick={() => setFilter(key)}><small>{label}</small><b>{n}</b></button>)}</div>
      <div className="cx3-jscroll">
        {days.map((group) => <div key={group.day}><div className="cx3-day">{group.day}<span>· {group.rows.length} {group.rows.length === 1 ? 'move' : 'moves'}</span></div>
          <div className="cx3-jl">{group.rows.map((entry, index) => { const k = kindOf(entry), trade = trades.get(entry.id), reason = why(entry), amount = entry.kind === 'cash' ? entry.amount : entry.pnl;
            return <div key={`${entry.at}-${index}`} className={`cx3-je is-${k}`}><i aria-hidden="true">{k === 'ca' ? '$' : k === 'up' ? '↑' : '↓'}</i>
              <div><div className="cx3-jt"><b>{title(entry)}</b><span className="cx3-lvch">{entry.level} → {entry.to}</span></div>
                <div className="cx3-js">{trade && <span className="cx3-pair">{trade.asset || trade.symbol || 'Trade'}{(trade.direction || trade.side) && <i className={String(trade.direction || trade.side).toUpperCase() === 'SELL' ? 'is-sell' : 'is-buy'}>{String(trade.direction || trade.side).toUpperCase()}</i>}</span>}{reason && <span>{reason}</span>}</div></div>
              <div className="cx3-jv"><b>{amount >= 0 ? '+' : '−'}{fmt(Math.abs(amount || 0))}</b>{Number.isFinite(entry.balance) && <small>balance {fmt(entry.balance)}</small>}</div></div>; })}</div></div>)}
        {filter === 'all' && <div><div className="cx3-day">{shortDay(started) || 'Start'}<span>· start</span></div><div className="cx3-jl"><div className="cx3-je is-st"><i aria-hidden="true"><Flag size={14}/></i><div><div className="cx3-jt"><b>Challenge started</b></div><div className="cx3-js"><span>{[p_modeName(mode), `${plan.length} levels`].join(' · ')}</span></div></div><div className="cx3-jv"><b>{fmt(start)}</b><small>starting balance</small></div></div></div></div>}
        {!rows.length && filter !== 'all' && <p className="cx3-mut cx3-sm">Nothing here yet.</p>}
      </div>
    </section>
    <section className="cx3-card cx3-mcard">
      <header className="cx3-jh"><div><span className="cx3-eb">Milestones</span><h3>{marks.length} milestones · {reachedCount} reached</h3></div><span className="cx3-chip">{complete ? 'Complete' : `Level ${current.level} of ${plan.length}`}</span></header>
      <div className={`cx3-mst${few ? ' is-few' : ''}`} style={{ gridTemplateRows: `repeat(${marks.length},minmax(0,1fr))` }}>
        {marks.map((mark) => <div key={mark.level} className={`cx3-m ${mark.done ? 'is-done' : mark.next ? 'is-next' : mark.level === plan.length ? 'is-finish' : 'is-ahead'}`}>
          <span className="cx3-mi2">{mark.done ? <Check size={18}/> : mark.level === plan.length ? <Flag size={16}/> : mark.level}</span>
          <div className="cx3-md"><div className="cx3-mt"><b>Level {mark.level} · {mark.name}</b>{mark.next && <span>Next milestone</span>}</div>
            <div className="cx3-tags">{mark.done ? <>{mark.lastPass && <em>Reached <b>{shortDay(mark.lastPass.at)}</b></em>}{mark.tradesTaken != null && <em><b>{mark.tradesTaken}</b> trades</em>}<em>×{(mark.row.end / Math.max(start, 0.01)).toFixed(1)} from your {fmt(start)}</em></>
              : <><em><b>{fmt(mark.toGo)}</b> to go</em><em><b>{mark.passesAway}</b> {mark.passesAway === 1 ? 'pass' : 'passes'} away</em><em>{mark.next ? `Risk ${fmt(risk)}${mark.level > current.level ? ` → ${fmt(mark.row.risk)}` : ''}` : `Risk up to ${fmt(mark.row.risk)}`}</em></>}</div>
            {!mark.done && <i className="cx3-mbar"><u style={{ width: `${mark.progress}%` }}/></i>}
            {few && !mark.done && <div className="cx3-mx"><div><small>Live balance</small><b>{fmt(live)}</b></div><div><small>{mark.next ? 'Current level' : 'Levels to climb'}</small><b>{mark.next ? `Level ${current.level}` : `${mark.passesAway} levels`}</b></div><div><small>{mark.next ? 'Trades so far' : 'Biggest target'}</small><b>{mark.next ? `${linked} trades` : fmt(mark.row.profit)}</b></div></div>}</div>
          <div className="cx3-mr"><b>{fmt(mark.row.end)}</b><small>{mark.done ? 'Reached' : mark.next ? `${Math.round(mark.progress)}% of the way` : 'Target balance'}</small></div>
        </div>)}
      </div>
    </section>
  </div>;
}
const p_modeName = (mode) => (MODES[mode] ? MODES[mode][1] : 'Challenge');

function LevelList(p) {
  const { plan, current, state, complete, fmt, display, unitToggle, maxFund, adaptive, trail, setSelected, setView, live, profitTarget, balanceTarget, countsLosses } = p;
  const [filter, setFilter] = useState('all');
  const currentRef = useRef(null);
  const kind = (level) => complete || level < current.level ? (challengeVisual(state, level) === 'funded' ? 'funded' : 'passed') : level === current.level ? 'current' : 'ahead';
  const rows = plan.filter((row) => filter === 'all' || (filter === 'passed' ? ['passed', 'funded'].includes(kind(row.level)) : kind(row.level) === filter));
  const count = (level) => trail.filter((entry) => entry.kind === 'trade' && entry.level === level).length;
  const passedCount = plan.filter((row) => ['passed', 'funded'].includes(kind(row.level))).length;
  const groups = []; rows.forEach((row) => { const g = Math.floor((row.level - 1) / 10); if (!groups[g]) groups[g] = []; groups[g].push(row); });
  const open = (level) => { setSelected(level); setView('overview'); };
  return <>
    <div className="cx3-lsum">
      <div className="cx3-stat"><small>Passed</small><b className="is-gain">{passedCount}</b><small>{passedCount ? `Levels 1 – ${passedCount}` : 'None yet'}</small></div>
      <div className="cx3-stat"><small>Current</small><b className="is-warn">{complete ? 'Complete' : `Level ${current.level}`}</b><small>{complete ? 'Every level passed' : `${fmt(Math.max(0, balanceTarget - live))} to the target balance`}</small></div>
      <div className="cx3-stat"><small>Ahead</small><b>{complete ? 0 : plan.length - current.level}</b><small>{complete || current.level === plan.length ? 'Last level' : `Levels ${current.level + 1} – ${plan.length}`}</small></div>
      <div className="cx3-stat"><small>{maxFund ? 'Deposit cap' : 'Finish'}</small><b className="is-blue">{maxFund ? `Level ${maxFund}` : fmt(plan.at(-1).end)}</b><small>{maxFund ? 'Deposits can’t fund past it' : 'Planned final balance'}</small></div>
    </div>
    <section className="cx3-card">
      <header className="cx3-lth"><div><span className="cx3-eb">{[p.modeName, p.rewardLabel, `${plan.length} levels`].filter(Boolean).join(' · ')}</span><h3>Level list</h3></div>
        <div className="cx3-pill">{[['all', `All ${plan.length}`], ['passed', 'Passed'], ['current', 'Current'], ['ahead', 'Ahead']].map(([key, label]) => <button type="button" key={key} aria-pressed={filter === key} className={filter === key ? 'is-on' : ''} onClick={() => setFilter(key)}>{label}</button>)}</div>
        {unitToggle}
        {!complete && <button type="button" className="cx3-btn" onClick={() => { setFilter('all'); setTimeout(() => currentRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50); }}>Go to Level {current.level}</button>}</header>
      <div className="cx3-ltw" role="region" aria-label="Challenge levels" tabIndex={0}><table className="cx3-lt">
        <thead><tr><th>Level</th><th>Status</th><th className="n">{display.percent ? 'Start growth' : 'Starts at'}</th><th className="n">Risk</th><th className="n">Profit target</th><th className="n">{display.percent ? 'End growth' : 'Ends at'}</th><th className="n">{adaptive ? 'Target' : 'Lots'}</th>{!adaptive && <th className="n">SL · TP</th>}<th>Growth</th><th className="n">Trades</th></tr></thead>
        <tbody>{groups.filter(Boolean).map((group) => [<tr className="grp" key={`g${group[0].level}`}><td colSpan={adaptive ? 9 : 10}>Levels {Math.floor((group[0].level - 1) / 10) * 10 + 1} – {Math.min(plan.length, Math.floor((group[0].level - 1) / 10) * 10 + 10)}</td></tr>,
          ...group.flatMap((row) => { const k = kind(row.level), cur = k === 'current', g = (row.end / row.start - 1) * 100;
            const line = <tr key={row.level} ref={cur ? currentRef : undefined} className={`is-${k}${row.level === maxFund ? ' is-capr' : ''}`} onClick={() => open(row.level)}>
              <td><span className="cx3-lv">{row.level}</span></td>
              <td><span className={`cx3-pl is-${k}`}>{k === 'passed' ? <><Check size={12}/>Passed</> : k === 'funded' ? <><ArrowDownToLine size={12}/>Funded</> : k === 'current' ? 'In progress' : 'Ahead'}</span></td>
              <td className="n">{display.balance(row.start)}</td>
              <td className="n is-loss">{display.risk(row, cur ? state.currentRisk : row.risk)}</td>
              <td className="n is-gain">{display.profit(row, cur ? state.currentProfitTarget ?? row.profit : row.profit)}</td>
              <td className="n"><b>{display.balance(row.end)}</b></td>
              <td className="n">{adaptive ? `${row.tp}R` : row.lots.toFixed(2)}</td>
              {!adaptive && <td className="n cx3-mut">{row.sl.toFixed(2)} · {row.tp}</td>}
              <td><div className="cx3-gw"><i><u style={{ width: `${Math.min(100, g / 80 * 100)}%` }}/></i><small>+{g.toFixed(0)}%</small></div></td>
              <td className="n">{count(row.level) || '—'}</td></tr>;
            return cur ? [line, <tr key={`x${row.level}`} className="ex"><td colSpan={adaptive ? 9 : 10}><div className="cx3-exb">
              <div><small>To pass, one trade nets</small><b className="is-gain">{fmt(profitTarget)}+</b> and leaves <b className="is-gain">{fmt(balanceTarget)}+</b></div>
              <div><small>{countsLosses ? 'Losses on this level' : 'Step-back rule'}</small>{countsLosses ? <><b>{state.lossStreak || 0} of 2</b> · two send you back</> : <b>{p.mode === 'risk' ? `A loss over ${fmt(p.risk * 0.4)}` : 'Any loss'}</b>}</div>
              <div><small>Your balance now</small><b>{fmt(live)}</b> · {live >= row.start ? `${fmt(live - row.start)} above the start` : `${fmt(row.start - live)} below the start`}</div>
            </div></td></tr>] : [line]; })])}</tbody>
      </table></div>
    </section>
  </>;
}

const RULE_ICONS = [[/pass/i, Target], [/step/i, Undo2], [/balance|deposit/i, Wallet], [/complet/i, Flag], [/lock/i, Lock]];
function Rules(p) {
  const { rules, plan, current, state, mode, adaptive, reward, fmt, risk, profitTarget, balanceTarget, live, countsLosses, stepRule, maxFund, settingsLocked, failureFloor } = p;
  const lossCount = state.lossStreak || 0;
  const example = (label) => {
    if (/pass/i.test(label)) return <>Level {current.level}: one trade of <b className="is-gain">{fmt(profitTarget)}+</b> and a balance of <b className="is-gain">{fmt(balanceTarget)}+</b> afterwards.</>;
    if (/step/i.test(label)) return countsLosses ? <>Right now: <b>{lossCount} of 2</b> losses on Level {current.level}.</> : mode === 'risk' ? <>Level {current.level}: a single loss over <b>{fmt(risk * 0.4)}</b> steps back.</> : stepRule === 'net' ? <>Level {current.level}: <b>{fmt(Math.max(0, -(state.levelPnl || 0)))}</b> of a <b>{fmt(risk)}</b> net loss so far.</> : <>Level {current.level}: any loss sends you to Level {Math.max(1, current.level - 1)}.</>;
    if (/balance|deposit/i.test(label)) return adaptive ? <>The challenge pauses at <b>{fmt(failureFloor)}</b>.</> : <>Deposits can fund up to <b>Level {maxFund}</b>. Below <b>{fmt(failureFloor)}</b> the challenge pauses.</>;
    if (/complet/i.test(label)) return <>Finish line: <b>{fmt(plan.at(-1).end)}</b> after Level {plan.length}.</>;
    if (/lock/i.test(label)) return settingsLocked ? <>Trades are linked, so the mode and starting balance are locked.</> : <>No trades are linked yet, so everything can still change.</>;
    return null;
  };
  return <div className="cx3-rules">
    <section className="cx3-card">
      <div className="cx3-mode"><span className="cx3-mi"><ChallengeModeIcon mode={mode} size={16}/></span><div><span className="cx3-eb">Your mode</span><b>{MODES[mode]?.[1] || p.modeName}</b><span className="cx3-mut cx3-sm">{p.rewardLabel} · {plan.length} levels{adaptive ? ` · step back: ${STEP_BACK[stepRule][0].toLowerCase()}` : ''}</span></div></div>
      {rules.items.map(([label, text]) => { const Icon = (RULE_ICONS.find(([test]) => test.test(label)) || [null, Info])[1]; const ex = example(label);
        return <div className="cx3-rule" key={label}><i><Icon size={17}/></i><div><b>{label}</b><p>{text}</p>{ex && <div className="cx3-ex">{ex}</div>}</div></div>; })}
      <div className="cx3-rule"><i><ShieldCheck size={17}/></i><div><b>Net P&amp;L only</b><p>Every profit and loss check uses net P&amp;L after commission, swap and other recorded costs.</p></div></div>
    </section>
    <div className="cx3-rside">
      <Simulator {...p}/>
      <section className="cx3-card"><span className="cx3-eb">Other modes</span>
        {Object.entries(MODES).filter(([key]) => key !== mode).map(([key, [kicker, title, text]]) => <div className="cx3-om" key={key}><b>{title}</b><span className="cx3-mut cx3-sm">{text} {key === 'adaptive' ? 'From 1R.' : `${challengeRewardRange(key)[0]}R – ${challengeRewardRange(key)[1]}R.`}</span></div>)}
        <p className="cx3-mut cx3-sm">The mode is fixed once trades are linked. Start a new challenge to use another one.</p>
      </section>
    </div>
  </div>;
}

function Simulator(p) {
  const { plan, current, live, risk, profitTarget, balanceTarget, mode, adaptive, stepRule, state, fmt, failureFloor, complete } = p;
  const counts = mode === 'streak' || (adaptive && stepRule === 'two');
  const options = [['pass', `+${fmt(cents(Math.max(profitTarget, balanceTarget - live) * 1.03))} win`, 'Hits the full target', 'is-gain'], ['small', `+${fmt(cents(profitTarget * 0.45))} win`, 'Below the target', 'is-warn'], ['even', 'Breakeven', '$0 after costs', ''], ['loss', `−${fmt(risk)} loss`, 'A full stop', 'is-loss'],
    ...(counts && (state.lossStreak || 0) < 1 ? [['loss2', 'Second loss', 'After one already', 'is-loss']] : []), ['withdraw', 'A withdrawal', 'Balance drops', 'is-blue']];
  const [pick, setPick] = useState('pass');
  const result = simulateChallengeOutcome(pick, { plan, current, live, risk, profitTarget, balanceTarget, mode, adaptive, stepRule, lossCount: state.lossStreak || 0, levelPnl: state.levelPnl || 0, failureFloor });
  if (complete) return null;
  return <section className="cx3-card cx3-sim"><span className="cx3-eb">Try a trade</span><h3>What happens if…</h3><p className="cx3-mut cx3-sm">Pick an outcome to see what the rules do on Level {current.level}, from your balance now.</p>
    <div className="cx3-sbtn">{options.map(([key, label, sub, tone]) => <button type="button" key={key} aria-pressed={pick === key} className={pick === key ? 'is-on' : ''} onClick={() => setPick(key)}><b className={tone}>{label}</b><small>{sub}</small></button>)}</div>
    {result && <div className={`cx3-res is-${result.tone}`}><span className="cx3-eb">Result</span><div className="cx3-big">{result.title}</div><p className="cx3-mut cx3-sm">{result.text.replace(/(\d+\.\d{2})/g, (m) => fmt(Number(m)))}</p>
      <div className="cx3-flow"><span>{result.from}</span><ArrowRight size={16}/><span className="is-to">{result.to}</span><small>{(result.after || '').replace(/(\d+\.\d{2})/g, (m) => fmt(Number(m)))}</small></div></div>}
  </section>;
}

function Switch({ on, onChange, label, disabled }) {
  return <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} className={`cx3-sw ${on ? 'is-on' : ''}`} onClick={() => onChange(!on)}><i/></button>;
}

function SettingsView(p) {
  const { account, setup, setSetup, openSetup, saveSetup, savingSetup, deleting, setDeleting, onDelete, settingsLocked, plan, current, fmt, prefs, setPref, live, onDone } = p;
  const [askDelete, setAskDelete] = useState(false);
  const [sec, setSec] = useState('basics');
  const refs = useRef({});
  const wasSaving = useRef(false);
  useEffect(() => { if (!setup && !savingSetup) openSetup(); }, [setup, savingSetup]); // eslint-disable-line react-hooks/exhaustive-deps
  // A save that went through clears the draft: go back to the overview and say so. A failed save keeps you here.
  useEffect(() => { if (wasSaving.current && !savingSetup && !setup) onDone('Changes saved'); wasSaving.current = savingSetup; }, [savingSetup]); // eslint-disable-line react-hooks/exhaustive-deps
  const draft = useMemoPlan(Number(setup?.startingBalance) || 0, setup?.mode, Number(setup?.levelCount) || 30, Number(setup?.reward) || 0, Number(setup?.adaptiveRiskPct), Number(setup?.adaptiveDrawdownPct));
  // What the draft looked like when it opened, so the bar can say whether anything is unsaved.
  const opened = useRef(null);
  if (setup && !setup.restartCompleted && opened.current === null) opened.current = JSON.stringify(setup);
  // The section list follows the page as you scroll.
  const ready = !!setup && !setup.restartCompleted;
  useEffect(() => {
    const first = refs.current.basics;
    if (!ready || !first) return undefined;
    let box = first.parentElement;
    while (box && box !== document.body && !/(auto|scroll)/.test(getComputedStyle(box).overflowY)) box = box.parentElement;
    const scroller = box && box !== document.body ? box : window;
    const keys = ['basics', 'mode', 'ladder', 'account', 'alerts', 'danger'];
    const follow = () => {
      const top = scroller === window ? 0 : scroller.getBoundingClientRect().top;
      let current = keys[0];
      keys.forEach((key) => { const el = refs.current[key]; if (el && el.getBoundingClientRect().top - top <= 140) current = key; });
      const atEnd = scroller === window ? window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4 : scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 4;
      setSec(atEnd ? keys[keys.length - 1] : current);
    };
    scroller.addEventListener('scroll', follow, { passive: true });
    follow();
    return () => scroller.removeEventListener('scroll', follow);
  }, [ready]);
  if (!setup || setup.restartCompleted) return <section className="cx3-card"><p className="cx3-mut">Loading settings…</p></section>;
  const locked = settingsLocked;
  const planLocked = locked && setup.planCompleted;
  const mode = setup.mode, adaptive = mode === 'adaptive';
  const reward = Number(setup.reward) || 0;
  const levelCount = Number(setup.levelCount) || 30;
  const stepBack = normaliseAdaptiveStepBack(setup.adaptiveStepBack);
  const start = Number(setup.startingBalance) || 0;
  const [low, high] = adaptive ? [1, 6] : challengeRewardRange(mode);
  const patch = (next) => setSetup((currentSetup) => ({ ...currentSetup, ...next }));
  const bump = (delta) => { const value = r1((reward || 1) + delta); patch({ reward: adaptive ? Math.max(1, value) : snapChallengeReward(mode, value) }); };
  const pickMode = (value) => { if (locked || value === mode) return; patch(value === 'adaptive' ? { mode: value, reward: reward >= 1 ? reward : 3, adaptiveRiskPct: setup.adaptiveRiskPct || 10, adaptiveDrawdownPct: setup.adaptiveDrawdownPct || 50, adaptiveStepBack: stepBack } : { mode: value, reward: defaultChallengeReward(value) }); };
  const issue = !locked ? challengeModeActivationRule({ mode, reward: adaptive && !(reward > 0) ? null : reward, balance: start, levelCount }) : null;
  const risk = Number(setup.adaptiveRiskPct), draw = Number(setup.adaptiveDrawdownPct);
  const adaptiveValid = !adaptive || (risk > 0 && risk <= 100 && setup.adaptiveDrawdownPct !== '' && draw >= 0 && draw < 100);
  const minimumLength = locked ? (setup.highestLevel || 1) : 1;
  const valid = !!mode && !issue && adaptiveValid && !!setup.name?.trim() && start > 0 && levelCount >= minimumLength;
  const level = Math.min(current.level, draft.length || 1);
  const was = plan[level - 1], now = draft[level - 1];
  const changed = (a, b) => Math.abs((a ?? 0) - (b ?? 0)) > 0.004;
  const go = (key) => { setSec(key); refs.current[key]?.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  const dirty = JSON.stringify(setup) !== opened.current;
  const planChanged = draft.length !== plan.length || draft.some((row, index) => changed(row?.end, plan[index]?.end));
  const nav = [['basics', 'Basics'], ['mode', 'Mode'], ['ladder', 'Reward & length'], ['pace', 'Pace'], ['account', 'Account'], ['alerts', 'Alerts'], ['danger', 'Danger zone']];
  const section = (key, children, extra = '') => <section className={`cx3-card cx3-sec ${extra}`} ref={(el) => { refs.current[key] = el; }}>{children}</section>;
  return <div className="cx3-set">
    <nav className="cx3-card cx3-nav" aria-label="Settings sections">{nav.map(([key, label], index) => <button type="button" key={key} className={`${sec === key ? 'is-on' : ''}${key === 'danger' ? ' is-dng' : ''}`} onClick={() => go(key)}><i>{key === 'danger' ? '!' : index + 1}</i>{label}</button>)}</nav>
    <div className="cx3-setm">
      {section('basics', <><span className="cx3-eb">Basics</span><h3>Name</h3><p className="cx3-mut cx3-sm">How this challenge shows in the switcher.</p>
        <label className="cx3-fl"><small>Challenge name</small><span className="cx3-in"><input value={setup.name} onChange={(event) => patch({ name: event.target.value })}/></span></label></>)}
      {section('mode', <><span className="cx3-eb">Mode</span><h3>How you step back</h3><p className="cx3-mut cx3-sm">{locked ? 'Locked because trades are linked. Start a new challenge to try another mode.' : 'Editable until a trade is linked.'}</p>
        <div className="cx3-modes" role="radiogroup" aria-label="Challenge mode">{Object.entries(MODES).map(([key, [kicker, title, text]]) => <button type="button" role="radio" aria-checked={mode === key} key={key} disabled={locked && mode !== key} className={`cx3-mc ${mode === key ? 'is-on' : ''}`} onClick={() => pickMode(key)}><em>{mode === key ? <><Check size={12}/>{locked ? 'Current' : 'Chosen'}</> : locked ? <Lock size={12}/> : ''}</em><small>{kicker}</small><b>{title}</b><span>{text}</span><u>{key === 'adaptive' ? 'From 1R' : `${challengeRewardRange(key)[0]}R – ${challengeRewardRange(key)[1]}R`}</u></button>)}</div>
        {adaptive && <><div className="cx3-two"><label className="cx3-fl"><small>Risk per trade</small><span className="cx3-in"><input type="number" min="0.01" max="100" step="0.01" disabled={planLocked} value={setup.adaptiveRiskPct} onChange={(event) => patch({ adaptiveRiskPct: event.target.value })}/><em>%</em></span></label><label className="cx3-fl"><small>Maximum drawdown</small><span className="cx3-in"><input type="number" min="0" max="99.99" step="0.01" disabled={planLocked} value={setup.adaptiveDrawdownPct} onChange={(event) => patch({ adaptiveDrawdownPct: event.target.value })}/><em>%</em></span></label></div>
          <small className="cx3-lbl">Step back when</small><div className="cx3-sb3" role="radiogroup" aria-label="Step back rule">{ADAPTIVE_STEP_BACK_RULES.map((rule) => <button type="button" role="radio" aria-checked={stepBack === rule} key={rule} disabled={planLocked} className={stepBack === rule ? 'is-on' : ''} onClick={() => patch({ adaptiveStepBack: rule })}><b>{STEP_BACK[rule][0]}</b><small>{STEP_BACK[rule][1]}</small></button>)}</div></>}</>)}
      {section('ladder', <><span className="cx3-eb">Reward &amp; length</span><h3>Your ladder</h3><p className="cx3-mut cx3-sm">{locked ? 'Changes apply to future trades. Your recorded progress is kept.' : 'Shape the plan before your first trade.'}</p>
        <small className="cx3-lbl">{adaptive ? 'Target (R)' : 'Risk to reward'}</small>
        <div className="cx3-rrow"><button type="button" className="cx3-rb" aria-label="Lower reward" disabled={planLocked} onClick={() => bump(-0.1)}><Minus size={16}/></button><div className="cx3-rv">{reward ? `${reward}R` : '—'}</div><button type="button" className="cx3-rb" aria-label="Raise reward" disabled={planLocked} onClick={() => bump(0.1)}><Plus size={16}/></button>
          <div className="cx3-slider"><div className="tr"/>{!adaptive && <div className="ok" style={{ left: `${(low - 1) / 5 * 100}%`, width: `${(high - low) / 5 * 100}%` }}/>}<div className="th" style={{ left: `${Math.min(100, Math.max(0, (reward - 1) / 5 * 100))}%` }}/><span style={{ left: 0 }}>1R</span>{!adaptive && <><span style={{ left: `${(low - 1) / 5 * 100}%` }}>{low}R</span><span style={{ left: `${(high - 1) / 5 * 100}%` }}>{high}R</span></>}<span style={{ left: '100%' }}>6R</span></div></div>
        <small className="cx3-lbl">Plan length</small>
        <div className="cx3-seg4" role="radiogroup" aria-label="Plan length">{LENGTHS.map((count) => <button type="button" role="radio" aria-checked={levelCount === count} key={count} disabled={planLocked || count < minimumLength} className={levelCount === count ? 'is-on' : ''} onClick={() => patch({ levelCount: count })}><b>{count}</b>levels</button>)}</div>
        {minimumLength > 1 && <p className="cx3-mut cx3-sm">You have reached Level {minimumLength}, so the plan can’t be shorter than that.</p>}</>)}
      {section('pace', <><span className="cx3-eb">Pace</span><h3>Your goals</h3><p className="cx3-mut cx3-sm">The Goals page makes this challenge's level goals from your pace.</p>
        <ChallengePaceFields setup={setup} patch={patch} levelCount={levelCount} startLevel={current.level || 1} locked/></>)}
      {section('account', <><span className="cx3-eb">Account</span><h3>Where it trades</h3>
        <div className="cx3-acc"><i className="is-gain"/><span><b>{account.name}</b><small>Live balance {fmt(live)}</small></span><em>Linked</em></div>
        <div className="cx3-lockrow"><Lock size={14}/><span>Starting balance <b>{fmt(start)}</b>, captured from this account’s live balance when the challenge started. Deposits never count as growth.</span></div>
        <small className="cx3-lbl">Goals and loss limits for this account are set on the Goals page, under Accounts.</small></>)}
      {section('alerts', <><span className="cx3-eb">Alerts</span><h3>Nudges while you trade</h3><p className="cx3-mut cx3-sm">Saved on this device straight away. They only show for challenge accounts.</p>
        <div className="cx3-alerts">{CHALLENGE_ALERTS.map(([key, label, text]) => <div key={key}><span><b>{label}</b><small>{text}</small></span><Switch on={prefs[key]} label={label} onChange={(on) => setPref(key, on)}/></div>)}</div></>)}
      {section('danger', <><span className="cx3-eb is-loss">Challenge</span><h3>Pause, reset or terminate</h3><p className="cx3-mut cx3-sm">Pause freezes your level. Reset starts again at Level 1. Terminate removes the challenge; your trades and account stay.</p>
        <ChallengeControls name={account.name} paused={!!setup?.paused} live={setup?.liveBalance} level={setup?.activeLevel || 1} money={fmt} busy={savingSetup || deleting}
          onPause={(action) => saveSetup({ ...setup, pauseAction: action })}
          onReset={() => saveSetup({ ...setup, adaptiveStepBack: adaptive ? stepBack : undefined, resetRun: true })}
          onTerminate={async () => { setDeleting(true); try { if (await onDelete()) { setSetup(null); return true; } return false; } finally { setDeleting(false); } }}/></>, 'is-danger')}
      <div className="cx3-foot">{valid ? (dirty ? <span className="is-acc"><Check size={15}/>Unsaved changes. Save to keep them.</span> : <span className="is-gain"><Check size={15}/>Everything checks out.</span>) : <span className="is-warn"><AlertTriangle size={15}/>{issue?.message || 'Check the highlighted settings.'}</span>}<span className="cx3-grow1"/>
        <button type="button" className="cx3-btn" disabled={savingSetup} onClick={() => { setSetup(null); onDone(''); }}>Discard changes</button>
        <button type="button" className="cx3-btn is-pri" disabled={savingSetup || !valid || !dirty} onClick={() => saveSetup({ ...setup, adaptiveStepBack: adaptive ? stepBack : undefined })}><Check size={15}/>{savingSetup ? 'Saving…' : 'Save changes'}</button></div>
    </div>
    <aside className="cx3-card cx3-prev"><span className="cx3-eb">Live preview</span><h3>What changes</h3>
      <PreviewLine before={plan} after={draft}/>
      <div className="cx3-diff">
        <div><span>Final target</span><b>{fmt(draft.at(-1)?.end ?? 0)}</b>{changed(plan.at(-1)?.end, draft.at(-1)?.end) && <small>was {fmt(plan.at(-1)?.end)}</small>}</div>
        <div><span>Level {level} profit target</span><b>{fmt(now?.profit ?? 0)}</b>{changed(was?.profit, now?.profit) && <small>was {fmt(was?.profit)}</small>}</div>
        {!adaptive && <div><span>Level {level} take profit</span><b>{now?.tp ?? '—'} pips</b>{changed(was?.tp, now?.tp) && <small>was {was?.tp}</small>}</div>}
        <div><span>You stay on</span><b>Level {level}</b></div>
      </div>
      <p className="cx3-mut cx3-sm">{planChanged ? 'The dashed line is the plan you have now; the solid line is after your change.' : 'Change the reward or plan length to compare plans here.'}</p>
    </aside>
  </div>;
}
function useMemoPlan(start, mode, levelCount, reward, risk, draw) {
  return useMemo(() => (mode && start > 0 && reward > 0 ? buildChallengePlan(start, mode, levelCount, reward, { adaptiveRiskPct: risk, adaptiveDrawdownPct: draw }) : []), [start, mode, levelCount, reward, risk, draw]);
}
function PreviewLine({ before, after }) {
  const W = 340, H = 120, all = [...before, ...after];
  if (!all.length) return null;
  const lo = Math.log(Math.max(Math.min(...all.map((row) => row.start)), 0.01)), hi = Math.log(Math.max(...all.map((row) => row.end)));
  const path = (rows) => rows.map((row, index) => `${index ? 'L' : 'M'}${(rows.length > 1 ? index / (rows.length - 1) : 0) * W} ${H - 6 - (Math.log(row.end) - lo) / ((hi - lo) || 1) * (H - 14)}`).join(' ');
  const a = after.length ? path(after) : '';
  return <svg className="cx3-pline" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true"><path d={path(before)} className="was" vectorEffect="non-scaling-stroke"/>{a && <path d={a} className="now" vectorEffect="non-scaling-stroke"/>}</svg>;
}

function AlertLayer({ name, alert, plan, fmt, onClose, onOpen }) {
  useEffect(() => { if (alert.kind !== 'pass') return undefined; const timer = setTimeout(onClose, 9000); return () => clearTimeout(timer); }, [alert, onClose]);
  useEffect(() => { const key = (event) => { if (event.key === 'Escape') onClose(); }; document.addEventListener('keydown', key); return () => document.removeEventListener('keydown', key); }, [onClose]);
  const next = plan[alert.to - 1];
  if (alert.kind === 'pass') return portal(<div className="cx3-celeb" role="dialog" aria-modal="true" aria-label="Level passed" onPointerDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section><span className="cx3-burst"><Star size={30}/></span><span className="cx3-eb is-gain">{name} · Level passed</span><h2>Level {alert.from} <ArrowRight size={22}/> <span className="is-gain">{alert.to}</span></h2>
      <p className="cx3-mut">{alert.pnl != null ? `+${fmt(alert.pnl)} closed the level.` : 'A closed trade passed the level.'}</p>
      {next && <div className="cx3-nx"><small>Level {next.level} next trade</small><b>Risk {fmt(next.risk)} · {next.lots.toFixed(2)} lots · pass with {fmt(next.profit)}+</b></div>}
      <div className="cx3-cb"><button type="button" className="cx3-btn" onClick={onClose}>Close</button><button type="button" className="cx3-btn is-pri" onClick={() => onOpen(alert.to)}>Open Level {alert.to}</button></div></section></div>);
  const back = alert.kind === 'back';
  return portal(<div className={`cx3-toast ${back ? 'is-back' : 'is-loss'}`} role="status">
    <span className="cx3-ti">{back ? <Undo2 size={17}/> : '1'}</span>
    <div><b>{name} · {back ? `stepped back to Level ${alert.to}` : `loss 1 of 2 on Level ${alert.level}`}</b>
      <small>{back ? `${alert.cash ? `A ${alert.cash === 'withdrawal' ? 'withdrawal' : 'transfer out'} left the balance below Level ${alert.from}.` : `The rules stepped Level ${alert.from} back.`} ${next ? `Next trade: risk ${fmt(next.risk)} · ${next.lots.toFixed(2)} lots · pass with ${fmt(next.profit)}+.` : ''} One level back is part of the plan. Reset, then take only A+ setups.` : `The next loss steps you back to Level ${Math.max(1, alert.level - 1)}. Take only A+ setups.`}</small>
      {back && <button type="button" className="cx3-link" onClick={() => onOpen(alert.to)}>Open Level {alert.to}</button>}</div>
    <button type="button" className="cx3-x" aria-label="Dismiss" onClick={onClose}><X size={15}/></button>
  </div>);
}
