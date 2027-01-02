import React, {useState} from 'react';
import {accountLossGuardrails} from './accountRisk.js';
import {scopeChallengeAccount} from './challengeLifecycle.js';
import {accountLabel} from './goalsAccounts.js';
import {Sheet, cx, money} from './goalsUi.jsx';
import {currencySymbol} from './goalsModel.js';
import './goalsLimits.css';

// Loss limits on Goals › Accounts. The limits are the same daily and monthly loss limits that lock trading
// (accountRisk.js); this file only reads them for one Goals account and edits them through onSaveGoals.

// The workspace or per-account record the Goals account came from, scoped the way the guardrails expect.
export function limitsFor(account, workspaces = []) {
  const ws = workspaces.find((item) => item.id === account?.workspaceId);
  if (!ws) return null;
  const balance = account.balanceId ? (ws.balances || []).find((item) => item.id === account.balanceId) : null;
  try { return accountLossGuardrails(balance ? scopeChallengeAccount(ws, balance) : ws); } catch { return null; }
}

const nextMonthStart = (now) => new Date(now.getFullYear(), now.getMonth() + 1, 1).toLocaleDateString(undefined, {day: 'numeric', month: 'long'});
const toneOf = (pct) => pct >= 100 ? 'is-hit' : pct >= 70 ? 'is-near' : 'is-ok';

export function LimitsPill({g, now}) {
  if (!g || !(g.dailyLossLimitPct > 0 || g.monthlyLossLimitPct > 0)) return null;
  const locked = g.dailyLossHit || g.monthlyLossHit;
  return <span className={cx('tj-gl-pill', locked && 'is-locked')}><i/>{locked ? (g.monthlyLossHit ? `Locked until ${nextMonthStart(now)}` : 'Locked until tomorrow') : 'Trading open'}</span>;
}

function Meter({label, pct, used, cap, hit, sym, reset}) {
  const share = cap > 0 ? Math.min(100, used / cap * 100) : 0, tone = hit ? 'is-hit' : toneOf(share);
  return <div className={cx('tj-gl-m', tone)}>
    <div className="t"><span>{label} · {pct}% limit</span>{hit ? <span className="is-hit"><b>Limit reached</b></span> : <span><b>{money(Math.max(0, cap - used), sym)}</b> <em>left of {money(cap, sym)}</em></span>}</div>
    <div className="tj-gl-bar"><u style={{width: `${Math.max(2, hit ? 100 : share)}%`}}/><i/></div>
    <div className="f">{money(used, sym)} lost · {reset}</div>
  </div>;
}

// "Loss room" strip along the bottom of the account's main card.
export function LossRoom({g, sym, now, onEdit, readOnly}) {
  if (!g) return null;
  const on = g.dailyLossLimitPct > 0 || g.monthlyLossLimitPct > 0;
  return <div className="tj-gl-room">
    <small>Loss room<b>before trading locks</b></small>
    {on ? <>
      {g.dailyLossLimitPct > 0 ? <Meter label="Today" pct={g.dailyLossLimitPct} used={Math.max(0, -(g.dailyPnl || 0))} cap={g.dailyLossCap || 0} hit={g.dailyLossHit} sym={sym} reset="resets tomorrow"/> : <div className="tj-gl-off">No daily limit</div>}
      {g.monthlyLossLimitPct > 0 ? <Meter label="This month" pct={g.monthlyLossLimitPct} used={Math.max(0, -(g.monthlyPnl || 0))} cap={g.monthlyLossCap || 0} hit={g.monthlyLossHit} sym={sym} reset={`resets ${nextMonthStart(now)}`}/> : <div className="tj-gl-off">No monthly limit</div>}
    </> : <div className="tj-gl-none"><span>No loss limits set on this account.</span>{!readOnly && <button type="button" onClick={onEdit}>Set limits ›</button>}</div>}
  </div>;
}

// Daily and monthly limits as percent ⇄ amount of the balance the guardrails measure from.
export function LossLimitsSheet({account, g, open, onClose, onSave}) {
  const base = g?.guardrailBalance || 0;
  const start = () => ({daily: String(g?.dailyLossLimitPct || 0), monthly: String(g?.monthlyLossLimitPct || 0)});
  const [draft, setDraft] = useState(start);
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const [seen, setSeen] = useState(open);
  if (open && !seen) { setSeen(true); setDraft(start()); setError(''); }
  if (!open && seen) setSeen(false);
  if (!account) return null;
  const cur = currencySymbol(account.baseCurrency);
  const locked = !!(g?.dailyLossHit || g?.monthlyLossHit);
  const valid = !locked && ['daily', 'monthly'].every((key) => { const n = Number(draft[key]); return Number.isFinite(n) && n >= 0 && n <= 100; });
  const row = (key, label, hint) => {
    const pct = draft[key], amount = base > 0 && Number(pct) > 0 ? +(base * Number(pct) / 100).toFixed(2) : '';
    return <div className="tj-gl-row">
      <div><b>{label}</b><small>{hint}</small></div>
      <label className="tj-gl-in"><input inputMode="decimal" aria-label={`${label} percent`} disabled={locked} value={pct} onChange={(event) => setDraft({...draft, [key]: event.target.value})}/><em>%</em></label>
      <span className="tj-gl-x">⇄</span>
      <label className="tj-gl-in"><em>{cur}</em><input inputMode="decimal" aria-label={`${label} amount`} value={amount} disabled={locked || !(base > 0)} onChange={(event) => { const n = Number(event.target.value); setDraft({...draft, [key]: base > 0 && Number.isFinite(n) ? String(+(n / base * 100).toFixed(2)) : draft[key]}); }}/></label>
    </div>;
  };
  const save = async () => {
    setBusy(true); setError('');
    try { const result = await onSave(account, {dailyLossLimitPct: Number(draft.daily) || 0, monthlyLossLimitPct: Number(draft.monthly) || 0}); if (result?.error) setError(result.error); else onClose(); }
    finally { setBusy(false); }
  };
  return <Sheet open={open} onClose={onClose} title="Loss limits" subtitle={accountLabel(account)} wide footer={<button type="button" className="tj-goals-save" disabled={busy || !valid} onClick={save}>{busy ? 'Saving…' : 'Save'}</button>}>
    {locked && <p className="tj-goals-hint" role="status" style={{marginTop: 0, color: 'var(--tj-red)'}}>A limit has locked this account. You can change the limits after it resets, so a lock can’t be undone by loosening it.</p>}
    <p className="tj-goals-hint" style={{marginTop: 0}}>When a limit is reached, trading on this account pauses until it resets. Trade plans stay open, and deposits don’t clear a limit. Set 0 to turn one off.</p>
    {row('daily', 'Daily loss limit', 'Resets every day')}
    {row('monthly', 'Monthly loss limit', 'Resets on the 1st of each month')}
    <div className="tj-goals-hint">Amounts follow your {money(base, cur)} balance.</div>
    {error && <div className="tj-goals-hint" role="alert" style={{color: 'var(--tj-red)'}}>{error}</div>}
  </Sheet>;
}
