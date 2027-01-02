// Analytics › Risk & growth: balance against the goals path, for all accounts or the one picked.
import {useEffect, useMemo, useState} from 'react';
import {readStore} from './goalsModel.js';
import {loadUserGoals} from './goalsCloud.js';
import {collectTradingAccounts} from './goalsAccounts.js';
import {withChallengeGoals} from './challengeGoals.js';
import {accountGrowth, asGrowthPct, combinedGrowth} from './goalPaths.js';
import './growthGoals.css';

const MONTHS = ['Start', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const TONES = ['var(--accent)', 'var(--tj-amber)', 'var(--tj-purple)', 'var(--muted)'];

// Goals are read here, never changed: the saved copy on this device first, then the account's copy.
function useGoalsList(userId) {
  const [goals, setGoals] = useState(() => readStore(userId).goals);
  useEffect(() => {
    let live = true;
    loadUserGoals(userId).then(r => { if (live && Array.isArray(r?.data?.goals)) setGoals(r.data.goals); }, () => {});
    return () => { live = false; };
  }, [userId]);
  return goals;
}

export default function GrowthGoalsCard({workspace, selectedBalanceId = '', userId, challengeProgress = null, year, money, hold = null}) {
  const goals = useGoalsList(userId);
  const [mode, setMode] = useState('sum');
  const list = useMemo(() => {
    const accounts = collectTradingAccounts([workspace]).filter(a => !selectedBalanceId || a.balanceId === selectedBalanceId);
    const merged = withChallengeGoals(goals, accounts, challengeProgress, [year]);
    return accounts.map(a => accountGrowth(a, merged, year));
  }, [workspace, selectedBalanceId, goals, challengeProgress, year]);
  if (!list.length) return null;
  const several = list.length > 1, mixed = new Set(list.map(a => a.currency)).size > 1;
  const each = several && (mode === 'each' || mixed);
  const series = each ? list.map(asGrowthPct) : [several ? combinedGrowth(list) : list[0]];
  const pct = each, single = !several;
  const values = series.flatMap(s => [...s.real, ...(s.hasGoals ? s.goal : [])]).filter(Number.isFinite);
  let lo = Math.min(...values), hi = Math.max(...values);
  if (pct) { lo = Math.min(0, lo); hi = Math.max(1, hi) * 1.05; } else { lo = Math.max(0.01, lo * 0.9); hi = Math.max(lo * 1.2, hi * 1.05); }
  const log = !pct && hi / lo > 8;
  const X = i => 64 + i * (896 / 12);
  const Y = v => log ? 250 - Math.log10(Math.max(v, lo) / lo) / Math.log10(hi / lo) * 220 : 250 - (v - lo) / (hi - lo || 1) * 220;
  const ticks = log ? [lo, Math.sqrt(lo * hi), hi] : [lo, (lo + hi) / 2, hi];
  const fmt = v => pct ? `${Math.round(v)}%` : money(v);
  const first = series[0], at = first.real.length - 1, now = first.real[at], want = first.goal[at], diff = now - want;
  const goalsAny = series.some(s => s.hasGoals);
  return <section className="an2-card an2-pad gg-card">
    <div className="an2-sh"><div><h3>Growth against your goals</h3><small>{each ? 'Each account as % growth from its own start, so different sizes compare fairly.' : several ? 'All accounts added together, against their goals added up month by month.' : first.challenge ? 'The path is this challenge\'s level pace.' : 'The path steps up by each month\'s goal.'}</small></div>
      {several && !mixed && <div className="an2-seg" role="group" aria-label="Growth view">{[['sum', 'Combined'], ['each', 'Each account']].map(([k, n]) => <button type="button" key={k} className={mode === k ? 'is-on' : ''} aria-pressed={mode === k} onClick={() => setMode(k)}>{n}</button>)}</div>}</div>
    <svg className="gg-chart" viewBox="0 0 1000 284" role="img" aria-label="Balance against the goals path">
      {ticks.map((v, i) => <g key={i}><line x1="64" x2="960" y1={Y(v)} y2={Y(v)} className="gg-grid"/><text x="56" y={Y(v) + 4} textAnchor="end" className="gg-ax">{fmt(v)}</text></g>)}
      {MONTHS.map((m, i) => <text key={m} x={X(i)} y="276" textAnchor="middle" className="gg-ax">{m}</text>)}
      {series.map((s, k) => { const tone = each ? TONES[k % TONES.length] : 'var(--accent)'; const line = s.real.map((v, i) => `${i ? 'L' : 'M'}${X(i)} ${Y(v)}`).join('');
        return <g key={s.id}>
          {s.hasGoals && <path d={s.goal.map((v, i) => i ? `H${X(i)}V${Y(v)}` : `M${X(0)} ${Y(v)}`).join('')} className="gg-goal" style={{stroke: tone}}/>}
          {!each && <path d={`${line}L${X(s.real.length - 1)} 250L${X(0)} 250Z`} className="gg-area"/>}
          <path d={line} className="gg-real" style={{stroke: tone}}/>
          {s.real.map((v, i) => <circle key={i} cx={X(i)} cy={Y(v)} r="4.5" style={{fill: tone}}/>)}
          {single && s.hasGoals && s.labels.map((l, i) => l ? <text key={i} x={X(i + 1) - 5} y={Y(s.goal[i + 1]) - 7} textAnchor="end" className="gg-lb">{l.replace(/^Reach Level /, 'L').replace(/^Finish Level /, 'L')}</text> : null)}
        </g>; })}
    </svg>
    <div className="gg-leg">{each ? list.map((a, k) => <span key={a.id}><i style={{background: TONES[k % TONES.length]}}/>{a.name}</span>) : <span><i/>Balance</span>}{goalsAny && <span><i className="is-path"/>Goals path</span>}</div>
    {!goalsAny && <p className="an2-mut an2-sml">Add a monthly goal on the Goals page to see your path here.</p>}
    <div className="gg-read">{each ? series.map((s, k) => { const n = s.real[s.real.length - 1], w = s.goal[s.real.length - 1], d = n - w; return <div key={s.id}><small>{s.name}</small><b className={s.hasGoals ? (d >= 0 ? 'is-up' : 'is-dn') : ''}>{s.hasGoals ? `${d >= 0 ? '+' : ''}${d.toFixed(1)} pts` : `${n >= 0 ? '+' : ''}${n.toFixed(1)}%`}</b><span>{s.hasGoals ? (d >= 0 ? 'ahead of its goals' : 'behind its goals') : 'growth this year'}</span></div>; })
      : <><div><small>Now</small><b>{money(now)}</b><span>{MONTHS[at] === 'Start' ? 'Start of the year' : `End of ${MONTHS[at]}`}</span></div>
        {first.hasGoals && <><div><small>Goals path</small><b>{money(want)}</b><span>Where your goals put you</span></div>
        <div><small>Against goals</small><b className={diff >= 0 ? 'is-up' : 'is-dn'}>{diff >= 0 ? '+' : '−'}{money(Math.abs(diff))}</b><span>{diff >= 0 ? 'ahead' : 'behind'}</span></div></>}</>}
      {hold && <><div><small>Winning trade hold</small><b>{hold.format(hold.win)}</b><span>{hold.winCount} timed winners</span></div><div><small>Losing trade hold</small><b>{hold.format(hold.loss)}</b><span>{hold.lossCount} timed losers</span></div></>}
    </div>
  </section>;
}
