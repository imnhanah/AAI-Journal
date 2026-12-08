import React, {useMemo} from 'react';
import {currencyExposure, stackedExposure} from './stackedExposure.js';
import './stackedExposure.css';

const tone = (value) => Number(value) > 0 ? 'is-pos' : Number(value) < 0 ? 'is-neg' : '';
const dayLabel = (iso) => {
  const date = new Date(`${iso}T00:00:00`);
  return Number.isNaN(date.getTime()) ? iso : date.toLocaleDateString(undefined, {day: 'numeric', month: 'short'});
};

function Bar({value, max}) {
  const width = max ? Math.min(50, Math.abs(value) / max * 50) : 0;
  return <span className="se-track" aria-hidden="true"><i className={value < 0 ? 'is-neg' : 'is-pos'} style={{left: value >= 0 ? '50%' : `${50 - width}%`, width: `${width}%`}}/></span>;
}

// Days where several trades went the same way, and (with 2+ pairs) net exposure per currency.
export default function StackedExposureCard({trades, money, isRunning, phone = false}) {
  const data = useMemo(() => stackedExposure(trades), [trades]);
  const exposure = useMemo(() => currencyExposure(trades, isRunning), [trades, isRunning]);
  if (!data.singles.days && !data.stacked.days) return null;
  const max = Math.max(1, ...data.recent.map((day) => Math.abs(day.pnl)));
  const avg = (bucket) => bucket.trades ? money(bucket.avg) : '—';
  return (
    <section className={`se ${phone ? 'is-phone' : ''}`} aria-label="Stacked exposure">
      {!phone && <div className="se-head"><span className="se-eb">Stacked exposure</span><h3>{data.title}</h3></div>}
      <div className="se-cmp">
        <div className="se-side is-ok"><small>{phone ? '1 trade' : 'One trade that day'}</small><b className={tone(data.singles.avg)}>{avg(data.singles)}</b><span>per trade · {data.singles.days} day{data.singles.days === 1 ? '' : 's'}{phone ? '' : ` · ${money(data.singles.pnl)} total`}</span></div>
        <div className="se-side is-warn"><small>{phone ? '2–3 same way' : '2+ trades, same direction'}</small><b className={tone(data.stacked.avg)}>{avg(data.stacked)}</b><span>per trade · {data.stacked.days} day{data.stacked.days === 1 ? '' : 's'}{phone ? '' : ` · ${data.stacked.trades} trades · ${money(data.stacked.pnl)} total`}</span></div>
      </div>
      {data.recent.length > 0 && <div className="se-days" aria-label="Recent stacked days">{data.recent.map((day) => (
        <div className="se-day" key={day.date}>
          <span className="se-d">{dayLabel(day.date)}</span>
          <span className="se-pips">{day.dirs.split('').map((c, i) => <i key={i} className={c === 'S' ? 'is-s' : ''}>{c}</i>)}</span>
          <Bar value={day.pnl} max={max}/>
          {!phone && <span className={`se-val ${tone(day.pnl)}`}>{money(day.pnl)}</span>}
        </div>
      ))}</div>}
      <p className="se-note">{data.worst ? <><b>Biggest stack: {dayLabel(data.worst.date)}, {data.worst.dirs.length} {data.worst.dirs[0] === 'S' ? 'sells' : 'buys'}, {money(data.worst.pnl)}.</b> </> : null}{data.enough ? 'Several trades the same way in one day is one bet taken more than once. Small sample, so treat it as a pattern to watch.' : 'This compares once you have at least 3 single-trade days and 3 stacked days.'}</p>
      {exposure.show && <div className="se-fx">
        <span className="se-eb">Currency exposure · {exposure.basis === 'open' ? 'open trades' : 'last trading day'}</span>
        {exposure.rows.map((row) => <div className="se-ex" key={row.code}><b>{row.code}</b><Bar value={row.net} max={Math.max(1, ...exposure.rows.map((r) => Math.abs(r.net)))}/><span>{row.net === 0 ? 'Flat' : `${row.net > 0 ? 'Long' : 'Short'} ×${Math.abs(row.net)}`}</span></div>)}
        {exposure.alert && <p className="se-alert"><b>{exposure.alert.pairs.join(' and ')} are both {exposure.alert.side} {exposure.alert.code}.</b> If {exposure.alert.code} moves against you, they lose together.</p>}
      </div>}
    </section>
  );
}
