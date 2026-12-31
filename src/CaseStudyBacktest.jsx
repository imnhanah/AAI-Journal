import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeftRight, GripVertical, BarChart3, CalendarDays, Check, ChevronLeft, ChevronRight, FileUp, Layers, NotebookPen, Pencil, Plus, Target, Trash2, TriangleAlert, Trophy, X } from 'lucide-react';
import { backtestFindings, backtestSplits, backtestStats, emptyBacktest, equitySeries, formatPercent, formatR, formatWhen, groupBacktestTrades, hasAlt, importBacktestTrades, normaliseBacktest, parseR, parseWhen, backtestId, tradeHours, tradeMonth } from './caseStudyBacktest.js';
import './caseStudyBacktest.css';
import CaseStudyLive from './CaseStudyLive.jsx';

const FINDING_ICON = { overall: Trophy, alt: Target, side: ArrowLeftRight, group: Layers, month: CalendarDays };
const hoursLabel = (value) => (typeof value === 'number' ? `${value.toFixed(1)} h` : '—');
const rClass = (value) => (value > 0 ? 'is-gain' : value < 0 ? 'is-loss' : 'is-mut');

function Ring({ value, tone, children }) {
  return <span className={`csbt-ring is-${tone}`} style={{ '--p': `${Math.max(0, Math.min(1, value)) * 100}%` }}><i>{children}</i></span>;
}

function EquityChart({ trades, showAlt }) {
  // Drawn at its real width so the axis text stays readable on a phone.
  const ref = useRef(null);
  const [W, setW] = useState(640);
  useEffect(() => {
    const node = ref.current; if (!node) return undefined;
    const measure = () => setW(Math.max(280, Math.round(node.clientWidth || 640)));
    measure();
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null;
    observer?.observe(node);
    return () => observer?.disconnect();
  }, []);
  const H = W < 480 ? 190 : 230, L = 40, R = 10, T = 12, B = 26;
  const main = equitySeries(trades, 'r'), alt = showAlt ? equitySeries(trades, 'alt') : [];
  const values = [...main, ...alt];
  const top = Math.max(1, ...values), bottom = Math.min(0, ...values);
  const span = top - bottom || 1;
  const x = (index) => L + index * (W - L - R) / Math.max(1, main.length - 1);
  const y = (value) => T + (top - value) * (H - T - B) / span;
  const path = (series) => series.map((value, index) => `${index ? 'L' : 'M'}${x(index).toFixed(1)},${y(value).toFixed(1)}`).join('');
  const step = span > 40 ? 20 : span > 16 ? 10 : span > 6 ? 5 : 2;
  const ticks = []; for (let value = Math.ceil(bottom / step) * step; value <= top; value += step) ticks.push(value);
  const labels = [...new Set([1, Math.round(trades.length / 3), Math.round(trades.length * 2 / 3), trades.length].filter((n) => n >= 1))];
  return <div ref={ref} className="csbt-eqw"><svg className="csbt-eq" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Equity curve ending at ${formatR(main[main.length - 1] || 0)}`}>
    <defs><linearGradient id="csbt-eq-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" className="csbt-eq-stop"/><stop offset="1" className="csbt-eq-stop is-end"/></linearGradient></defs>
    {ticks.map((value) => <g key={value}><line x1={L} x2={W - R} y1={y(value)} y2={y(value)} className={value === 0 ? 'csbt-eq-zero' : 'csbt-eq-grid'}/><text x={L - 8} y={y(value) + 4} textAnchor="end" className="csbt-eq-tx">{value}R</text></g>)}
    <path d={`${path(main)}L${x(main.length - 1)},${y(bottom)}L${x(0)},${y(bottom)}Z`} fill="url(#csbt-eq-fill)"/>
    {showAlt && <path d={path(alt)} className="csbt-eq-alt"/>}
    <path d={path(main)} className="csbt-eq-line"/>
    {trades.map((trade, index) => typeof trade.r === 'number' ? <circle key={trade.id} cx={x(index + 1)} cy={y(main[index + 1])} r="3.2" className={trade.r > 0 ? 'csbt-eq-win' : trade.r < 0 ? 'csbt-eq-loss' : 'csbt-eq-flat'}/> : null)}
    {labels.map((n) => <text key={n} x={x(n)} y={H - 6} textAnchor="middle" className="csbt-eq-tx">{`#${n}`}</text>)}
  </svg></div>;
}

const PAGE = 10;
// The study's main split: a column called Phase if there is one, else the first Compare column.
const mainColumn = (bt) => bt.columns.find((column) => column.group && /phase/i.test(column.label)) || bt.columns.find((column) => column.group) || null;
const differs = (trade) => typeof trade.r === 'number' && typeof trade.alt === 'number' && Math.sign(trade.r) !== Math.sign(trade.alt);

// Plain-text takeaways on a line that grows with the writing: no box, no scroll.
function Takeaways({ value, readOnly, onChange }) {
  const ref = useRef(null);
  useEffect(() => { const node = ref.current; if (!node) return; node.style.height = 'auto'; node.style.height = `${node.scrollHeight}px`; }, [value]);
  return <section className="csbt-take">
    <header className="csbt-ch"><b>Your takeaways</b><small>what you take from this test</small></header>
    {readOnly ? <p className="csbt-ntext">{value || 'No takeaways yet.'}</p>
      : <textarea ref={ref} rows={1} value={value} placeholder="What did this backtest teach you? What will you change?" onChange={(event) => onChange({ notes: event.target.value })}/>}
  </section>;
}

function Report({ bt, field, setField, readOnly, onChange }) {
  const [split, setSplit] = useState(null);
  const [openTrade, setOpenTrade] = useState(null);
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(0);
  const [slide, setSlide] = useState('');
  const alt = hasAlt(bt);
  const stats = backtestStats(bt.trades, field);
  const findings = useMemo(() => backtestFindings(bt, field), [bt, field]);
  const splits = backtestSplits(bt);
  const activeSplit = splits.some((item) => item.id === split) ? split : splits[0]?.id;
  const groups = groupBacktestTrades(bt, activeSplit).map((group) => ({ ...group, stats: backtestStats(group.trades, field) }));
  const main = mainColumn(bt);
  const breakdown = main ? groupBacktestTrades(bt, main.id).map((group) => ({ ...group, stats: backtestStats(group.trades, field) })) : [];
  const listColumns = [main, ...bt.columns.filter((column) => column.group && column !== main)].filter(Boolean).slice(0, 3);
  const detailColumns = bt.columns.filter((column) => !listColumns.includes(column));
  const eyebrow = [bt.market, bt.timeframe, bt.model, bt.period].map((item) => item.trim()).filter(Boolean).join(' · ');
  const label = field === 'alt' ? bt.altLabel : bt.primaryLabel;
  const withRR = (name, rr) => (String(rr || '').trim() ? `${name} · ${String(rr).trim()}R` : name);
  const other = backtestStats(bt.trades, field === 'alt' ? 'r' : 'alt');
  const changed = bt.trades.filter(differs).length;
  const why = !alt ? null : field === 'r'
    ? <><b>{bt.primaryLabel}</b> is your real result{String(bt.primaryRR || '').trim() ? <> at <b>{bt.primaryRR}R</b></> : null}. Switch to {bt.altLabel} to see the same trades{String(bt.altRR || '').trim() ? ` at ${bt.altRR}R` : ' the other way'}.</>
    : <><b>{bt.altLabel}</b> replays the same {stats.all} trades{String(bt.altRR || '').trim() ? <> at <b>{bt.altRR}R</b></> : null}: {stats.wins} won ({formatPercent(stats.winRate)}), {formatR(stats.total)}, <b>{formatR(Math.abs(stats.total - other.total))} {stats.total >= other.total ? 'more' : 'less'}</b> than {bt.primaryLabel}.{changed ? ` ${changed} ${changed === 1 ? 'trade ends' : 'trades end'} differently.` : ''}{stats.missed ? ` ${stats.missed} never filled.` : ''}</>;
  // Trade list: filters, then 10 a page.
  const filters = [['all', 'All'], ...(main ? breakdown.filter((group) => group.key !== 'Not set').map((group) => [`col:${group.key}`, group.label]) : []), ['win', 'Wins'], ['loss', 'Losses'], ['Buy', 'Buy'], ['Sell', 'Sell']];
  const shown = bt.trades.map((trade, index) => ({ trade, index })).filter(({ trade }) => {
    const value = field === 'alt' ? trade.alt : trade.r;
    if (filter === 'all') return true;
    if (filter === 'win') return typeof value === 'number' && value > 0;
    if (filter === 'loss') return typeof value === 'number' && value < 0;
    if (filter === 'Buy' || filter === 'Sell') return trade.side === filter;
    return main && filter.startsWith('col:') && (trade.fields[main.id] || 'Not set') === filter.slice(4);
  });
  const pages = Math.max(1, Math.ceil(shown.length / PAGE));
  const current = Math.min(page, pages - 1);
  const view = shown.slice(current * PAGE, current * PAGE + PAGE);
  const go = (next) => { if (next < 0 || next >= pages || next === current) return; setSlide(next > current ? 'is-in-r' : 'is-in-l'); setPage(next); setOpenTrade(null); };
  const pickFilter = (id) => { setFilter(id); setPage(0); setSlide(''); setOpenTrade(null); };
  const tag = (trade) => !alt || !differs(trade) ? null : field === 'alt'
    ? `${bt.primaryLabel} ${trade.r > 0 ? 'won' : 'lost'}` : `${bt.altLabel} ${trade.alt > 0 ? 'won' : 'lost'}`;
  return <div className="csbt-report">
    <section className="csbt-hero">
      {eyebrow && <span className="csbt-eb">{eyebrow}</span>}
      <div className="csbt-hrow">
        <div><small className="csbt-hl">Net result{alt ? ` · ${label}` : ''}</small>
          <p className={`csbt-big ${rClass(stats.total)}`}>{formatR(stats.total)}<small>net · {formatR(stats.average, 2)} per trade</small></p></div>
        {alt && <div className="csbt-seg" role="group" aria-label="Result shown">
          <button type="button" aria-pressed={field === 'r'} className={field === 'r' ? 'is-on' : ''} onClick={() => setField('r')}>{withRR(bt.primaryLabel, bt.primaryRR)}</button>
          <button type="button" aria-pressed={field === 'alt'} className={field === 'alt' ? 'is-on' : ''} onClick={() => setField('alt')}>{withRR(bt.altLabel, bt.altRR)}</button>
        </div>}
      </div>
      {why && <p className="csbt-why">{why}</p>}
      <div className="csbt-tiles">
        <div><small>Win rate</small><b>{formatPercent(stats.winRate)}</b><span>{stats.wins} wins · {stats.losses} losses</span></div>
        <div><small>Trades</small><b>{stats.count}</b><span>{stats.missed ? `${stats.missed} not filled` : `of ${stats.all}`}</span></div>
        <div><small>Per trade</small><b>{formatR(stats.average, 2)}</b><span>average result</span></div>
        <div><small>Max drawdown</small><b className={stats.drawdown < 0 ? 'is-loss' : ''}>{formatR(stats.drawdown)}</b><span>losing run {stats.longestLosing}</span></div>
        <div><small>Time in trade</small><b>{hoursLabel(stats.hours)}</b><span>wins {hoursLabel(stats.winHours)} · losses {hoursLabel(stats.lossHours)}</span></div>
      </div>
    </section>

    <Takeaways value={bt.notes} readOnly={readOnly} onChange={onChange}/>

    <section className="csbt-card">
      <header className="csbt-ch"><b>Equity curve</b><span className="csbt-leg"><span><i className="is-acc"/>{bt.primaryLabel}</span>{alt && <span><i className="is-dash"/>{bt.altLabel}</span>}</span></header>
      <EquityChart trades={bt.trades} showAlt={alt}/>
    </section>

    {main && breakdown.length > 0 && <section className="csbt-card">
      <header className="csbt-ch"><b>By {main.label.toLowerCase()}</b><small>{label}</small></header>
      <div className="csbt-bdw"><table className="csbt-bd">
        <thead><tr><th>{main.label}</th><th className="is-num">Trades</th><th>Win rate</th><th className="is-num">Net</th><th className="is-num">Per trade</th><th className="is-num">Max drawdown</th></tr></thead>
        <tbody>{breakdown.map((group) => <tr key={group.key}>
          <td><b>{group.label}</b></td>
          <td className="is-num">{group.stats.count} <small>({group.stats.wins}·{group.stats.losses})</small></td>
          <td><span className="csbt-bar is-inline"><i className="is-gain" style={{ width: `${Math.max(2, group.stats.winRate * 100)}%` }}/></span>{formatPercent(group.stats.winRate)}</td>
          <td className={`is-num ${rClass(group.stats.total)}`}>{formatR(group.stats.total)}</td>
          <td className="is-num">{formatR(group.stats.average, 2)}</td>
          <td className="is-num is-loss">{formatR(group.stats.drawdown)}</td>
        </tr>)}</tbody>
      </table></div>
    </section>}

    <section>
      <header className="csbt-ch"><b>Key findings</b><small>best and weakest by R per trade</small></header>
      <div className="csbt-finds">{findings.map((item, index) => { const Icon = FINDING_ICON[item.icon] || Layers; return <div className="csbt-find" key={index}><span className={`csbt-fi is-${item.tone}`}><Icon size={15}/></span><div><b>{item.title}</b><p>{item.text}</p></div></div>; })}</div>
    </section>

    <section className="csbt-card">
      <header className="csbt-ch"><b>Compare</b><small>split the trades by</small></header>
      <div className="csbt-tabs" role="tablist">{splits.map((item) => <button type="button" role="tab" key={item.id} aria-selected={item.id === activeSplit} className={item.id === activeSplit ? 'is-on' : ''} onClick={() => setSplit(item.id)}>{item.label}</button>)}</div>
      <div className="csbt-groups">{groups.map((group) => <div className="csbt-grp" key={group.key}>
        <b>{group.label}</b><small>{group.stats.count} {group.stats.count === 1 ? 'trade' : 'trades'}</small>
        <div className="csbt-bar"><i className="is-gain" style={{ width: `${Math.max(2, group.stats.winRate * 100)}%` }}/></div>
        <span>{formatPercent(group.stats.winRate)} won</span><strong className={rClass(group.stats.total)}>{formatR(group.stats.total)}</strong><em>{formatR(group.stats.average, 2)}/trade</em>
      </div>)}</div>
    </section>

    <section className="csbt-card">
      <header className="csbt-ch"><b>Trades</b>
        <span className="csbt-pager">
          <button type="button" aria-label="Previous 10 trades" disabled={current === 0} onClick={() => go(current - 1)}><ChevronLeft size={17}/></button>
          <span><b>{shown.length ? current * PAGE + 1 : 0}–{current * PAGE + view.length}</b> of {shown.length}</span>
          <button type="button" aria-label="Next 10 trades" disabled={current >= pages - 1} onClick={() => go(current + 1)}><ChevronRight size={17}/></button>
        </span>
      </header>
      <div className="csbt-chips" role="group" aria-label="Filter trades">{filters.map(([id, text]) => <button type="button" key={id} aria-pressed={filter === id} className={filter === id ? 'is-on' : ''} onClick={() => pickFilter(id)}>{text}</button>)}</div>
      <div key={`${filter}-${current}`} className={`csbt-list ${slide}`} style={{ '--csbt-grid': `30px 104px 46px ${'minmax(0,1fr) '.repeat(listColumns.length)}62px ${alt ? '148px' : '72px'}`, '--csbt-pills': 1 }}>
        <div className="csbt-tr is-head"><span>#</span><span>Opened</span><span>Side</span>{listColumns.map((column) => <span key={column.id} className="csbt-cell">{column.label}</span>)}<span className="csbt-mut">Hours</span><span>{label}</span></div>
        {view.map(({ trade, index }) => { const open = openTrade === trade.id; const value = field === 'alt' ? trade.alt : trade.r; const note = tag(trade); return <div key={trade.id} className={`csbt-tw${open ? ' is-open' : ''}`}>
          <button type="button" className="csbt-tr" aria-expanded={open} onClick={() => setOpenTrade(open ? null : trade.id)}>
            <span className="csbt-n">{index + 1}</span><span>{(() => { const [month, day, time] = (formatWhen(trade.opened) || '—').split(' '); return <>{month}{day ? ` ${day}` : ''}{time && <em className="csbt-time"> {time}</em>}</>; })()}</span><span className={`csbt-side is-${(trade.side || 'none').toLowerCase()}`}>{trade.side || '—'}</span>
            {listColumns.map((column) => <span key={column.id} className="csbt-cell">{trade.fields[column.id] || '—'}</span>)}
            <span className="csbt-mut">{hoursLabel(tradeHours(trade))}</span>
            <span className="csbt-res"><span className={`csbt-pill ${typeof value === 'number' ? rClass(value) : 'is-mut'}`}>{value === null ? 'Missed' : typeof value === 'number' ? formatR(value) : '—'}</span>{note && <em className="csbt-dtag">{note}</em>}</span>
          </button>
          {open && <div className="csbt-det">
            <div><small>Closed</small>{formatWhen(trade.closed) || '—'}</div>
            {alt && <div><small>{bt.primaryLabel} · {bt.altLabel}</small>{typeof trade.r === 'number' ? formatR(trade.r) : '—'} · {trade.alt === null ? 'Missed' : typeof trade.alt === 'number' ? formatR(trade.alt) : '—'}</div>}
            {listColumns.map((column) => <div key={column.id} className="csbt-phone-only"><small>{column.label}</small>{trade.fields[column.id] || '—'}</div>)}
            {detailColumns.map((column) => <div key={column.id}><small>{column.label}</small>{trade.fields[column.id] || '—'}</div>)}
            {trade.note && <p className="csbt-note"><NotebookPen size={14}/>{trade.note}</p>}
          </div>}
        </div>; })}
        {!view.length && <p className="csbt-none">No trades match this filter.</p>}
      </div>
      {pages > 1 && <div className="csbt-pdots">{Array.from({ length: pages }, (_, index) => <button type="button" key={index} aria-label={`Trades page ${index + 1}`} aria-current={index === current ? 'page' : undefined} className={index === current ? 'is-on' : ''} onClick={() => go(index)}/>)}</div>}
    </section>
    {bt.caution.trim() && <div className="csbt-keep"><TriangleAlert size={16}/><p><b>Keep in mind.</b> {bt.caution}</p></div>}
  </div>;
}

function CellInput({ value, onCommit, placeholder, className = '' }) {
  return <input key={value} className={className} defaultValue={value} placeholder={placeholder} onBlur={(event) => { if (event.target.value !== value) onCommit(event.target.value); }} onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur(); }}/>;
}

function Editor({ bt, onChange, onDone, onRemove }) {
  const [paste, setPaste] = useState('');
  const [message, setMessage] = useState(null);
  const [newColumn, setNewColumn] = useState({ label: '', group: true });
  const [pending, setPending] = useState(null);
  const [dragCol, setDragCol] = useState(null);
  const fileRef = useRef(null);
  const alt = hasAlt(bt);
  const doImport = (source, mode) => {
    const result = importBacktestTrades(source, mode === 'replace' ? { ...bt, columns: [] } : bt);
    if (result.error) { setMessage({ tone: 'loss', text: result.error }); return; }
    const trades = mode === 'replace' ? result.trades : [...bt.trades, ...result.trades];
    onChange({ columns: result.columns, trades, altLabel: result.altFound && !alt ? 'What-if' : bt.altLabel });
    setPaste(''); setMessage({ tone: 'gain', text: `${mode === 'replace' ? 'Imported' : 'Added'} ${result.trades.length} trades.` });
  };
  const readFile = (file) => {
    if (!file) return;
    if (/\.xlsx?$/i.test(file.name)) { setMessage({ tone: 'warn', text: 'Excel files can\'t be read here yet. Open it, select the table (with its header row), copy, and paste it into the box.' }); return; }
    const reader = new FileReader();
    reader.onload = () => setPaste(String(reader.result || ''));
    reader.readAsText(file);
  };
  const setTrade = (id, patch) => onChange({ trades: bt.trades.map((trade) => trade.id === id ? { ...trade, ...patch } : trade) });
  const setField = (id, columnId, value) => onChange({ trades: bt.trades.map((trade) => trade.id === id ? { ...trade, fields: { ...trade.fields, [columnId]: value } } : trade) });
  const addTrade = () => onChange({ trades: [...bt.trades, { id: backtestId('trade'), opened: '', closed: '', side: '', fields: {} }] });
  const addColumn = () => { const label = newColumn.label.trim(); if (!label) return; onChange({ columns: [...bt.columns, { id: backtestId('col'), label, group: newColumn.group }] }); setNewColumn({ label: '', group: true }); };
  const year = Number((bt.period.match(/\d{4}/) || [])[0]) || new Date().getFullYear();
  const setup = [['market', 'Market', 'GBPUSD'], ['timeframe', 'Timeframe', '15m'], ['model', 'Model', 'PSM (AAI)'], ['period', 'Period', 'Jul – Dec 2026'], ['primaryLabel', 'Taken entry', '71% entry'], ['primaryRR', 'Reward (R)', '2.4'], ['altLabel', 'What-if entry (optional)', '75% entry'], ['altRR', 'What-if reward (R)', '3']];
  return <div className="csbt-edit">
    <section className="csbt-card">
      <header className="csbt-ch"><b>Setup</b><small>shown at the top of the report</small></header>
      <div className="csbt-setup">{setup.map(([key, title, hint]) => <label key={key}><small>{title}</small><input value={bt[key]} placeholder={hint} onChange={(event) => onChange({ [key]: event.target.value })}/></label>)}</div>
      <label className="csbt-wide"><small>Keep in mind (optional)</small><textarea rows={2} value={bt.caution} placeholder="Sample size, anything that may affect the results…" onChange={(event) => onChange({ caution: event.target.value })}/></label>
    </section>

    <section className="csbt-card">
      <header className="csbt-ch"><b>Import trades</b><small>CSV, or copy and paste from Excel or Google Sheets</small></header>
      <p className="csbt-help">Use a header row. <b>R</b> (the result in R) is needed. <b>Opened</b>, <b>Closed</b>, <b>Side</b>, <b>Hours</b>, <b>What-if R</b> and <b>Notes</b> are picked up by name. Any other column, such as Trend, Score or Setup, becomes your own column.</p>
      <textarea className="csbt-paste" rows={4} value={paste} placeholder="Paste your table here…" onChange={(event) => setPaste(event.target.value)}/>
      <div className="csbt-row">
        <input ref={fileRef} type="file" accept=".csv,.tsv,.txt,.xlsx,.xls" hidden onChange={(event) => { readFile(event.target.files?.[0]); event.target.value = ''; }}/>
        <button type="button" className="csbt-btn" onClick={() => fileRef.current?.click()}><FileUp size={15}/>Choose file</button>
        <span className="csbt-grow"/>
        <button type="button" className="csbt-btn" disabled={!paste.trim()} onClick={() => doImport(paste, 'add')}>Add to trades</button>
        <button type="button" className="csbt-btn is-pri" disabled={!paste.trim()} onClick={() => doImport(paste, 'replace')}>Replace all trades</button>
      </div>
      {message && <p className={`csbt-msg is-${message.tone}`} role="status">{message.text}</p>}
    </section>

    <section className="csbt-card">
      <header className="csbt-ch"><b>Your columns</b><small>rename, reorder, compare on or off</small></header>
      <p className="csbt-help">Columns with <b>Compare</b> on get a tab in Compare and a line in Key findings. Turn it off for things like prices; they still show in each trade's details.</p>
      <div className="csbt-cols">{bt.columns.map((column, index) => { const values = [...new Set(bt.trades.map((trade) => trade.fields[column.id]).filter(Boolean))]; return <div key={column.id} className={`csbt-colr${dragCol === column.id ? ' is-drag' : ''}`} draggable onDragStart={(event) => { setDragCol(column.id); event.dataTransfer.effectAllowed = 'move'; }} onDragEnd={() => setDragCol(null)} onDragOver={(event) => { if (dragCol) event.preventDefault(); }} onDrop={(event) => { event.preventDefault(); if (!dragCol || dragCol === column.id) return; const next = [...bt.columns]; const from = next.findIndex((item) => item.id === dragCol); const [moved] = next.splice(from, 1); next.splice(index, 0, moved); onChange({ columns: next }); setDragCol(null); }}>
        <span className="csbt-grip" aria-hidden="true"><GripVertical size={15}/></span>
        <CellInput className="csbt-colname" value={column.label} onCommit={(value) => { const label = value.trim(); if (label) onChange({ columns: bt.columns.map((item) => item.id === column.id ? { ...item, label } : item) }); }}/>
        <span className="csbt-colvals">{!values.length ? 'empty' : values.length <= 4 ? values.join(' · ') : `${values.length} values`}</span>
        <button type="button" role="switch" aria-checked={column.group} aria-label={`Compare by ${column.label}`} className={`csbt-sw${column.group ? ' is-on' : ''}`} onClick={() => onChange({ columns: bt.columns.map((item) => item.id === column.id ? { ...item, group: !item.group } : item) })}><i/>Compare</button>
        {pending === column.id ? <button type="button" className="csbt-x is-danger" onClick={() => { onChange({ columns: bt.columns.filter((item) => item.id !== column.id) }); setPending(null); }}>Remove?</button> : <button type="button" className="csbt-x" aria-label={`Remove column ${column.label}`} onClick={() => setPending(column.id)}><X size={13}/></button>}
      </div>; })}
        {!bt.columns.length && <p className="csbt-mut csbt-help">No columns yet. Import a table, or add one like Phase or Entry model.</p>}
      </div>
      <div className="csbt-row">
        <input className="csbt-newcol" value={newColumn.label} placeholder="New column, e.g. Phase" onChange={(event) => setNewColumn({ ...newColumn, label: event.target.value })} onKeyDown={(event) => { if (event.key === 'Enter') addColumn(); }}/>
        <button type="button" className="csbt-btn" disabled={!newColumn.label.trim()} onClick={addColumn}><Plus size={15}/>Add column</button>
      </div>
    </section>

    <section className="csbt-card">
      <header className="csbt-ch"><b>Trades</b><small>{bt.trades.length} rows · changes save when you leave a cell</small></header>
      <div className="csbt-tablewrap"><table className="csbt-table">
        <thead><tr><th>#</th><th>Opened</th><th>Closed</th><th>Side</th><th>{bt.primaryLabel} R</th>{alt && <th>{bt.altLabel} R</th>}<th>Hours</th>
          {bt.columns.map((column) => <th key={column.id}><span className="csbt-colh">{column.label}{column.group && <em title="Used in Compare">compare</em>}</span></th>)}
          <th>Notes</th><th/></tr></thead>
        <tbody>{bt.trades.map((trade, index) => <tr key={trade.id}>
          <td className="csbt-mut">{index + 1}</td>
          <td><CellInput value={trade.opened ? formatWhen(trade.opened) : ''} placeholder="Jul 7 10:00" onCommit={(value) => setTrade(trade.id, { opened: parseWhen(value, year) })}/></td>
          <td><CellInput value={trade.closed ? formatWhen(trade.closed) : ''} placeholder="Jul 7 11:00" onCommit={(value) => setTrade(trade.id, { closed: parseWhen(value, year) })}/></td>
          <td><select value={trade.side} onChange={(event) => setTrade(trade.id, { side: event.target.value })}><option value="">—</option><option>Buy</option><option>Sell</option></select></td>
          <td><CellInput className="is-num" value={typeof trade.r === 'number' ? String(trade.r) : ''} placeholder="2.4" onCommit={(value) => { const r = parseR(value); setTrade(trade.id, { r: typeof r === 'number' ? r : undefined }); }}/></td>
          {alt && <td><CellInput className="is-num" value={trade.alt === null ? 'Missed' : typeof trade.alt === 'number' ? String(trade.alt) : ''} placeholder="3 or Missed" onCommit={(value) => setTrade(trade.id, { alt: parseR(value) })}/></td>}
          <td><CellInput className="is-num" value={typeof trade.hours === 'number' ? String(trade.hours) : ''} placeholder={typeof tradeHours(trade) === 'number' ? String(tradeHours(trade)) : 'auto'} onCommit={(value) => { const hours = parseR(value); setTrade(trade.id, { hours: typeof hours === 'number' ? hours : undefined }); }}/></td>
          {bt.columns.map((column) => <td key={column.id}><CellInput value={trade.fields[column.id] || ''} onCommit={(value) => setField(trade.id, column.id, value)}/></td>)}
          <td><CellInput className="is-note" value={trade.note || ''} placeholder="Note" onCommit={(value) => setTrade(trade.id, { note: value })}/></td>
          <td><button type="button" className="csbt-x" aria-label={`Delete trade ${index + 1}`} onClick={() => onChange({ trades: bt.trades.filter((item) => item.id !== trade.id) })}><Trash2 size={13}/></button></td>
        </tr>)}</tbody>
      </table></div>
      <div className="csbt-row">
        <button type="button" className="csbt-btn" onClick={addTrade}><Plus size={15}/>Add trade</button>
      </div>
    </section>

    <div className="csbt-row csbt-foot">
      {onRemove && (pending === 'section' ? <><span className="csbt-mut">Remove the whole backtest from this study?</span><button type="button" className="csbt-btn is-danger" onClick={onRemove}><Trash2 size={14}/>Remove backtest</button><button type="button" className="csbt-btn" onClick={() => setPending(null)}>Keep it</button></> : <button type="button" className="csbt-btn is-quiet" onClick={() => setPending('section')}><Trash2 size={14}/>Remove backtest</button>)}
      <span className="csbt-grow"/>
      <button type="button" className="csbt-btn is-pri" onClick={onDone}><Check size={15}/>Done</button>
    </div>
  </div>;
}

export default function CaseStudyBacktest({ value, onChange, onRemove, readOnly = false, liveTrades = null, onLinkTrades = null }) {
  const bt = useMemo(() => normaliseBacktest(value) || emptyBacktest(), [value]);
  const [editing, setEditing] = useState(false);
  const [field, setField] = useState('r');
  const alt = hasAlt(bt);
  useEffect(() => { if (!alt && field === 'alt') setField('r'); }, [alt, field]);
  const update = (patch) => onChange?.(normaliseBacktest({ ...bt, ...patch }));
  const empty = !bt.trades.length;
  return <div className={`csbt${readOnly ? ' is-read' : ''}`}>
    <div className="csbt-sh"><b className="csbt-num"><BarChart3 size={15}/></b><h3>Backtest results</h3>
      {!readOnly && !empty && (editing ? null : <button type="button" className="csbt-btn" onClick={() => setEditing(true)}><Pencil size={14}/>Edit trades</button>)}
    </div>
    {editing && !readOnly ? <Editor bt={bt} onChange={update} onDone={() => setEditing(false)} onRemove={onRemove}/>
      : empty ? <div className="csbt-empty"><span className="csbt-fi is-acc"><BarChart3 size={18}/></span><b>Add your backtest trades</b><p>Import a CSV, paste from a spreadsheet, or type them in. The report, charts and findings build themselves from the table.</p>{!readOnly && <button type="button" className="csbt-btn is-pri" onClick={() => setEditing(true)}><Plus size={15}/>Add trades</button>}</div>
      : <><Report bt={bt} field={field} setField={setField} readOnly={readOnly} onChange={update}/>{liveTrades && <CaseStudyLive bt={bt} trades={liveTrades} readOnly={readOnly} onChange={update} onLinkTrades={onLinkTrades}/>}</>}
  </div>;
}

// A small summary card of backtests connected to a research study.
export function BacktestSummaryRow({ study, onOpen }) {
  const bt = normaliseBacktest(study?.backtest);
  if (!bt) return null;
  const stats = backtestStats(bt.trades, 'r');
  const months = bt.trades.map(tradeMonth).filter(Boolean).sort();
  const eyebrow = [bt.market, bt.timeframe].filter((item) => item.trim()).join(' · ');
  return <button type="button" className="csbt-sum" onClick={onOpen}>
    <span className="csbt-fi is-blu"><BarChart3 size={15}/></span>
    <span className="csbt-sumt"><b>{study.title || 'Untitled study'}</b><small>{[eyebrow, bt.period || (months.length ? `${months[0]} to ${months[months.length - 1]}` : '')].filter(Boolean).join(' · ')}</small></span>
    <span className="csbt-sumk"><small>Trades</small>{stats.count}</span>
    <span className="csbt-sumk"><small>Win rate</small>{formatPercent(stats.winRate)}</span>
    <span className={`csbt-sumk ${rClass(stats.total)}`}><small>Net</small>{formatR(stats.total)}</span>
    <ChevronRight size={15} className="csbt-sumgo"/>
  </button>;
}

