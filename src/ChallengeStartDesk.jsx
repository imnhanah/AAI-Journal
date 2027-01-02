import ChallengePaceFields from './ChallengePaceFields.jsx';
import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Check, Minus, Plus, X } from 'lucide-react';
import { buildChallengePlan, challengeFitRange, challengeFundingLimit, challengeModeActivationRule, challengeRewardRange, challengeSetupFits, defaultChallengeReward, snapChallengeReward } from './challengeModel.js';
import { ADAPTIVE_STEP_BACK_RULES, normaliseAdaptiveStepBack } from './challengeRules.js';
import './challengeDeskV3.css';

// Desktop "Start a challenge": a full page in place of the setup side panel, for a new challenge and for
// "Continue with Adaptive". It edits the same `setup` draft as ChallengeSetupWindow and saves through the same
// onSave, so the plan maths and persistence are unchanged. Phones keep ChallengeSetupWindow.
const MODES = {
  risk: ['Fixed risk ladder', 'Loss Limit', 'Each level has a set risk and lot size. One loss bigger than 40% of the level’s risk steps you back a level.'],
  streak: ['Fixed risk ladder', 'Loss Streak', 'Each level has a set risk and lot size. Two losses on the same level step you back a level.'],
  adaptive: ['Sized from your balance', 'Adaptive Risk', 'Each level is sized from your real balance, so risk grows and shrinks with your account. You choose what steps you back.'],

};
const PRESETS = [['Conservative', 5, 25], ['Balanced', 10, 50], ['Aggressive', 15, 60]];
const STEP_BACK = { one: ['One loss', 'Any loss steps back'], two: ['Two losses', 'Second loss on the level'], net: ['Net loss', 'Wins and losses add up'] };
const LENGTHS = [10, 15, 20, 30];
const r1 = (value) => Math.round(value * 10) / 10;

export default function ChallengeStartDesk({ setup, setSetup, currency = 'USD', accounts = [], accountId, onPickAccount, saving, onCancel, onSave, title = 'Start a challenge' }) {
  const sym = currency === 'USD' ? '$' : `${currency} `;
  const fmt = (value) => `${sym}${Number(value || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const patch = (next) => setSetup((current) => ({ ...current, ...next }));
  const start = Number(setup.startingBalance) || 0;
  const mode = setup.mode && MODES[setup.mode] ? setup.mode : null;
  const adaptive = mode === 'adaptive';
  const reward = Number(setup.reward) || 0;
  const levelCount = Number(setup.levelCount) || 30;
  const risk = Number(setup.adaptiveRiskPct), draw = Number(setup.adaptiveDrawdownPct);
  const stepBack = normaliseAdaptiveStepBack(setup.adaptiveStepBack);
  useEffect(() => { const key = (event) => { if (event.key === 'Escape' && !saving) onCancel(); }; document.addEventListener('keydown', key); return () => document.removeEventListener('keydown', key); }, [onCancel, saving]);

  const issue = mode ? challengeModeActivationRule({ mode, reward: adaptive && !(reward > 0) ? null : reward, balance: start, levelCount }) : null;
  const balanceIssue = issue?.kind === 'balance';
  const limit = mode && !adaptive && reward > 0 ? challengeFundingLimit({ mode, reward, balance: start, levelCount }) : null;
  const startLevel = adaptive || !limit ? 1 : limit.fundedLevel;
  const maxStart = Math.floor(levelCount / 2);
  const fit = mode && !adaptive ? challengeFitRange({ mode, balance: start, levelCount }) : null;
  const [low, high] = mode && !adaptive ? challengeRewardRange(mode) : [1, 6];
  const pos = (value) => Math.max(0, Math.min(100, (value - 1) / 5 * 100));
  const plan = useMemo(() => (mode && start > 0 && reward > 0 ? buildChallengePlan(start, mode, levelCount, reward, { adaptiveRiskPct: risk, adaptiveDrawdownPct: draw }) : []), [start, mode, levelCount, reward, risk, draw]);
  const adaptiveValid = !adaptive || (risk > 0 && risk <= 100 && setup.adaptiveDrawdownPct !== '' && draw >= 0 && draw < 100);
  const valid = !!mode && !issue && adaptiveValid && !!setup.name?.trim() && start > 0;
  const fits = useMemo(() => {
    const list = challengeSetupFits({ balance: start }).filter((item) => item.mode !== 'adaptive');
    const score = (item) => Math.abs(item.rewardMin - (reward || item.rewardMin)) * 2 + (item.levelCount === levelCount ? 0 : 1) + (item.mode === mode ? 0 : 3);
    return list.sort((a, b) => score(a) - score(b)).slice(0, 4);
  }, [start, reward, levelCount, mode]);

  const pickMode = (value) => { if (value === mode) return; patch(value === 'adaptive' ? { mode: value, reward: reward >= 1 ? reward : 3, adaptiveRiskPct: setup.adaptiveRiskPct || 10, adaptiveDrawdownPct: setup.adaptiveDrawdownPct || 50, adaptiveStepBack: stepBack } : { mode: value, reward: defaultChallengeReward(value) }); };
  const bump = (delta) => { if (!mode) return; const value = r1((reward || 1) + delta); patch({ reward: adaptive ? Math.max(1, value) : snapChallengeReward(mode, value) }); };
  const applyFit = (item) => patch(item.mode === 'adaptive' ? { mode: 'adaptive', levelCount: item.levelCount, reward: reward >= 1 ? reward : 3, adaptiveRiskPct: setup.adaptiveRiskPct || 10, adaptiveDrawdownPct: setup.adaptiveDrawdownPct || 50, adaptiveStepBack: stepBack } : { mode: item.mode, levelCount: item.levelCount, reward: item.rewardMin });
  const steps = [['Account', start > 0 && !!setup.name?.trim()], ['Mode', !!mode], ['Ladder', !!(mode && reward > 0)], ['Review', valid]];
  const now = steps.findIndex(([, done]) => !done);
  const W = 340, H = 110;
  const ladder = plan.length && !balanceIssue ? (() => { const values = [plan[0].start, ...plan.map((row) => row.end)], lo = Math.log(values[0]), hi = Math.log(values.at(-1)); return values.map((value, index) => `${index ? 'L' : 'M'}${(index / (values.length - 1) * W).toFixed(1)} ${(H - 8 - (Math.log(value) - lo) / ((hi - lo) || 1) * (H - 16)).toFixed(1)}`).join(' '); })() : '';
  const first = plan[Math.max(0, Math.min(plan.length, startLevel) - 1)];

  return <article className="cx3 cx3s" aria-label={title}>
    <header className="cx3s-head"><div><span className="cx3-eb">Grow · Challenge</span><h2>{title}</h2></div>
      <div className="cx3s-steps" aria-label="Setup progress">{steps.map(([label, done], index) => <span key={label} className={done ? 'is-done' : index === now ? 'is-now' : ''}><i>{done ? <Check size={13}/> : index + 1}</i>{label}</span>)}</div>
      <button type="button" className="cx3-btn" onClick={onCancel} disabled={saving}><X size={15}/>Cancel</button></header>
    <div className="cx3s-grid">
      <div className="cx3s-left">
        <section className="cx3-card"><span className="cx3-eb"><b className="cx3s-n">1</b>Account</span><h3>Which account takes the challenge?</h3><p className="cx3-mut cx3-sm">Its live balance becomes your starting balance. Deposits after you start never count as growth.</p>
          {accounts.length > 0 && <div className="cx3s-accs">{accounts.map((item) => <button type="button" key={item.id || 'main'} aria-pressed={item.id === accountId} className={item.id === accountId ? 'is-on' : ''} disabled={accounts.length === 1} onClick={() => onPickAccount?.(item)}><small>{item.group || 'Account'}</small><b>{item.name}</b><em>{fmt(item.balance)}</em><small>live balance</small></button>)}</div>}
          <label className="cx3-fl"><small>Challenge name</small><span className="cx3-in"><input value={setup.name || ''} onChange={(event) => patch({ name: event.target.value })} placeholder="e.g. 3R"/></span></label></section>
        <section className="cx3-card"><span className="cx3-eb"><b className="cx3s-n">2</b>Mode</span><h3>How you step back</h3><p className="cx3-mut cx3-sm">Nothing is picked for you. The mode is fixed once your first trade is linked.</p>
          <div className="cx3s-modes" role="radiogroup" aria-label="Challenge mode">{Object.entries(MODES).map(([key, [kicker, name, text]]) => <button type="button" role="radio" aria-checked={mode === key} key={key} className={mode === key ? 'is-on' : ''} onClick={() => pickMode(key)}><span className="cx3s-ck">{mode === key && <Check size={12}/>}</span><span className="cx3s-mi">{key === 'risk' ? 1 : key === 'streak' ? 2 : 3}</span><small>{kicker}</small><b>{name}</b><span>{text}</span><u>{key === 'adaptive' ? 'From 1R' : `${challengeRewardRange(key)[0]}R – ${challengeRewardRange(key)[1]}R`}</u></button>)}</div>
          {!mode && <p className="cx3s-hint">Choose a mode to continue.</p>}
          {adaptive && <><small className="cx3-lbl">Risk style</small><div className="cx3-sb3">{PRESETS.map(([name, r, d]) => <button type="button" key={name} aria-pressed={risk === r && draw === d} className={risk === r && draw === d ? 'is-on' : ''} onClick={() => patch({ adaptiveRiskPct: r, adaptiveDrawdownPct: d })}><b>{name}</b><small>{r}% risk · {d}% drawdown</small></button>)}</div>
            <div className="cx3-two"><label className="cx3-fl"><small>Risk per trade</small><span className="cx3-in"><input type="number" min="0.01" max="100" step="0.01" value={setup.adaptiveRiskPct} onChange={(event) => patch({ adaptiveRiskPct: event.target.value })}/><em>%</em></span></label><label className="cx3-fl"><small>Maximum drawdown</small><span className="cx3-in"><input type="number" min="0" max="99.99" step="0.01" value={setup.adaptiveDrawdownPct} onChange={(event) => patch({ adaptiveDrawdownPct: event.target.value })}/><em>%</em></span></label></div>
            <small className="cx3-lbl">Step back when</small><div className="cx3-sb3" role="radiogroup" aria-label="Step back rule">{ADAPTIVE_STEP_BACK_RULES.map((rule) => <button type="button" role="radio" aria-checked={stepBack === rule} key={rule} className={stepBack === rule ? 'is-on' : ''} onClick={() => patch({ adaptiveStepBack: rule })}><b>{STEP_BACK[rule][0]}</b><small>{STEP_BACK[rule][1]}</small></button>)}</div></>}
        </section>
        <section className="cx3-card"><span className="cx3-eb"><b className="cx3s-n">3</b>Your ladder</span><h3>Reward and plan length</h3><p className="cx3-mut cx3-sm">Shape the plan. The summary updates as you choose.</p>
          <small className="cx3-lbl">{adaptive ? 'Target (R)' : 'Risk to reward'}</small>
          <div className="cx3-rrow"><button type="button" className="cx3-rb" aria-label="Lower reward" disabled={!mode} onClick={() => bump(-0.1)}><Minus size={16}/></button><div className="cx3-rv">{reward ? `${reward}R` : '—'}</div><button type="button" className="cx3-rb" aria-label="Raise reward" disabled={!mode} onClick={() => bump(0.1)}><Plus size={16}/></button>
            <div className="cx3-slider"><div className="tr"/>{mode && !adaptive && <div className="ok" style={{ left: `${pos(low)}%`, width: `${pos(high) - pos(low)}%` }}/>}{fit && <div className="fit" style={{ left: `${pos(fit.rewardMin)}%`, width: `${pos(Math.min(fit.rewardMax, 6)) - pos(fit.rewardMin)}%` }}/>}{reward > 0 && <div className="th" style={{ left: `${pos(reward)}%` }}/>}<span style={{ left: 0 }}>1R</span>{mode && !adaptive && <><span style={{ left: `${pos(low)}%` }}>{low}R</span><span style={{ left: `${pos(high)}%` }}>{high}R</span></>}<span style={{ left: '100%' }}>6R</span></div></div>
          {mode && !adaptive && <div className="cx3s-leg"><span><i className="is-ok"/>Allowed for this mode</span><span><i className="is-fit"/>{fit ? `Fits your balance (${fit.rewardMin}R+)` : `No reward fits ${levelCount} levels`}</span></div>}
          <ChallengePaceFields setup={setup} patch={patch} levelCount={levelCount} startLevel={startLevel || 1}/>
          <small className="cx3-lbl">Plan length</small>
          <div className="cx3-seg4" role="radiogroup" aria-label="Plan length">{LENGTHS.map((count) => { const ok = !mode || adaptive || !!challengeFitRange({ mode, balance: start, levelCount: count }); return <button type="button" role="radio" aria-checked={levelCount === count} key={count} className={`${levelCount === count ? 'is-on' : ''}${ok ? '' : ' is-no'}`} onClick={() => patch({ levelCount: count })}><b>{count}</b>{ok ? 'levels' : 'won’t fit'}</button>; })}</div>
        </section>
        <div className="cx3-foot">{valid ? <span className="is-gain"><Check size={15}/>Everything checks out.</span> : <span className="is-warn"><AlertTriangle size={15}/>{!mode ? 'Choose a mode to continue.' : balanceIssue ? 'Pick a setup that fits your balance.' : issue?.message || (!setup.name?.trim() ? 'Give the challenge a name.' : 'Check the highlighted settings.')}</span>}<span className="cx3-grow1"/>
          <button type="button" className="cx3-btn" onClick={onCancel} disabled={saving}>Cancel</button>
          <button type="button" className="cx3-btn is-pri" disabled={saving || !valid} onClick={() => onSave({ ...setup, adaptiveStepBack: adaptive ? stepBack : undefined })}><Check size={15}/>{saving ? 'Starting…' : 'Start challenge'}</button></div>
      </div>
      <aside className="cx3-card cx3s-sum"><span className="cx3-eb">Your start</span>
        <div className="cx3s-sb"><small>Starting balance</small><b>{fmt(start)}</b><span>Captured from the live balance when you start</span></div>
        <div className={`cx3s-where${balanceIssue ? ' is-bad' : ''}`}><div><span>{mode ? 'You start on' : 'Choose a mode'}</span><b>{mode ? `Level ${startLevel}` : '—'}</b></div>
          <div className="cx3s-bar" style={{ gridTemplateColumns: `repeat(${levelCount},minmax(0,1fr))` }}>{Array.from({ length: levelCount }, (_, index) => <i key={index} className={mode && index + 1 === Math.min(startLevel, levelCount) ? `is-me${balanceIssue ? ' is-bad' : ''}` : !adaptive && index + 1 <= maxStart ? 'is-ok' : ''}/>)}</div>
          <div className="cx3s-bl"><span>1</span>{!adaptive && <span>Start limit · Level {maxStart}</span>}<span>{levelCount}</span></div></div>
        {balanceIssue && <div className="cx3s-warn"><b>This balance starts past the halfway level</b><p>{fmt(start)} would fund Level {issue.fundedLevel}, but a {levelCount}-level plan can only start up to Level {issue.maxFundedLevel ?? maxStart}. Pick a setup that fits:</p>
          <div className="cx3s-fits">{fits.map((item) => <button type="button" key={`${item.mode}-${item.levelCount}`} onClick={() => applyFit(item)}>{MODES[item.mode][1]} · {item.levelCount} levels · {item.rewardMin}R+</button>)}<button type="button" onClick={() => applyFit({ mode: 'adaptive', levelCount })}>Adaptive Risk</button></div></div>}
        {ladder ? <>
          <svg className="cx3s-lad" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true"><path d={ladder} vectorEffect="non-scaling-stroke"/></svg>
          <div className="cx3-diff">
            <div><span>Plan</span><b>{MODES[mode][1]} · {reward}R · {levelCount} levels</b></div>
            {first && <div><span>First trade risk</span><b>{fmt(first.risk)}</b></div>}
            {first && <div><span>First level target</span><b>{fmt(first.profit)}</b></div>}
            {adaptive && <div><span>Pauses at</span><b>{fmt(start * (1 - draw / 100))}</b></div>}
          </div>
          <div className="cx3-tgt"><small>{adaptive ? 'Goal' : 'Final target'}</small><b>{fmt(plan.at(-1).end)}</b></div>
        </> : <p className="cx3-mut cx3-sm">{mode ? 'Pick a setup that fits to see your ladder.' : 'Choose a mode to see your ladder and final target.'}</p>}
      </aside>
    </div>
  </article>;
}
