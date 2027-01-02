import {additionalScreenshotImages} from './legacyScreenshotMedia.js';
import React, {useEffect, useMemo, useState} from 'react';
import {Edit3, Image as ImageIcon, Plus, Search, SlidersHorizontal, Trash2} from 'lucide-react';
import {ConfirmDeleteButton} from './JournalControls.jsx';
import {markupStatus} from './markupLifecycle.js';
import {loadJournalImage} from './journalCloudCache.js';
import {usePageState} from './NavigationSession.jsx';
import {useNavStep} from './useBackNavigation.js';
import {useStepMotion} from './MobilePageStage.jsx';
import {scrollPhoneTo} from './phoneScroll.js';
import PhoneHeaderSlot from './PhoneHeaderSlot.jsx';
import YearSwitch from './YearSwitch.jsx';
import {dataYears, useLatestYear} from './latestYear.js';
import './mobileMarkupsV2.css';

const SLOT_LABELS = {
  preHTF: 'HTF chart', preH4: 'MTF chart', preM15: 'LTF chart',
  postH4: 'Post-session MTF', postM15: 'Post-session LTF',
};
const PRE_SLOTS = ['preHTF', 'preH4', 'preM15'];
const POST_SLOTS = ['postH4', 'postM15'];
const FILTERS = ['All', 'Executed', 'Planned', 'Watching', 'Not Executed', 'Linked'];

const imageSource = image => {
  if (typeof image === 'string') return image;
  if (!image || typeof image !== 'object') return '';
  return image.src || image.url || image.dataUrl || image.source || image.data || image.image || image.preview || image.file?.dataUrl || image.file?.src || '';
};
const dateLabel = value => {
  if (!value) return 'Undated';
  const date = new Date(`${String(value).slice(0, 10)}T12:00:00`);
  return Number.isNaN(date.getTime()) ? String(value) : new Intl.DateTimeFormat(undefined, {month:'short', day:'numeric', year:'numeric'}).format(date);
};
const monthLabel = value => {
  const date = new Date(`${String(value || '').slice(0, 10)}T12:00:00`);
  return Number.isNaN(date.getTime()) ? 'Undated' : new Intl.DateTimeFormat(undefined, {month:'long', year:'numeric'}).format(date);
};
const money = (value, currency = 'USD') => {
  const amount = Number(value || 0);
  try { return `${amount >= 0 ? '+' : '−'}${new Intl.NumberFormat(undefined, {style:'currency', currency, minimumFractionDigits:2, maximumFractionDigits:2}).format(Math.abs(amount))}`; }
  catch { return `${amount >= 0 ? '+' : '−'}$${Math.abs(amount).toFixed(2)}`; }
};
const statusClass = value => String(value || 'Planned').toLowerCase().replace(/\s+/g, '-');
const biasClass = value => /bullish/i.test(value || '') ? 'bullish' : /bearish/i.test(value || '') ? 'bearish' : 'neutral';

function MarkupImage({source, label, onView, cover = false}) {
  const [resolved, setResolved] = useState('');
  const [error, setError] = useState(false);
  useEffect(() => {
    let active = true;
    setResolved(''); setError(false);
    if (!source) { setError(true); return undefined; }
    loadJournalImage(source).then(value => { if (active) setResolved(value); }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [source]);
  if (cover) return <div className={`tj-mk2-cover ${error ? 'is-empty' : ''}`} aria-label={label}>
    {resolved ? <img src={resolved} alt="Trade plan chart" loading="lazy"/> : <span><ImageIcon size={18}/>{error ? 'No chart saved' : 'Loading chart…'}</span>}
  </div>;
  return <button type="button" className={`tj-mk2-chart ${error ? 'is-empty' : ''}`} disabled={!resolved} onClick={() => resolved && onView(resolved)} aria-label={resolved ? `View ${label}` : `${label} unavailable`}>
    {resolved ? <img src={resolved} alt={label} loading="lazy"/> : <span><ImageIcon size={18}/>{error ? 'No chart' : 'Loading…'}</span>}
    <small>{label}</small>
  </button>;
}

function PlanRows({markup}) {
  const rows = [['Market structure', markup.structure], ['Key levels & liquidity', markup.levels], ['Expectations', markup.notes]];
  return <div className="tj-mk2-plan">{rows.map(([label, value]) => <div key={label} className="tj-mk2-plan-row"><strong>{label}</strong><p>{String(value || '').trim() || 'Not recorded'}</p></div>)}</div>;
}

export default function MobileMarkupsV2({markups = [], trades = [], currency = 'USD', readOnly = false, onNew, onEdit, onDelete, onTrade, onViewImage}) {
  const [query, setQuery] = usePageState('markups-mobile-v2', 'query', '');
  const [filter, setFilter] = usePageState('markups-mobile-v2', 'filter', 'All');
  const [descending, setDescending] = usePageState('markups-mobile-v2', 'descending', true);
  const [selectedId, setSelectedId] = usePageState('markups-mobile-v2', 'selectedId', null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  // Same year switch as desktop: years with trade plans plus the current year; opens on the newest year with plans.
  const thisYear = String(new Date().getFullYear());
  const [year, setYearRaw] = usePageState('markups-mobile-v2', 'year', thisYear);
  const setYear = useLatestYear(year, setYearRaw, markups, thisYear);
  const planYears = useMemo(() => dataYears(markups, thisYear), [markups, thisYear]);
  const linkedFor = markup => trades.filter(trade => String(trade.premarketMarkupId || '') === String(markup.id));
  const statusFor = markup => linkedFor(markup).length ? 'Executed' : markupStatus(markup.status);
  const pnlFor = markup => linkedFor(markup).reduce((total, trade) => total + Number(trade.pnl || 0), 0);
  const chartsFor = markup => [...PRE_SLOTS, ...POST_SLOTS].flatMap(slot => (markup.screenshots?.[slot] || []).map(imageSource).filter(Boolean));
  const selected = markups.find(markup => String(markup.id) === String(selectedId));
  useStepMotion(selected ? 1 : 0);

  const filtered = useMemo(() => {
    const needle = String(query || '').trim().toLowerCase();
    return markups.filter(markup => {
      const linked = linkedFor(markup);
      const status = statusFor(markup);
      const matchesText = !needle || [markup.instrument, markup.market, markup.bias, status, markup.date].filter(Boolean).join(' ').toLowerCase().includes(needle);
      const matchesFilter = filter === 'All' || (filter === 'Linked' ? linked.length > 0 : status === filter);
      return matchesText && matchesFilter && String(markup.date || '').startsWith(String(year));
    }).sort((left, right) => {
      const comparison = `${left.date || ''} ${left.time || ''}`.localeCompare(`${right.date || ''} ${right.time || ''}`);
      return descending ? -comparison : comparison;
    });
  }, [markups, trades, query, filter, descending, year]);

  const groups = useMemo(() => {
    const result = [];
    let current = null;
    filtered.forEach(markup => {
      const key = String(markup.date || '').slice(0, 7) || 'undated';
      if (key !== current) { current = key; result.push({key, label:monthLabel(markup.date), rows:[]}); }
      result[result.length - 1].rows.push(markup);
    });
    return result;
  }, [filtered]);

  const linked = markups.filter(markup => linkedFor(markup).length > 0);
  const executed = markups.filter(markup => statusFor(markup) === 'Executed').length;
  const linkedTradeCount = linked.reduce((total, markup) => total + linkedFor(markup).length, 0);
  const linkedPnl = linked.reduce((total, markup) => total + pnlFor(markup), 0);
  const openDetail = id => { setSelectedId(id); window.requestAnimationFrame(() => scrollPhoneTo(document.querySelector('.tj-content'),{top:0,behavior:'smooth'})); };
  const closeDetail = () => { setSelectedId(null); window.requestAnimationFrame(() => scrollPhoneTo(document.querySelector('.tj-content'),{top:0,behavior:'smooth'})); };
  useNavStep('markup-detail', !!selectedId, closeDetail);

  const [searching, setSearching] = useState(Boolean(query));
  const header = <PhoneHeaderSlot>{selected
    ? <div className="tj-mk2-head"><button type="button" disabled={readOnly} onClick={() => onEdit(selected)} aria-label="Edit trade plan"><span><Edit3 size={17}/></span></button></div>
    : <div className="tj-mk2-head"><YearSwitch asString className="tj-phone-year-switch" years={planYears} value={year} onChange={setYear} label="trade plan year"/><button type="button" aria-label="Search trade plans" aria-expanded={searching} onClick={() => { if (searching) setQuery(''); setSearching(open => !open); }}><span><Search size={18}/></span></button><button type="button" aria-label="Sort and filter trade plans" aria-expanded={filtersOpen} aria-pressed={filter !== 'All' || !descending} onClick={() => setFiltersOpen(open => !open)}><span><SlidersHorizontal size={18}/>{(filter !== 'All' || !descending) && <b aria-hidden="true"/>}</span></button></div>}</PhoneHeaderSlot>;

  if (selected) {
    const linkedTrades = linkedFor(selected);
    const pre = PRE_SLOTS.flatMap(slot => (selected.screenshots?.[slot] || []).map(imageSource).filter(Boolean).map(source => ({source, label:SLOT_LABELS[slot]})));
    const post = POST_SLOTS.flatMap(slot => (selected.screenshots?.[slot] || []).map(imageSource).filter(Boolean).map(source => ({source, label:SLOT_LABELS[slot]})));
    const recovered=additionalScreenshotImages(selected.screenshots,[...PRE_SLOTS,...POST_SLOTS]);
    const review = selected.sessionReview || {};
    const reviewRows = [['Did the market play out as expected?', review.marketOutcome], ['Did you wait for key conditions?', review.waitedForConditions], ['If you traded outside the plan, why?', review.outsidePlanReason]];
    const reviewed = reviewRows.some(([, value]) => String(value || '').trim());
    const status = statusFor(selected);
    const pnl = pnlFor(selected);
    const rr = linkedTrades.reduce((total, trade) => total + (Number(trade.rr) || 0), 0);
    const charts = [...pre, ...post];
    return <main className="tj-mk2 tj-mk2-detail" aria-label="Trade plan details">
      {header}
      <section className="tj-mk2-card3">
        <div className="tj-mk2-top"><b>{selected.instrument || 'Untitled trade plan'}</b><span className={`tj-mk2-bias is-${biasClass(selected.bias)}`}>{selected.bias || 'No bias'}</span><span className={`tj-mk2-status is-${statusClass(status)}`}>{status}</span></div>
        <p className="tj-mk2-when">{dateLabel(selected.date)} · {selected.time || '—'} · {selected.market || 'No session'}</p>
        <div className="tj-mk2-stats"><div><small>Trades</small><b>{linkedTrades.length}</b></div><div><small>Linked P&amp;L</small><b className={!linkedTrades.length ? '' : pnl < 0 ? 'is-loss' : 'is-profit'}>{linkedTrades.length ? money(pnl, currency) : '—'}</b></div><div><small>Result</small><b className={!linkedTrades.length ? '' : rr < 0 ? 'is-loss' : 'is-profit'}>{linkedTrades.length ? `${rr > 0 ? '+' : ''}${rr.toFixed(1)}R` : '—'}</b></div></div>
      </section>
      <section className="tj-mk2-sec"><h3>Charts{charts.length > 0 && <em>{charts.length}</em>}</h3>{charts.length ? <div className="tj-mk2-gallery" data-scroll-row="true">{charts.map(({source,label}, index) => <MarkupImage key={`${source}-${index}`} source={source} label={label} onView={onViewImage}/>)}</div> : <p className="tj-mk2-muted">No charts saved.</p>}</section>
      <section className="tj-mk2-sec"><h3>Plan</h3><PlanRows markup={selected}/></section>
      <section className="tj-mk2-sec"><h3>Trades from this plan</h3><div className="tj-mk2-trades">{linkedTrades.length ? linkedTrades.map(trade => <div key={trade.id}><i className={String(trade.direction).toUpperCase() === 'SELL' ? 'is-sell' : 'is-buy'} aria-hidden="true">{String(trade.direction).toUpperCase() === 'SELL' ? 'SELL' : 'BUY'}</i><span><strong>{trade.asset || selected.instrument || 'Trade'}</strong><small>{dateLabel(trade.date)} · {trade.time || '—'}{trade.rr != null ? ` · ${Number(trade.rr).toFixed(2)}R` : ''}</small></span><b className={Number(trade.pnl || 0) < 0 ? 'is-loss' : 'is-profit'}>{money(trade.pnl, currency)}</b></div>) : <p className="tj-mk2-muted">No trades linked yet.</p>}</div></section>
      <section className="tj-mk2-sec"><h3>After the session</h3><div className="tj-mk2-review">{reviewRows.map(([label, value]) => <div key={label}><strong>{label}</strong><p>{String(value || '').trim() || 'Not reviewed yet'}</p></div>)}</div>
        {!reviewed && <button type="button" className="tj-mk2-soft" disabled={readOnly} onClick={() => onEdit(selected)}>Write review</button>}</section>
      {recovered.length>0&&<section className="tj-mk2-sec"><h3>Recovered legacy images</h3><div className="tj-mk2-gallery">{recovered.map((item,index)=><MarkupImage key={index} source={item.src} label="Recovered legacy image" onView={onViewImage}/>)}</div></section>}
      <div className="tj-mk2-detail-actions"><button type="button" className="tj-mk2-primary" disabled={readOnly} onClick={() => onTrade(selected)}><Plus size={17}/>Log trade from this trade plan</button><ConfirmDeleteButton className="tj-mk2-danger" title="Delete trade plan" disabled={readOnly} onClick={() => onDelete(selected.id)}><Trash2 size={17}/>Delete trade plan</ConfirmDeleteButton></div>
    </main>;
  }

  const quick = [['All', 'All'], ['Executed', 'Executed'], ['Not executed', 'Not Executed']];
  return <main className="tj-mk2" aria-label="Trade plans">
    {header}
    {markups.length === 0 ? <section className="tj-mk2-blank" aria-label="No trade plans yet">
      <span className="tj-mk2-blank-icon" aria-hidden="true"><ImageIcon size={34}/></span>
      <h2>Plan before you trade</h2>
      <p>A trade plan is your pre-trade plan: the levels, the bias and the reason. Link it to a trade later to see which plans pay.</p>
      <button type="button" className="tj-mk2-blank-cta" disabled={readOnly} onClick={onNew}><Plus size={18}/>New trade plan</button>
      <ol className="tj-mk2-blank-steps"><li><b>1 · Mark</b>Levels and bias</li><li><b>2 · Trade</b>Link the entry</li><li><b>3 · Review</b>See linked P&amp;L</li></ol>
    </section> : <>
    {searching && <label className="tj-mk2-search"><Search size={18} aria-hidden="true"/><input autoFocus value={query} onChange={event => setQuery(event.target.value)} placeholder="Search instrument, session or bias" aria-label="Search trade plans"/><button type="button" onClick={() => { setQuery(''); setSearching(false); }}>Cancel</button></label>}
    {filtersOpen && <div className="tj-mk2-filter-menu" role="group" aria-label="Trade plan filter">{FILTERS.map(value => <button type="button" key={value} aria-pressed={filter === value} onClick={() => { setFilter(value); setFiltersOpen(false); }}>{value}</button>)}<button type="button" aria-pressed={!descending} onClick={() => setDescending(value => !value)}>{descending ? 'Newest first' : 'Oldest first'}</button></div>}
    <div className="tj-mk2-quick" role="group" aria-label="Show">{quick.map(([label, value]) => <button type="button" key={value} aria-pressed={filter === value} onClick={() => setFilter(value)}>{label}</button>)}</div>
    <section className="tj-mk2-card3" aria-label="Your planning edge"><small className="tj-mk2-kick">Planning edge</small><div className="tj-mk2-big"><b>{markups.length}</b><span>trade plan{markups.length === 1 ? '' : 's'}</span></div>
      <div className="tj-mk2-stats"><div><small>Executed</small><b>{executed}</b></div><div><small>Linked trades</small><b>{linkedTradeCount}</b></div><div><small>Linked P&amp;L</small><b className={!linkedTradeCount ? '' : linkedPnl < 0 ? 'is-loss' : 'is-profit'}>{linkedTradeCount ? money(linkedPnl, currency) : '—'}</b></div></div></section>
    <button type="button" className="tj-mk2-new" disabled={readOnly} onClick={onNew}><Plus size={18}/>New trade plan</button>
    <section className="tj-mk2-library" aria-label="Trade plans">
      {groups.length ? groups.map(group => { const total = group.rows.reduce((sum, markup) => sum + pnlFor(markup), 0), any = group.rows.some(markup => linkedFor(markup).length); return <section className="tj-mk2-month" key={group.key}><h3><span>{group.label}</span>{any && <b className={total < 0 ? 'is-loss' : 'is-profit'}>{money(total, currency)}</b>}</h3>{group.rows.map(markup => { const linkedTrades = linkedFor(markup); const pnl = pnlFor(markup); const status = statusFor(markup); const cover = chartsFor(markup)[0];
        return <button type="button" key={markup.id} className="tj-mk2-row" onClick={() => openDetail(markup.id)} aria-label={`Open ${markup.instrument || 'trade plan'} details`}>
          <MarkupImage source={cover} label="Trade plan chart" cover/>
          <span className="tj-mk2-row-text"><b>{markup.instrument || 'Untitled trade plan'}<i className={`tj-mk2-bias is-${biasClass(markup.bias)}`}>{markup.bias || 'No bias'}</i></b><small>{markup.market || 'No session'} · {dateLabel(markup.date)} · {markup.time || '—'}</small></span>
          <span className="tj-mk2-row-res"><b className={!linkedTrades.length ? '' : pnl < 0 ? 'is-loss' : 'is-profit'}>{linkedTrades.length ? money(pnl, currency) : '—'}</b><small>{status}</small></span>
        </button>; })}</section>; }) : <div className="tj-mk2-empty">No trade plans match this search or filter.</div>}
    </section>
    </>}
  </main>;
}
