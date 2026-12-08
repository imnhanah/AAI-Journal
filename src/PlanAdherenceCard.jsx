import React, {useMemo} from 'react';
import {planAdherence, MIN_SIDE} from './planAdherence.js';
import './planAdherence.css';

const tone = (value) => Number(value) > 0 ? 'is-pos' : Number(value) < 0 ? 'is-neg' : '';

// Reads the rule checks already ticked on each trade. `money` formats a signed amount.
export default function PlanAdherenceCard({trades, money, phone = false, className = ''}) {
  const data = useMemo(() => planAdherence(trades), [trades]);
  const pct = data.total ? Math.round(data.checked / data.total * 100) : 0;
  const side = (label, kind, value) => (
    <div className={`pa-side is-${kind}`}>
      <small>{label}</small>
      <b className={tone(value.pnl)}>{value.n ? money(value.pnl) : '—'}</b>
      <span>{value.n} trade{value.n === 1 ? '' : 's'}{value.n ? ` · ${value.winRate}% win rate` : ''}</span>
    </div>
  );
  let note;
  if (!data.checked) note = <><b>No rule checks yet.</b> Tick your rules when you log a trade and this card will compare the results.</>;
  else if (!data.enough) note = <><b>{data.followed.n < MIN_SIDE && data.missed.n < MIN_SIDE ? 'Not enough trades on either side.' : `Only ${Math.min(data.followed.n, data.missed.n)} trade${Math.min(data.followed.n, data.missed.n) === 1 ? '' : 's'} on one side.`}</b> The comparison turns on once each side has at least {MIN_SIDE} trades.</>;
  else if (data.followed.pnl > data.missed.pnl) note = <><b>Trades with every rule ticked made {money(data.followed.pnl - data.missed.pnl)} more in total.</b>{data.topMissed && <> Your most-missed rule: {data.topMissed.name}.</>}</>;
  else note = <><b>Ticked and missed trades are not separating yet.</b>{data.topMissed && <> Your most-missed rule: {data.topMissed.name}.</>}</>;
  return (
    <section className={`pa ${phone ? 'is-phone' : ''} ${className}`.trim()} aria-label="Plan adherence">
      {!phone && <div className="pa-head">
        <div><span className="pa-eb">Plan adherence</span><h3>{data.title}</h3></div>
        <span className="pa-pill">{data.checked} of {data.total} trades checked</span>
      </div>}
      {phone && <div className="pa-big"><b>{pct}%</b><span>of trades have rule checks</span></div>}
      {phone && data.recent.length > 0 && <div className="pa-dots" aria-label="Recent trades">{data.recent.map((kind, index) => <i key={index} className={`is-${kind}`}/>)}</div>}
      <div className="pa-cmp">
        {side(phone ? 'Ticked' : 'Every rule ticked', 'ok', data.followed)}
        {side(phone ? 'Missed' : 'A rule missed', 'miss', data.missed)}
      </div>
      {!phone && <div className="pa-cov"><span>Rule checks cover {pct}% of your trades{data.unchecked ? ` · ${data.unchecked} unchecked` : ''}</span><div className="pa-bar" aria-hidden="true"><i className="is-a" style={{width: `${data.total ? data.followed.n / data.total * 100 : 0}%`}}/><i className="is-b" style={{width: `${data.total ? data.missed.n / data.total * 100 : 0}%`}}/></div></div>}
      <p className="pa-note">{note}</p>
    </section>
  );
}
