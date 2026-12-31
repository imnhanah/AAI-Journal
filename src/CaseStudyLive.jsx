import { useMemo, useState } from 'react';
import { Link2 } from 'lucide-react';
import { backtestStats, formatPercent, formatR } from './caseStudyBacktest.js';
import { normaliseLiveTags } from './caseStudyBacktest.js';
import { LIVE_TARGET, columnValues, liveBacktestTrades, liveGroups, liveVerdict } from './caseStudyLive.js';
import './caseStudyLive.css';

const rClass = (value) => (value > 0 ? 'is-gain' : value < 0 ? 'is-loss' : 'is-mut');
const day = (date) => { const d = new Date(`${date}T00:00:00`); return Number.isNaN(d.getTime()) ? date : d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }); };

function Pair({ label, bt, live, liveClass = '' }) {
  return <div className="csl-pair"><small>{label}</small><div><span>Backtest</span><b>{bt}</b></div><div><span>Live</span><b className={liveClass}>{live}</b></div></div>;
}

// Live trades linked to the study, set against its backtest.
export default function CaseStudyLive({ bt, trades = [], readOnly = false, onChange, onLinkTrades }) {
  const groupColumns = bt.columns.filter((column) => column.group);
  const [columnId, setColumnId] = useState(() => (groupColumns.find((column) => /phase/i.test(column.label)) || groupColumns[0])?.id || '');
  const live = useMemo(() => liveBacktestTrades(trades, bt), [trades, bt]);
  const closed = live.filter((trade) => typeof trade.r === 'number');
  const btStats = backtestStats(bt.trades), liveStats = backtestStats(closed);
  const column = groupColumns.find((item) => item.id === columnId) || groupColumns[0];
  const groups = column ? liveGroups(bt, live, column.id) : null;
  const values = column ? columnValues(bt, column.id) : [];
  const setTag = (tradeId, value) => {
    if (readOnly || !column) return;
    const tags = normaliseLiveTags(bt.liveTags, bt.columns);
    const current = { ...(tags[tradeId] || {}) };
    if (value) current[column.id] = value; else delete current[column.id];
    const next = { ...tags };
    if (Object.keys(current).length) next[tradeId] = current; else delete next[tradeId];
    onChange?.({ liveTags: next });
  };
  const newest = [...live].reverse();
  return <div className="csl">
    <div className="csbt-card csl-head">
      <div className="csl-top">
        <div><small className="csl-eb">Live vs backtest</small><h4>{live.length ? `${live.length} live trade${live.length === 1 ? '' : 's'} linked` : 'No live trades linked yet'}</h4><p>Live trades come from this study's Links. Each result is that trade's own R, so accounts of any size compare fairly.</p></div>
        {!readOnly && onLinkTrades && <button type="button" className="csbt-btn" onClick={onLinkTrades}><Link2 size={14}/>Link live trades</button>}
      </div>
      {closed.length > 0 && <div className="csl-pairs">
        <Pair label="Trades" bt={btStats.count} live={liveStats.count}/>
        <Pair label="Win rate" bt={formatPercent(btStats.winRate)} live={formatPercent(liveStats.winRate)} liveClass={liveStats.winRate < btStats.winRate - 0.05 ? 'is-warn' : ''}/>
        <Pair label="Per trade" bt={formatR(btStats.average, 2)} live={formatR(liveStats.average, 2)} liveClass={rClass(liveStats.average)}/>
        <Pair label="Net" bt={formatR(btStats.total)} live={formatR(liveStats.total, 2)} liveClass={rClass(liveStats.total)}/>
        <Pair label="Max drawdown" bt={formatR(btStats.drawdown)} live={formatR(liveStats.drawdown, 2)} liveClass={liveStats.drawdown < btStats.drawdown ? 'is-loss' : ''}/>
      </div>}
      <p className="csl-verdict">{liveVerdict(btStats, liveStats)}</p>
    </div>

    {column && closed.length > 0 && <div className="csbt-card">
      <div className="csl-top"><small className="csl-eb">By {column.label} · backtest next to live</small>
        {groupColumns.length > 1 && <div className="csl-seg" role="tablist" aria-label="Compare by">{groupColumns.map((item) => <button key={item.id} type="button" role="tab" aria-selected={item.id === column.id} className={item.id === column.id ? 'is-on' : ''} onClick={() => setColumnId(item.id)}>{item.label}</button>)}</div>}
      </div>
      <div className="csl-table" role="table">
        <div className="csl-tr is-head" role="row"><span>{column.label}</span><span>Backtest</span><span>Live</span><span>Live win rate</span><span>Live per trade</span><span>Toward {LIVE_TARGET}</span></div>
        {groups.rows.map((row) => <div className="csl-tr" role="row" key={row.value}>
          <b>{row.value}</b>
          <span>{row.backtest.count} · {formatPercent(row.backtest.winRate)} · {formatR(row.backtest.average, 2)}</span>
          <span>{row.live.count}</span>
          <span>{row.live.count ? formatPercent(row.live.winRate) : '—'}</span>
          <span className={row.live.count ? rClass(row.live.average) : ''}>{row.live.count ? formatR(row.live.average, 2) : '—'}</span>
          <span className="csl-prog"><i className="csl-track"><em data-chart-fill="horizontal" style={{ width: `${Math.min(100, row.live.count / LIVE_TARGET * 100)}%` }}/></i>{row.live.count}/{LIVE_TARGET}</span>
        </div>)}
        {groups.unset > 0 && <div className="csl-tr is-unset" role="row"><b>Not set</b><span>—</span><span>{groups.unset}</span><span className="csl-span">{readOnly ? 'Not tagged yet' : `Pick a ${column.label} for these below`}</span></div>}
      </div>
    </div>}

    {column && live.length > 0 && <div className="csbt-card">
      <div className="csl-top"><small className="csl-eb">Live trades</small></div>
      <div className="csl-list">{newest.map((trade) => {
        const current = trade.fields[column.id] || '';
        return <div className="csl-row" key={trade.id}>
          <span className="csl-when">{day(trade.date)}</span><b>{trade.asset || 'Trade'}</b><small>{trade.side}</small>
          <b className={typeof trade.r === 'number' ? rClass(trade.r) : 'is-mut'}>{typeof trade.r === 'number' ? formatR(trade.r, 2) : 'Running'}</b>
          {readOnly ? <span className="csl-tag">{current || '—'}</span> : <div className="csl-chips" role="radiogroup" aria-label={`${column.label} for ${trade.asset} ${day(trade.date)}`}>
            <em>{column.label}</em>
            {values.map((value) => <button key={value} type="button" role="radio" aria-checked={current === value} className={current === value ? 'is-on' : ''} title={current === value && trade.guessed[column.id] ? 'Filled from the trade' : undefined} onClick={() => setTag(trade.id, current === value && !trade.guessed[column.id] ? '' : value)}>{value}</button>)}
          </div>}
        </div>;
      })}</div>
      <p className="csl-hint">{values.length ? `A ${column.label} fills itself when the trade's entry type names one of its values. Tags are saved in this study; the trades themselves don't change.` : `Your backtest has no ${column.label} values yet.`}</p>
    </div>}
  </div>;
}
