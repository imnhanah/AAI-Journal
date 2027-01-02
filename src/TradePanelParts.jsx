import { useState } from 'react';
import { BarChart2, Brain, CheckCircle2, ChevronDown, Clock3, Crosshair, WalletCards } from 'lucide-react';
import './tradePanel.css';
import './logTradeAccounts.css';
import ChallengeTag from './ChallengeTag.jsx';

// Desktop Log trade side panel (redesign): folding chapters, a progress rail, the position tool and mood chips.
// Presentational only; NewTradeModal owns every value.

export const CHAPTER_ICONS = { plan: BarChart2, prices: Crosshair, timing: Clock3, result: WalletCards, process: CheckCircle2, mind: Brain };

export function ChapterRail({ items, onJump }) {
  return <nav className="lt-rail" aria-label="Trade sections">{items.map((item) => <button key={item.id} type="button" className={`is-${item.state}`} onClick={() => onJump(item.id)}><i/>{item.label}</button>)}</nav>;
}

export function Chapter({ id, n, icon, title, sub, summary, done, open, onToggle, bare = false, children }) {
  const Icon = CHAPTER_ICONS[icon] || BarChart2;
  return <section className={`lt-ch${open ? ' is-open' : ''}${done ? ' is-done' : ''}${bare ? ' is-bare' : ''}`} id={`lt-ch-${id}`}>
    <button type="button" className="lt-ch-head" aria-expanded={open} aria-controls={`lt-ch-body-${id}`} onClick={onToggle}>
      <span className="lt-ch-n" aria-hidden="true">{done ? <CheckCircle2 size={15} strokeWidth={2.4}/> : <Icon size={14} strokeWidth={2.2}/>}</span>
      <span className="lt-ch-t"><b><em>{n}</em>{title}</b><small>{sub}</small></span>
      {summary && !open && <span className="lt-ch-sum">{summary}</span>}
      <ChevronDown className="lt-ch-chev" size={16} aria-hidden="true"/>
    </button>
    <div className="lt-ch-fold" id={`lt-ch-body-${id}`}><div className="lt-ch-in"><div className="lt-ch-body">{children}</div></div></div>
  </section>;
}

// One bar from stop to target: red is the risk, green the reward, the pin is the entry.
export function PositionTool({ method, direction, entry, stop, target, stopPips, targetPips, unit = 'pips', riskText, rewardText, rr, chips = [], children }) {
  const price = method === 'price';
  const num = (value) => { const n = Number(value); return Number.isFinite(n) && n > 0 ? n : null; };
  const e = num(entry), s = num(stop), t = num(target);
  const riskD = price ? (e && s ? Math.abs(e - s) : 0) : num(stopPips) || 0;
  const rewardD = price ? (e && t ? Math.abs(t - e) : 0) : num(targetPips) || 0;
  const total = riskD + rewardD;
  const split = total > 0 ? Math.min(92, Math.max(8, riskD / total * 100)) : 50;
  const show = (value) => value == null ? '—' : String(value);
  const empty = !(riskD > 0);
  return <div className={`lt-pos${empty ? ' is-empty' : ''}`} data-direction={direction}>
    <div className="lt-pos-row">
      <div className="lt-pos-end is-sl"><small>Stop</small><b>{price ? show(s) : stopPips ? `${stopPips} ${unit}` : '—'}</b>{riskText && <em>{riskText}</em>}</div>
      <div className="lt-pos-mid"><small>Entry</small><b>{price ? show(e) : 'Market'}</b></div>
      <div className="lt-pos-end is-tp"><small>Target</small><b>{price ? show(t) : targetPips ? `${targetPips} ${unit}` : '—'}</b>{rewardText && <em>{rewardText}</em>}</div>
    </div>
    <div className="lt-track" aria-hidden="true"><span className="is-sl" style={{ width: `${split}%` }}/><span className="is-tp" style={{ width: `${100 - split}%` }}/><i style={{ left: `${split}%` }}/></div>
    <div className="lt-pos-chips">
      <span className="is-rr"><b>{rr == null ? '—' : `${rr}R`}</b> planned</span>
      {chips.filter(Boolean).map(([label, value]) => <span key={label}><small>{label}</small><b>{value}</b></span>)}
    </div>
    {empty && <p className="lt-pos-hint">Add an entry and a stop loss in Prices to see the trade's shape.</p>}
    {children}
  </div>;
}

export function MoodChips({ label, value, options, onChange }) {
  return <div className="lt-moods" role="radiogroup" aria-label={label}>
    <span className="lt-moods-l">{label}</span>
    <div>{options.map((mood) => <button key={mood} type="button" role="radio" aria-checked={value === mood} className={value === mood ? 'is-on' : ''} onClick={() => onChange(mood)}>{mood}</button>)}</div>
  </div>;
}

// Log trade accounts: plain name cards to pick accounts, then one result row per account.
// Challenge risk and target appear only on the result row, as Stop and Target quick fills.
const accountInitials = (name) => String(name || 'Account').replace(/[^\p{L}\p{N}]/gu, '').slice(0, 2).toUpperCase() || 'AC';

export function AccountPicks({ accounts, selected, onToggle }) {
  return <div className="la-picks" role="group" aria-label="Accounts that took this trade">{accounts.map((account, index) => {
    const on = selected.has(account.id), locked = Boolean(account.lockedReason);
    return <button key={account.id} type="button" className={`la-pick a${index % 3}${on ? ' is-on' : ''}${locked ? ' is-locked' : ''}`} aria-pressed={on} disabled={locked} title={account.lockedReason || undefined} onClick={() => onToggle(account, !on)}>
      <span className="la-av" aria-hidden="true">{accountInitials(account.name)}</span>
      <span className="la-pick-tx"><b>{account.name}</b>{locked ? <small>Locked · {account.lockedReason}</small> : <ChallengeTag id={account.id}/>}</span>
      <span className="la-ck" aria-hidden="true">✓</span>
    </button>;
  })}</div>;
}

const cleanAmount = (value, signed) => { let text = String(value).replace(/\u2212/g, '-').replace(signed ? /[^\d.-]/g : /[^\d.]/g, ''); if (signed) text = text.replace(/(?!^)-/g, ''); return text; };

export function ResultRow({ id, name, tagId = null, index = 0, challenge = null, gross, commission, swap, money, onGross, onCommission, onSwap }) {
  const [costsOpen, setCostsOpen] = useState(false);
  const blank = gross === '' || gross == null || gross === '-';
  const net = blank ? null : (Number(gross) || 0) - (Number(commission) || 0) - (Number(swap) || 0);
  const status = net == null ? ['is-run', 'Running'] : net > 0 ? ['is-win', 'Won'] : net < 0 ? ['is-loss', 'Lost'] : ['is-be', 'Break-even'];
  const showCosts = costsOpen || Number(commission) || Number(swap);
  return <div className={`la-row a${index % 3}`}>
    <i className="la-edge" aria-hidden="true"/>
    <div className="la-body">
      <div className="la-top"><span className="la-av" aria-hidden="true">{accountInitials(name)}</span><span className="la-name"><b>{name}</b>{tagId ? <ChallengeTag id={tagId} level={challenge?.level}/> : challenge && <small>Challenge · Level {challenge.level}</small>}</span><span className={`la-st ${status[0]}`}>{status[1]}</span></div>
      <div className="la-ent">
        <label className="la-f"><small>Gross P&amp;L</small><span className="la-amt"><span aria-hidden="true">$</span><input id={id} inputMode="decimal" placeholder="0.00" aria-label={`${name} gross P&L`} value={gross ?? ''} onChange={(event) => onGross(cleanAmount(event.target.value, true))}/></span></label>
        <span className="la-net"><small>Net</small><b className={net == null || net === 0 ? 'is-muted' : net > 0 ? 'is-gain' : 'is-loss'}>{net == null ? '—' : money(net)}</b></span>
      </div>
      {challenge && <div className="la-quick"><button type="button" onClick={() => onGross((-Math.abs(challenge.risk)).toFixed(2))}>Stop <b className="is-loss">{money(-Math.abs(challenge.risk))}</b></button><button type="button" onClick={() => onGross(Math.abs(challenge.target).toFixed(2))}>Target <b className="is-gain">{money(Math.abs(challenge.target))}</b></button></div>}
      <div className="la-costs">{showCosts ? <><label>Commission <input inputMode="decimal" placeholder="0" aria-label={`${name} commission`} value={commission ?? ''} onChange={(event) => onCommission(cleanAmount(event.target.value, false))}/></label><label>Swap <input inputMode="decimal" placeholder="0" aria-label={`${name} swap`} value={swap ?? ''} onChange={(event) => onSwap(cleanAmount(event.target.value, true))}/></label></> : <button type="button" className="la-tog" onClick={() => setCostsOpen(true)}>+ Add commission or swap</button>}</div>
    </div>
  </div>;
}

// Log trade risk card: the money at risk with a ring for how much of the account it is, the level, and the
// lot size from the stop entered in Prices & risk (no prices here). Several accounts sit side by side.
const RING_R = 27, RING_C = 2 * Math.PI * RING_R;
export function RiskRing({ pct }) {
  const value = Math.max(0, Math.min(100, Number(pct) || 0));
  return <div className="lt-rk-ring" aria-hidden="true"><svg viewBox="0 0 62 62"><circle className="is-bg" cx="31" cy="31" r={RING_R}/><circle className="is-on" cx="31" cy="31" r={RING_R} strokeDasharray={`${RING_C * Math.min(value, 100) / 100} ${RING_C}`}/></svg><b>{value >= 10 ? value.toFixed(0) : value.toFixed(1)}%</b></div>;
}
export function RiskCard({ single = null, tiles = [] }) {
  if (tiles.length > 1) return <div className={`lt-rk-tiles is-n${Math.min(tiles.length, 4)}`} role="list" aria-label="Risk per account">
    {tiles.map(tile => <div key={tile.key} className="lt-rk-tile" role="listitem">
      <div className="lt-rk-th"><i>{tile.tag}</i><span>{tile.level}</span></div>
      <div className="lt-rk-tr">{tile.risk}<small>{tile.pct}</small></div>
      {tile.lots != null ? <div className="lt-rk-tl"><span>Lots</span><b>{tile.lots}</b></div> : <div className="lt-rk-bar"><i style={{ width: `${Math.min(100, (parseFloat(tile.pct) || 0) * 5)}%` }}/></div>}
    </div>)}
  </div>;
  if (!single) return null;
  return <div className={`lt-rk-main${single.lots != null ? '' : ' is-nolots'}`}>
    <RiskRing pct={single.pct}/>
    <div className="lt-rk-amt"><small>{single.lots != null ? 'You’re risking' : 'Risk on this trade'}{single.level ? ` · ${single.level}` : ''}</small><b>{single.risk}</b></div>
    {single.lots != null && <div className="lt-rk-lots"><small>Lot size</small><b>{single.lots}</b></div>}
  </div>;
}
