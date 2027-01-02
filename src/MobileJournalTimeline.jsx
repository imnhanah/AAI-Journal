import { entryTypeLabel, confluenceLabels } from './workspaceClassification.js';
import React, {useEffect, useMemo, useRef, useState} from 'react';
import {ArrowRight, Check, ChevronDown, ChevronUp, Ellipsis, Pencil, Plus, Search, SlidersHorizontal, X} from 'lucide-react';
import {ThemeSelect} from './JournalControls.jsx';
import PhoneHeaderSlot from './PhoneHeaderSlot.jsx';
import {useNavStep} from './useBackNavigation.js';
import {useStepMotion} from './MobilePageStage.jsx';
import {phoneScrollTarget} from './phoneScroll.js';
import {PHONE_LOG_TITLE, PHONE_REVIEW_NEEDED} from './mobileTradeFilters.js';
import {journalActiveFilters, journalClearFilter, journalFilterOptions, journalHeldLabel, journalMonths, journalNewestFirst, journalTradeMoney} from './mobileJournalTimeline.js';
import {tradePips} from './tradePips.js';
import './mobileJournalTimeline.css';
import './phoneTabTransition.css';

const PAGE_SIZE = 40, TAPE_LIMIT = 30;
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const tone = value => Number(value) > 0 ? 'pos' : Number(value) < 0 ? 'neg' : '';
const rrText = value => Number.isFinite(value) ? `${value > 0 ? '+' : ''}${value.toFixed(2)}R` : '—';
const asDate = value => new Date(`${value}T12:00:00`);

// The last closed trades as real bars: wins up, losses down, break-evens a flat line. Tap a bar to open it.
function Tape({rows, money, onOpen}) {
  const shown = rows.slice(0, TAPE_LIMIT).reverse();
  if(!shown.length) return null;
  const maximum = Math.max(1e-9, ...shown.map(row => Math.abs(row.trade.pnl)));
  return <div className="tj-jr-tape" role="img" aria-label={`P&L of the last ${shown.length} closed trades. Tap a bar to open that trade.`}>
    {shown.map(row => { const pnl = Number(row.trade.pnl) || 0, flat = Math.abs(pnl) / maximum < .04, height = Math.max(4, Math.abs(pnl) / maximum * 30); return <button type="button" key={row.trade.id} className={flat ? 'is-flat' : pnl > 0 ? 'is-win' : 'is-loss'} aria-label={money(pnl)} title={money(pnl)} onClick={() => onOpen(row.trade.id)}><i style={flat ? undefined : {height}}/></button>; })}
  </div>;
}

function FilterSheet({filters, onFilters, onReset, count, options, onClose}) {
  const dialog = useRef(null);
  // Pull the handle down to close; a short pull springs back.
  const from = useRef(null), dragged = useRef(false);
  const grab = {
    down: event => { from.current = event.clientY; dragged.current = false; event.currentTarget.setPointerCapture?.(event.pointerId); if(dialog.current) dialog.current.style.transition = 'none'; },
    move: event => { if(from.current == null || !dialog.current) return; const moved = Math.max(0, event.clientY - from.current); if(moved > 6) dragged.current = true; dialog.current.style.transform = `translateY(${moved}px)`; },
    up: event => { if(from.current == null) return; const moved = event.clientY - from.current; from.current = null; if(dialog.current) { dialog.current.style.transition = ''; dialog.current.style.transform = ''; } if(moved > 80) { dragged.current = true; onClose(); } },
  };
  useEffect(() => {
    const prior = document.activeElement;
    const siblings = [...document.querySelectorAll('.tj-topbar,.tj-mobile-bottom')], states = siblings.map(node => [node, node.inert]);
    siblings.forEach(node => { node.inert = true; });
    dialog.current?.querySelector('button')?.focus();
    const key = event => {
      if(event.key === 'Escape'){event.stopPropagation();onClose();}
      if(event.key === 'Tab'){const nodes = [...dialog.current.querySelectorAll('button')].filter(node => !node.disabled), first = nodes[0], last = nodes.at(-1); if(event.shiftKey && document.activeElement === first){event.preventDefault();last?.focus();} else if(!event.shiftKey && document.activeElement === last){event.preventDefault();first?.focus();}}
    };
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('keydown', key); states.forEach(([node, inert]) => { node.inert = inert; }); requestAnimationFrame(() => prior?.isConnected && prior.focus()); };
  }, [onClose]);
  const group = (label, key, values, all = '') => <div className="tj-jr-fgroup" key={key}><span>{label}</span><div>{values.map(([value, text]) => <button type="button" key={value || 'all'} aria-pressed={(filters[key] ?? all) === value} onClick={() => onFilters({...filters, [key]:value, ...(key === 'month' ? {week:''} : {})})}><i>{text}</i></button>)}</div></div>;
  const list = (values, format = value => value) => [['', 'All'], ...values.map(value => [value, format(value)])];
  return <div className="tj-jr-sheet-layer"><div className="tj-jr-sheet-scrim" onClick={onClose}/><section ref={dialog} className="tj-jr-sheet" role="dialog" aria-modal="true" aria-labelledby={PHONE_LOG_TITLE}>
    <button type="button" className="tj-jr-grab" aria-label="Close filters" onClick={() => { if(!dragged.current) onClose(); dragged.current = false; }} onPointerDown={grab.down} onPointerMove={grab.move} onPointerUp={grab.up} onPointerCancel={grab.up}><i/></button>
    <header><h2 id={PHONE_LOG_TITLE}>Filter trades</h2><span>{count} trade{count === 1 ? '' : 's'} match</span></header>
    <div className="tj-jr-sheet-body">
      {group('Result', 'result', [['All','All'],['win','Wins'],['loss','Losses'],['be','Break-even'],['running','Running']], 'All')}
      {group('Instrument', 'instrument', list(options.instruments))}
      {group('Year', 'year', list(options.years))}
      {group('Month', 'month', list(options.months, value => MONTHS[Number(value) - 1] || value))}
      {filters.month ? group('Week', 'week', [['','All'],...['1','2','3','4','5'].map(week => [week, `W${week}`])]) : <div className="tj-jr-fgroup"><span>Week</span><p>Select a month first</p></div>}
      <div className="tj-jr-fgroup"><span>Session</span><div>{[...new Set(['Asia','London','NY AM','NY PM'])].map(session => <button type="button" key={session} aria-pressed={filters.sessions.includes(session)} onClick={() => onFilters({...filters, sessions:filters.sessions.includes(session) ? filters.sessions.filter(item => item !== session) : [...filters.sessions, session]})}><i>{session}</i></button>)}</div></div>
      {group('Entry model', 'model', list(options.models,value=>options.modelLabels?.[value] ?? value))}
      {group('Direction', 'direction', [['All','All'],['BUY','Buy'],['SELL','Sell']], 'All')}
      {group('Review', 'review', [['All','All'],[PHONE_REVIEW_NEEDED,'Needs review'],['reviewed','Reviewed']], 'All')}
    </div>
    <footer><button type="button" onClick={onReset}>Clear all</button><button type="button" className="is-go" onClick={onClose}>Show {count}</button></footer>
  </section></div>;
}

function TradeList({rows, netPnl, money, filters, onFilters, onReset, options, search, onSearch, onOpen, count, onNewTrade, locked, yearSwitch = null}) {
  const [sheet,setSheet] = useState(false), [searching,setSearching] = useState(Boolean(search)), [limit,setLimit] = useState(PAGE_SIZE);
  useEffect(() => setLimit(PAGE_SIZE), [filters, search]);
  const closed = rows.filter(row => !row.running), wins = closed.filter(row => row.trade.pnl > 0).length, losses = closed.filter(row => row.trade.pnl < 0).length;
  const winRate = closed.length ? wins / closed.length * 100 : null;
  const chips = journalActiveFilters(filters,options.modelLabels);
  const filtered = chips.length + (filters.from || filters.to ? 1 : 0);
  // Quick filter: All, Wins or Losses. Everything else lives in the filter sheet.
  const quick = [['All', 'All'], ['Wins', 'win'], ['Losses', 'loss']];
  const months = useMemo(() => journalMonths(rows.slice(0, limit).map(row => row.trade)), [rows, limit]);
  const byId = useMemo(() => new Map(rows.map(row => [row.trade.id, row])), [rows]);
  const closeSheet = React.useCallback(() => setSheet(false), []);
  useNavStep('trade-filters', sheet, closeSheet);
  return <>
    <PhoneHeaderSlot><div className="tj-jr-actions">{yearSwitch}<button type="button" aria-label="Search trades" aria-expanded={searching} onClick={() => { if(searching) onSearch(''); setSearching(open => !open); }}><span><Search size={18}/></span></button><button type="button" aria-label={filtered ? `Filter trades, ${filtered} on` : 'Filter trades'} aria-pressed={filtered > 0} onClick={() => setSheet(true)}><span><SlidersHorizontal size={18}/>{filtered > 0 && <b aria-hidden="true"/>}</span></button></div></PhoneHeaderSlot>
    {searching && <label className="tj-jr-search"><Search size={18} aria-hidden="true"/><input type="search" autoFocus value={search} onChange={event => onSearch(event.target.value)} placeholder="Search trades, notes, instruments" aria-label="Search trades"/><button type="button" onClick={() => { onSearch(''); setSearching(false); }}>Cancel</button></label>}
    <div className="tj-jr-quick" role="group" aria-label="Show">{quick.map(([label, value]) => <button type="button" key={label} aria-pressed={filters.result === value} onClick={() => onFilters({...filters, result:value})}>{label}</button>)}</div>
    <section className="tj-jr-hero"><small>Net P&amp;L{filtered || search ? ' · filtered' : ''}</small><div className="tj-jr-big"><strong className={tone(netPnl)}>{money(netPnl)}</strong><span>{count} trade{count === 1 ? '' : 's'}</span></div>
      <div className="tj-jr-stats"><div><small>Wins</small><b className="pos">{wins}</b></div><div><small>Losses</small><b className="neg">{losses}</b></div><div><small>Win rate</small><b>{winRate == null ? '—' : `${winRate.toFixed(1)}%`}</b></div></div>
      <Tape rows={closed} money={money} onOpen={onOpen}/></section>
    <div className="tj-jr-logbar"><button type="button" className="tj-jr-log-trade" disabled={locked} onClick={onNewTrade} aria-label={locked ? 'Trade entry is locked' : 'Log trade'} title={locked ? 'Trade entry is paused by the account loss limit' : undefined}><Plus size={18} aria-hidden="true"/>{locked ? 'Trading locked' : 'Log trade'}</button></div>
    {chips.filter(chip => chip.key !== 'result').length > 0 && <div className="tj-jr-active" data-scroll-row="true">{chips.filter(chip => chip.key !== 'result').map(chip => <button type="button" key={`${chip.key}-${chip.label}`} aria-label={`Remove filter ${chip.label}`} onClick={() => onFilters(journalClearFilter(filters, chip))}><span>{chip.label}<X size={13}/></span></button>)}</div>}
    {months.map(month => { const total = rows.filter(row => (row.trade.date || row.trade.closeDate || '').startsWith(month.key) && !row.running).reduce((sum, row) => sum + row.trade.pnl, 0), label = month.key === 'undated' ? 'Undated' : asDate(`${month.key}-15`).toLocaleDateString(undefined, {month:'long', year:'numeric'}); return <div className="tj-jr-month" key={month.key}>
      <div className="tj-jr-month-head"><b>{label}</b><span className={tone(total)}>{money(total)}</span></div>
      {month.trades.map((trade, index) => { const row = byId.get(trade.id), previous = month.trades[index - 1], day = trade.date ? asDate(trade.date) : null, buy = trade.direction === 'BUY'; return <React.Fragment key={trade.id}>
        {previous?.date !== trade.date && day && <div className="tj-jr-day">{day.toLocaleDateString(undefined, {weekday:'short'})} {day.getDate()}</div>}
        <button type="button" className="tj-jr-row" onClick={() => onOpen(trade.id)}>
          <span className={`tj-jr-side ${buy ? 'is-buy' : 'is-sell'}`} aria-hidden="true">{buy ? 'BUY' : 'SELL'}</span>
          <span className="tj-jr-row-text"><b>{trade.asset || 'No instrument'}<span className="tj-jr-sr"> {trade.direction}</span></b><small>{[trade.time, trade.entrySession || trade.session, entryTypeLabel(trade)].filter(Boolean).join(' · ')}</small></span>
          {row.running ? <span className="tj-jr-run">Running</span> : <span className="tj-jr-res"><b className={tone(trade.pnl)}>{money(trade.pnl)}</b><small>{rrText(trade.rr)}</small></span>}
        </button>
      </React.Fragment>; })}
    </div>; })}
    {rows.length > limit && <button type="button" className="tj-jr-more" onClick={() => setLimit(value => value + PAGE_SIZE)}><span>Show {Math.min(PAGE_SIZE, rows.length - limit)} more</span></button>}
    {!rows.length && <div className="tj-jr-empty"><p>No trades match these filters.</p><button type="button" onClick={onReset}>Clear filters</button></div>}
    {sheet && <FilterSheet filters={filters} onFilters={onFilters} onReset={onReset} count={count} options={options} onClose={closeSheet}/>}
  </>;
}

const pipText = value => value == null ? '—' : `${value > 0 ? '+' : value < 0 ? '−' : ''}${Math.abs(value).toLocaleString(undefined, {maximumFractionDigits:1})} pips`;
const ratingOf = trade => { const rules = trade.ruleEvaluations || [], kept = rules.filter(rule => rule.checked).length; const parts = {rules:rules.length ? kept / rules.length * 2 : 0, result:trade.pnl > 0 ? 1 : trade.pnl < 0 ? -1 : 0, markup:trade.premarketMarkupId ? 2 : 0, mistakes:(trade.mistakes || []).length}; const total = Number.isFinite(Number(trade.rating)) && trade.rating !== '' && trade.rating != null ? Number(trade.rating) : Math.min(5, Math.max(0, parts.rules + parts.result + parts.markup - parts.mistakes)); return {parts, total}; };

// Entry, stop, target and exit with their pips, a Price / Pips switch, and where the trade closed between stop and target.
function Levels({trade, running}) {
  const pips = tradePips(trade, () => running);
  const prices = trade.calculationMethod !== 'pips' && [trade.entryPrice, trade.stopLossPrice, trade.takeProfitPrice, trade.exitPrice].some(value => value !== '' && value != null);
  const [mode,setMode] = useState(prices ? 'price' : 'pips');
  if(!prices && !pips) return null;
  const has = value => value !== '' && value != null;
  const rows = [
    ['Target', 'is-target', trade.takeProfitPrice, pips?.target == null ? null : pips.target],
    ['Exit', 'is-exit', running ? null : trade.exitPrice, running ? null : pips?.result ?? null],
    ['Entry', 'is-entry', trade.entryPrice, null],
    ['Stop', 'is-stop', trade.stopLossPrice, pips?.stop == null ? null : -pips.stop],
  ].filter(([label, , price, pip]) => mode === 'price' ? has(price) : label === 'Entry' ? false : pip != null);
  const stop = pips?.stop, target = pips?.target, result = pips?.result;
  const span = stop && target ? stop + target : null, at = value => `${Math.min(100, Math.max(0, value / span * 100))}%`;
  return <article className="tj-jr-sec"><header><h3>Levels</h3>{prices && pips && <span className="tj-jr-sw" role="group" aria-label="Show levels as">{[['price','Price'],['pips','Pips']].map(([id, label]) => <button type="button" key={id} aria-pressed={mode === id} onClick={() => setMode(id)}>{label}</button>)}</span>}</header>
    {rows.length ? <div className="tj-jr-ladder">{rows.map(([label, tone, price, pip]) => <div key={label} className={tone}><i aria-hidden="true"/><span>{label}</span>{mode === 'price' ? <><b>{price}</b><small className={label === 'Exit' ? (pip > 0 ? 'pos' : pip < 0 ? 'neg' : '') : ''}>{pip == null ? '—' : pipText(pip)}</small></> : <b className={label === 'Exit' ? (pip > 0 ? 'pos' : pip < 0 ? 'neg' : '') : ''}>{pipText(pip)}</b>}</div>)}</div> : <p className="tj-jr-none">Not recorded.</p>}
    {span && <><div className="tj-jr-range" aria-hidden="true"><i className="is-stop" style={{left:'0%'}}/><i className="is-entry" style={{left:at(stop)}}/>{result != null && !running && <i className="is-exit" style={{left:at(stop + result)}}/>}<i className="is-target" style={{left:'100%'}}/></div>
      <div className="tj-jr-range-lbl"><span>Stop</span><span>Planned {(target / stop).toFixed(1)}R{result > 0 && !running ? ` · caught ${Math.round(result / target * 100)}%` : ''}</span><span>Target</span></div></>}
  </article>;
}

// Rules: how many were kept, only the broken ones listed, the full list on request.
function ProcessCard({trade}) {
  const [all,setAll] = useState(false);
  const rules = trade.ruleEvaluations || [], kept = rules.filter(rule => rule.checked), broken = rules.filter(rule => !rule.checked);
  const {parts, total} = ratingOf(trade);
  const confluences = confluenceLabels(trade), mistakes = trade.mistakes || [];
  const sign = value => value > 0 ? `+${value}` : value < 0 ? `−${Math.abs(value)}` : '0';
  const rule = item => <div key={item.ruleId || item.name} className={`tj-jr-rule${item.checked ? '' : ' is-off'}`}><i aria-hidden="true">{item.checked ? <Check size={13} strokeWidth={3.5}/> : '—'}</i><span>{item.name || 'Rule'}</span></div>;
  return <article className="tj-jr-sec"><header><h3>Process</h3></header>
    <div className="tj-jr-score"><div><b>{total.toFixed(1)} / 5</b><small>Trade rating</small></div><span className="tj-jr-stars" aria-label={`${total.toFixed(1)} of 5 stars`}>{[1,2,3,4,5].map(star => <i key={star} className={total >= star - .25 ? 'is-on' : ''} aria-hidden="true"/>)}</span></div>
    <div className="tj-jr-parts"><div><small>Rules</small><b>{parts.rules.toFixed(1)}/2</b></div><div><small>Result</small><b className={parts.result > 0 ? 'pos' : parts.result < 0 ? 'neg' : ''}>{sign(parts.result)}</b></div><div><small>Trade Plan</small><b className={parts.markup ? 'pos' : ''}>{sign(parts.markup)}</b></div><div><small>Mistakes</small><b className={parts.mistakes ? 'neg' : ''}>{parts.mistakes ? `−${parts.mistakes}` : '0'}</b></div></div>
    {rules.length ? <>
      <div className="tj-jr-sub"><span>Rules</span><b>{broken.length ? `${kept.length} of ${rules.length} kept` : `All ${rules.length} kept`}</b></div>
      <div className="tj-jr-rbar" aria-hidden="true"><i data-chart-fill="horizontal" style={{width:`${kept.length / rules.length * 100}%`}}/></div>
      {broken.length > 0 && !all && <><div className="tj-jr-sub"><span>Broken</span></div><div className="tj-jr-rulelist">{broken.map(rule)}</div></>}
      {all && <div className="tj-jr-rulelist">{rules.map(rule)}</div>}
      {broken.length > 0 && <button type="button" className="tj-jr-link" aria-expanded={all} onClick={() => setAll(open => !open)}>{all ? 'Hide' : `Show all ${rules.length} rules`}</button>}
    </> : <div className="tj-jr-sub"><span>Rules</span><b>Not recorded</b></div>}
    <div className="tj-jr-sub"><span>Mood</span></div>
    {trade.moodBefore || trade.moodAfter ? <div className="tj-jr-moods"><div><small>Before</small><b className="pos">{trade.moodBefore || '—'}</b></div><ArrowRight size={16} aria-hidden="true"/><div><small>After</small><b className="neg">{trade.moodAfter || '—'}</b></div></div> : <p className="tj-jr-none">Not recorded.</p>}
    <div className="tj-jr-sub"><span>Confluences</span><b>{confluences.length}</b></div>
    {confluences.length ? <div className="tj-jr-chips">{confluences.map(item => <span className="tj-jr-chip is-ok" key={item}>{item}</span>)}</div> : <p className="tj-jr-none">None tagged.</p>}
    <div className="tj-jr-sub"><span>Mistakes</span><b>{mistakes.length}</b></div>
    {mistakes.length ? <div className="tj-jr-chips">{mistakes.map(item => <span className="tj-jr-chip is-bad" key={item}>{item}</span>)}</div> : <p className="tj-jr-none">None logged.</p>}
  </article>;
}

function TradeDetail({row, position, total, money, date, balances, markups, noteOf, renderScreenshot, onStep, onReview, onEdit, onDelete, onLinkMarkup}) {
  const {trade, running} = row;
  const [actions,setActions] = useState(false), [confirming,setConfirming] = useState(false), [link,setLink] = useState(trade.premarketMarkupId || '');
  useEffect(() => { setActions(false); setConfirming(false); setLink(trade.premarketMarkupId || ''); }, [trade.id, trade.premarketMarkupId]);
  const figures = journalTradeMoney(trade, balances), held = journalHeldLabel(trade), note = noteOf(trade);
  const linked = markups.find(markup => markup.id === trade.premarketMarkupId);
  const pips = tradePips(trade, () => running);
  const buy = trade.direction === 'BUY';
  const accountTotal = figures.accounts.reduce((sum, account) => sum + account.pnl, 0);
  return <>
    <PhoneHeaderSlot><div className="tj-jr-detail-nav"><button type="button" aria-label="Older trade" disabled={position >= total - 1} onClick={() => onStep(1)}><span><ChevronUp size={18}/></span></button><small>{position + 1} / {total}</small><button type="button" aria-label="Newer trade" disabled={position <= 0} onClick={() => onStep(-1)}><span><ChevronDown size={18}/></span></button></div></PhoneHeaderSlot>
    <section className={`tj-jr-dhero is-${running ? 'run' : trade.pnl > 0 ? 'win' : trade.pnl < 0 ? 'loss' : 'flat'}`}>
      <div className="tj-jr-dpair"><b>{trade.asset || 'No instrument'}</b><em className={buy ? 'is-buy' : 'is-sell'}>{buy ? 'BUY' : 'SELL'}</em></div>
      <p>{[trade.date ? date(trade.date) : '—', trade.entrySession || trade.session, entryTypeLabel(trade)].filter(Boolean).join(' · ')}</p>
      <strong className={running ? 'amb' : tone(trade.pnl)}>{running ? 'Running' : rrText(trade.rr)}</strong>
      {!running && <div className={`tj-jr-dmoney ${tone(trade.pnl)}`}>{money(trade.pnl)}{pips?.result != null && ` · ${pipText(pips.result)}`} <span>· {row.return >= 0 ? '+' : ''}{row.return.toFixed(2)}% return</span></div>}
      {(trade.time || trade.closeTime) && <div className="tj-jr-held"><div>Entry<b>{trade.time || '—'}</b></div><div>{held && <span>Held {held}</span>}</div><div>Exit<b>{running ? '—' : trade.closeTime || '—'}</b></div></div>}
      <div className="tj-jr-detail-actions"><button type="button" className={`is-primary${row.reviewed ? ' is-done' : ''}`} disabled={running} onClick={() => onReview(trade, row.reviewed)}>{running ? 'Trade open' : row.reviewed ? <><Check size={16} strokeWidth={3}/>Reviewed</> : 'Write review'}</button><button type="button" aria-label="Edit trade" onClick={() => onEdit(trade)}><Pencil size={18}/></button><button type="button" aria-label="More actions" aria-expanded={actions} onClick={() => { setActions(open => !open); setConfirming(false); }}><Ellipsis size={18}/></button></div>
      {actions && <button type="button" className={`tj-jr-delete ${confirming ? 'is-armed' : ''}`} onClick={() => { if(confirming) onDelete(trade.id); else setConfirming(true); }}>{confirming ? 'Tap again to permanently delete' : 'Delete trade'}</button>}
    </section>
    <Levels key={trade.id} trade={trade} running={running}/>
    <article className="tj-jr-sec"><header><h3>Numbers</h3></header><div className="tj-jr-kv">
      <div><small>Gross P&amp;L</small><b className={tone(figures.gross)}>{figures.gross == null ? '—' : money(figures.gross)}</b></div>
      <div><small>Costs</small><b>{figures.costs ? money(-Math.abs(figures.costs)) : '—'}</b></div>
      <div><small>Held for</small><b>{held || '—'}</b></div>
      <div><small>Entry model</small><b>{entryTypeLabel(trade) || '—'}</b></div>
    </div></article>
    <article className="tj-jr-sec"><header><h3>By account</h3>{figures.accounts.length > 0 && <small className={tone(accountTotal)}>{money(accountTotal)}</small>}</header>
      {figures.accounts.length ? figures.accounts.map(account => <div className="tj-jr-account" key={account.id}><span>{account.name}</span><b className={tone(account.pnl)}>{money(account.pnl)}</b></div>) : <p className="tj-jr-none">Not recorded.</p>}</article>
    <ProcessCard key={`p-${trade.id}`} trade={trade}/>
    <article className="tj-jr-sec"><header><h3>Screenshots</h3>{row.screenshots.length > 0 && <small>{row.screenshots.length}</small>}</header>
      {row.screenshots.length ? <div className="tj-jr-shots" data-scroll-row="true">{row.screenshots.map(shot => <div className="tj-jr-shot" key={shot.key}>{renderScreenshot(shot)}<span>{shot.label}</span></div>)}</div>
        : <button type="button" className="tj-jr-addimg" onClick={() => onEdit(trade)}><i aria-hidden="true"><Plus size={18}/></i>Add image</button>}</article>
    <article className="tj-jr-sec"><header><h3>Note</h3></header>{note ? <div className="tj-jr-note">{note}</div> : <p className="tj-jr-none">No note yet.</p>}</article>
    <article className="tj-jr-sec"><header><h3>Linked trade plan</h3><small>{linked ? linked.status || 'Linked' : 'Not linked'}</small></header>
      <ThemeSelect label="Linked trade plan" value={link} onChange={event => setLink(event.target.value)}><option value="">No linked trade plan</option>{markups.map(markup => <option key={markup.id} value={markup.id}>{[markup.date, markup.instrument, markup.bias].filter(Boolean).join(' · ')}</option>)}</ThemeSelect>
      {link !== (trade.premarketMarkupId || '') && <button type="button" className="tj-jr-link" onClick={() => onLinkMarkup(trade, link)}>Save link</button>}</article>
  </>;
}

export default function MobileJournalTimeline({yearSwitch = null, focusId, focusKey, trades, allTrades, decorate, netPnl, count, filters, onFilters, onReset, search, onSearch, money, date, balances, markups, noteOf, renderScreenshot, onReview, onEdit, onDelete, onLinkMarkup, onNewTrade, locked=false}) {
  const rootRef = useRef(null), listScroll = useRef(0);
  const [selected,setSelected] = useState(() => focusId ?? null);
  useNavStep('trade-detail', !!selected, () => setSelected(null));
  const rows = useMemo(() => journalNewestFirst(trades).map(decorate), [trades, decorate]);
  const options = useMemo(() => journalFilterOptions(allTrades), [allTrades]);
  const content = () => phoneScrollTarget(rootRef.current);
  const position = rows.findIndex(row => row.trade.id === selected);
  useStepMotion(position >= 0 ? 1 : 0);
  const open = id => { listScroll.current = content()?.scrollTop || 0; setSelected(id); };
  useEffect(() => { if(selected) content()?.scrollTo({top:0}); }, [selected]);
  const back = () => { setSelected(null); requestAnimationFrame(() => content()?.scrollTo({top:listScroll.current})); };
  // A bell alert opens its trade straight away, and waits for the cleared filters to show it before giving up.
  const focusWait = useRef(focusId != null);
  useEffect(() => { if(focusKey && focusId != null) { focusWait.current = true; setSelected(focusId); } }, [focusKey]);
  useEffect(() => { if(position >= 0) focusWait.current = false; else if(selected && !focusWait.current) setSelected(null); }, [selected, position]);
  useEffect(() => { focusWait.current = false; }, [trades]);
  return <main className="tj-jr" aria-label="Trade Logs" ref={rootRef}>
    {position >= 0 ? <TradeDetail row={rows[position]} position={position} total={rows.length} money={money} date={date} balances={balances} markups={markups} noteOf={noteOf} renderScreenshot={renderScreenshot} onStep={delta => setSelected(rows[position + delta]?.trade.id ?? selected)} onReview={onReview} onEdit={onEdit} onDelete={onDelete} onLinkMarkup={onLinkMarkup}/>
    : <TradeList rows={rows} netPnl={netPnl} money={money} filters={filters} onFilters={onFilters} onReset={onReset} options={options} search={search} onSearch={onSearch} onOpen={open} count={count} onNewTrade={onNewTrade} locked={locked} yearSwitch={yearSwitch}/>}
  </main>;
}
