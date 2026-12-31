import {formatHighlightDate} from './yearHighlights.js';
import './yearHighlights.css';

const tone = (value) => (value < 0 ? 'is-loss' : 'is-gain');

function Moments({h, money}) {
  const items = [
    h.bestDay && {mark: '★', title: 'Best day', sub: formatHighlightDate(h.bestDay.date), value: money(h.bestDay.pnl, true), tone: 'is-gain'},
    h.worstDay && {mark: '↓', title: 'Toughest day', sub: formatHighlightDate(h.worstDay.date), value: money(h.worstDay.pnl, true), tone: 'is-loss'},
    h.bestRun > 0 && {mark: String(h.bestRun), title: 'Best run', sub: 'Wins in a row', value: `${h.bestRun} win${h.bestRun === 1 ? '' : 's'}`},
    {mark: '1', title: 'First trade', sub: formatHighlightDate(h.firstDate), value: `${h.daysTraded} day${h.daysTraded === 1 ? '' : 's'} traded`},
  ].filter(Boolean);
  return <div className="yh-moments">{items.map((item) => (
    <div key={item.title} className="yh-moment">
      <span className={`yh-dot ${item.tone === 'is-loss' ? 'is-loss' : ''}`} aria-hidden="true">{item.mark}</span>
      <div><b>{item.title}</b><small>{item.sub}</small><strong className={item.tone || ''}>{item.value}</strong></div>
    </div>
  ))}</div>;
}

function Rows({items, money, fill, note}) {
  return <div className="yh-rows">{items.map((item) => (
    <div key={item.name} className="yh-row">
      <span className="yh-name">{item.name}</span>
      <span className={`yh-val ${tone(item.pnl)}`}>{money(item.pnl, true)}</span>
      <span className="yh-track"><i data-chart-fill="horizontal" style={{width: `${Math.max(0, Math.min(100, fill(item)))}%`}}/></span>
      <small>{note(item)}</small>
    </div>
  ))}</div>;
}

const tradesWon = (item) => `${item.trades} trade${item.trades === 1 ? '' : 's'} · ${Math.round(item.winRate)}% won`;

function Insights({h}) {
  if (!h.insights.length) return null;
  return <div className="yh-lines">{h.insights.map((line) => (
    <div key={line.text} className="yh-line"><span className={`yh-dot yh-dot--sm ${line.tone === 'watch' ? 'is-loss' : ''}`} aria-hidden="true">{line.tone === 'watch' ? '!' : '✓'}</span><span>{line.text}</span></div>
  ))}</div>;
}

export function YearHighlights({highlights: h, money}) {
  if (!h) return <p className="yh-empty">Highlights appear once this year has closed trades.</p>;
  const topDay = Math.max(1, ...h.weekdays.map((item) => item.pnl));
  return <div className="yh">
    <Moments h={h} money={money}/>
    <div className="yh-cards">
      <div className="yh-card"><h4>Instruments</h4><Rows items={h.pairs} money={money} fill={(item) => item.winRate} note={tradesWon}/></div>
      {h.sessions.length > 0 && <div className="yh-card"><h4>Sessions</h4><Rows items={h.sessions} money={money} fill={(item) => item.winRate} note={tradesWon}/></div>}
      <div className="yh-card"><h4>Days of the week</h4><Rows items={h.weekdays} money={money} fill={(item) => item.pnl / topDay * 100} note={(item) => `${item.trades} trade${item.trades === 1 ? '' : 's'}`}/></div>
    </div>
    {h.insights.length > 0 && <div className="yh-card yh-says"><h4>What the year says</h4><Insights h={h}/><p className="yh-hint">Worked out from your own trades. Observations, not rules.</p></div>}
  </div>;
}

export function YearHighlightsPhone({highlights: h, money}) {
  if (!h) return <p className="tj-pr-empty">Highlights appear once this year has closed trades.</p>;
  const best = [
    h.pairs[0] && {kind: 'Top instrument', item: h.pairs[0], fill: h.pairs[0].winRate, note: `${h.pairs[0].trades} trades · ${Math.round(h.pairs[0].winRate)}% won`},
    h.sessions[0] && {kind: 'Top session', item: h.sessions[0], fill: h.sessions[0].winRate, note: `${h.sessions[0].trades} trades · ${Math.round(h.sessions[0].winRate)}% won`},
    h.weekdays[0] && {kind: 'Top day', item: h.weekdays[0], fill: 100, note: `${h.weekdays[0].trades} trades`},
  ].filter((row) => row && row.item.pnl > 0);
  return <div className="yh yh--phone">
    <div className="tj-pr-card"><h3>Moments</h3><Moments h={h} money={money}/></div>
    {best.length > 0 && <div className="tj-pr-card"><h3>Best of the year</h3><div className="yh-rows">{best.map((row) => (
      <div key={row.kind} className="yh-row">
        <span className="yh-name">{row.item.name}</span>
        <span className="yh-val is-gain">{money(row.item.pnl, true)}</span>
        <span className="yh-track"><i data-chart-fill="horizontal" style={{width: `${Math.max(0, Math.min(100, row.fill))}%`}}/></span>
        <small>{row.kind} · {row.note}</small>
      </div>
    ))}</div></div>}
    {h.insights.length > 0 && <div className="tj-pr-card"><h3>What the year says</h3><Insights h={h}/></div>}
  </div>;
}
