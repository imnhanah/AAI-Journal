import React, { useMemo, useRef, useState } from 'react';
import { AlertTriangle, Check, ChevronLeft, FileUp, Upload } from 'lucide-react';
import { matchBrokerTrades } from './brokerImportPlan.js';
import { MT5LiveSync } from './MT5LiveSync.jsx';
import './importTradesPage.css';

// Import trades as a full desktop page: choose the account, load a broker file, tick the trades, import.
// Parsing and saving are the journal's own (parse, onImport), so nothing about storage changes.
const fileDay = (value) => { const day = new Date(`${String(value || '').slice(0, 10)}T12:00:00`); return Number.isNaN(day.getTime()) ? '' : day.toLocaleDateString(undefined, { day:'numeric', month:'short', year:'numeric' }); };
const rowDay = (value) => { const day = new Date(`${String(value || '').slice(0, 10)}T12:00:00`); return Number.isNaN(day.getTime()) ? String(value || '') : day.toLocaleDateString(undefined, { day:'2-digit', month:'short' }); };

export default function ImportTradesPage({ account, accounts = [], parse, onImport, money, onBack, onOpenTradeLogs, readOnly = false, liveSync = null, balanceOf = null, initialMode = 'file', isRunning = () => false, onOpenTrade = null }) {
  const [mode, setMode] = useState(() => initialMode === 'live' && liveSync ? 'live' : 'file');
  const [accountId, setAccountId] = useState(() => accounts[0]?.id || '');
  const [file, setFile] = useState(null);
  const [plan, setPlan] = useState(null);
  const [error, setError] = useState('');
  const [picked, setPicked] = useState(() => new Set());
  const [tab, setTab] = useState('all');
  const [showAll, setShowAll] = useState(false);
  const [state, setState] = useState('idle');
  const [progress, setProgress] = useState(0);
  const [imported, setImported] = useState(0);
  const [dragging, setDragging] = useState(false);
  const input = useRef(null);
  const target = accounts.find((item) => item.id === accountId) || accounts[0] || null;
  const targetName = target?.name || account.name;
  const signed = (value) => { const text = String(money(Math.abs(value))).replace(/^[+-]/, ''); return `${value < 0 ? '−' : '+'}${text}`; };

  // Trades already in this journal are matched exactly the way the import matches them.
  const known = useMemo(() => {
    if (!plan?.trades?.length) return new Set();
    const { unique } = matchBrokerTrades(account.trades || [], plan.trades, null, () => false);
    const fresh = new Set(unique);
    return new Set(plan.trades.filter((trade) => !fresh.has(trade)).map((trade) => trade.id));
  }, [plan, account.trades]);

  const load = async (next) => {
    if (!next || readOnly) return;
    setFile(next); setPlan(null); setError(''); setState('idle'); setProgress(0); setTab('all'); setShowAll(false);
    try {
      const parsed = await parse(next);
      if (!parsed?.trades?.length) { setError('No completed BUY or SELL trades were found. Export the account history as HTML, CSV or a tab-separated file.'); return; }
      const { unique } = matchBrokerTrades(account.trades || [], parsed.trades, null, () => false);
      const fresh = new Set(unique);
      setPicked(new Set(parsed.trades.filter((trade) => fresh.has(trade)).map((trade) => trade.id)));
      setPlan(parsed);
    } catch { setError('This file could not be read. Choose another export.'); }
  };
  const reset = () => { setFile(null); setPlan(null); setError(''); setState('idle'); setProgress(0); setPicked(new Set()); if (input.current) input.current.value = ''; };

  const trades = plan?.trades || [];
  const chosen = trades.filter((trade) => picked.has(trade.id));
  const dupCount = trades.filter((trade) => known.has(trade.id)).length;
  const list = trades.filter((trade) => tab === 'all' || (tab === 'new' && !known.has(trade.id)) || (tab === 'dup' && known.has(trade.id)));
  const rows = showAll ? list : list.slice(0, 12);
  const net = chosen.reduce((sum, trade) => sum + (Number(trade.pnl) || 0), 0);
  const wins = chosen.filter((trade) => Number(trade.pnl) > 0).length;
  const days = trades.map((trade) => String(trade.date || '').slice(0, 10)).filter(Boolean).sort();
  const range = days.length ? `${fileDay(days[0])} – ${fileDay(days[days.length - 1])}` : '';
  const cash = plan?.cashMovements?.length || 0;
  const toggle = (id) => setPicked((current) => { const next = new Set(current); if (next.has(id)) next.delete(id); else next.add(id); return next; });

  const run = async () => {
    if (!plan || state === 'busy' || (!chosen.length && !cash)) return;
    setState('busy'); setProgress(0);
    const ok = await onImport({ ...plan, trades: chosen }, setProgress, accounts.length > 1 ? target?.id || null : null);
    if (ok) { setImported(chosen.length); setState('done'); } else setState('idle');
  };

  const step = (n, label, status) => <span className={`itp-step ${status}`}><i>{status === 'is-done' ? <Check size={13}/> : n}</i>{label}</span>;
  const s1 = plan ? 'is-done' : 'is-on', s2 = !plan ? '' : state === 'done' ? 'is-done' : 'is-on', s3 = state === 'done' ? 'is-done' : state === 'busy' ? 'is-on' : '';

  return <section className="itp" aria-labelledby="itp-title">
    <div className="itp-wrap">
      <header className="itp-head">
        <button type="button" className="itp-back" onClick={onBack} disabled={state === 'busy'}><ChevronLeft size={15}/>Settings</button>
        <h1 id="itp-title">Import trades</h1>
        <p>Bring a broker export into your journal. You check every trade before anything is saved, and trades you already have are never added twice.</p>
        {liveSync && <div className="itp-mode" role="tablist" aria-label="How to bring trades in">
          <button type="button" role="tab" aria-selected={mode === 'file'} onClick={() => setMode('file')} disabled={state === 'busy'}>File import</button>
          <button type="button" role="tab" aria-selected={mode === 'live'} onClick={() => setMode('live')} disabled={state === 'busy'}>Live sync</button>
        </div>}
      </header>
      {mode === 'live' && liveSync ? <MT5LiveSync account={account} accounts={accounts} money={money} readOnly={readOnly} isRunning={isRunning} onOpenTrade={onOpenTrade} {...liveSync}/> : <>
      <div className="itp-steps">{step(1, 'Choose file', s1)}<span className="itp-ln"/>{step(2, 'Check trades', s2)}<span className="itp-ln"/>{step(3, 'Import', s3)}</div>

      <div className="itp-cols">
        <div className="itp-left">
          <section className="itp-card">
            <h2><span>1</span>Where should they go?</h2>
            <div className="itp-seg" role="radiogroup" aria-label="Import into">
              {(accounts.length ? accounts : [{ id:'', name:account.name }]).map((item) => { const value = balanceOf ? balanceOf(item.id || null) : null; return <button type="button" key={item.id || 'one'} role="radio" aria-checked={(item.id || '') === (target?.id || '')} disabled={accounts.length < 2 || state === 'busy'} onClick={() => setAccountId(item.id)}><b>{item.name}</b>{Number.isFinite(value) && <small>{String(money(value)).replace(/^\+/, '')}</small>}</button>; })}
            </div>
          </section>

          <section className="itp-card">
            <h2><span>2</span>Your broker file<small>MetaTrader or cTrader</small></h2>
            <input ref={input} className="itp-file-in" type="file" accept=".html,.htm,.csv,.txt,.tsv" aria-label="Choose trade history file" disabled={readOnly || state === 'busy'} onChange={(event) => void load(event.target.files?.[0] || null)}/>
            {plan ? <div className="itp-file">
              <span className="itp-fic"><Check size={17}/></span>
              <span className="itp-ftx"><b>{file?.name}</b><small>{trades.length} trades{cash ? ` · ${cash} cash movement${cash === 1 ? '' : 's'}` : ''}{range ? ` · ${range}` : ''}</small></span>
              <button type="button" className="itp-lnk" disabled={state === 'busy'} onClick={() => { reset(); input.current?.click(); }}>Choose another</button>
            </div> : <button type="button" className={`itp-drop ${dragging ? 'is-over' : ''}`} disabled={readOnly} onClick={() => input.current?.click()}
              onDragOver={(event) => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)}
              onDrop={(event) => { event.preventDefault(); setDragging(false); void load(event.dataTransfer.files?.[0] || null); }}>
              <span className="itp-dic"><Upload size={20}/></span><b>{file && !error ? 'Reading the file…' : 'Drop your history file here'}</b><small>or click to choose it</small>
              <span className="itp-fmt"><em>.html</em><em>.csv</em><em>.txt / .tsv</em></span>
            </button>}
            {error && <p className="itp-err" role="alert"><AlertTriangle size={15}/>{error}</p>}
          </section>

          {plan && <section className="itp-card">
            <h2><span>3</span>Check the trades<small>{chosen.length} of {trades.length} selected</small></h2>
            {dupCount > 0 && <div className="itp-warn"><AlertTriangle size={16}/><span><b>{dupCount} trade{dupCount === 1 ? ' is' : 's are'} already in this journal.</b> They start unticked. Tick one to refresh its details from the file; it is never added twice.</span></div>}
            <div className="itp-tabs">
              {[['all', `All ${trades.length}`], ['new', `New ${trades.length - dupCount}`], ['dup', `Already imported ${dupCount}`]].map(([id, label]) => <button type="button" key={id} aria-pressed={tab === id} onClick={() => { setTab(id); setShowAll(false); }}>{label}</button>)}
              <span className="itp-sp"/>
              <button type="button" onClick={() => setPicked(new Set(trades.filter((trade) => !known.has(trade.id)).map((trade) => trade.id)))}>Select all new</button>
              <button type="button" onClick={() => setPicked(new Set())}>Clear</button>
            </div>
            <div className="itp-tbl" role="table" aria-label="Trades in the file">
              <div className="itp-tr is-head" role="row"><span/><span>Date</span><span>Instrument</span><span>Side</span><span className="itp-r">Result</span></div>
              {rows.map((trade) => { const on = picked.has(trade.id), dup = known.has(trade.id), pnl = Number(trade.pnl) || 0; return <div key={trade.id} role="row" className={`itp-tr ${dup ? 'is-dup' : ''} ${on ? '' : 'is-off'}`}>
                <button type="button" className={`itp-ck ${on ? 'is-on' : ''}`} aria-pressed={on} aria-label={`Include ${trade.asset} ${trade.date}`} disabled={state === 'busy'} onClick={() => toggle(trade.id)}>{on && <Check size={14}/>}</button>
                <span className="itp-d">{rowDay(trade.date)}<small>{trade.time || trade.closeTime || ''}</small></span>
                <span className="itp-a"><b>{trade.asset}</b>{dup && <small>Already in journal</small>}</span>
                <span className={`itp-side ${String(trade.direction).toUpperCase() === 'SELL' ? 'is-sell' : 'is-buy'}`}>{String(trade.direction || '').toUpperCase()}</span>
                <span className={`itp-pnl ${pnl > 0 ? 'is-up' : pnl < 0 ? 'is-down' : ''}`}>{signed(pnl)}</span>
              </div>; })}
              {!rows.length && <p className="itp-empty">No trades here.</p>}
              {list.length > rows.length && <div className="itp-more"><button type="button" className="itp-lnk" onClick={() => setShowAll(true)}>Show all {list.length}</button></div>}
            </div>
          </section>}
        </div>

        <aside className="itp-sum" aria-label="Import summary">
          <div className="itp-sh"><small>{state === 'done' ? 'Imported' : 'Ready to import'}</small><strong>{state === 'done' ? imported : chosen.length}</strong><span>trades into {targetName}</span></div>
          <dl>
            <dt>Net result</dt><dd className={net > 0 ? 'is-up' : net < 0 ? 'is-down' : ''}>{plan ? signed(net) : '—'}</dd>
            <dt>Wins</dt><dd>{plan ? `${wins} of ${chosen.length}` : '—'}</dd>
            <dt>Dates</dt><dd>{range || '—'}</dd>
            <dt>Cash movements</dt><dd>{plan ? cash || 'None' : '—'}</dd>
            <dt>Skipped</dt><dd>{plan ? `${trades.length - chosen.length} trades` : '—'}</dd>
          </dl>
          {state === 'busy' ? <div className="itp-prog"><div className="itp-bar"><i style={{ width:`${progress}%` }}/></div><small>Importing… {progress}%</small></div>
            : state === 'done' ? <div className="itp-done"><span><Check size={22}/></span><b>{imported} trade{imported === 1 ? '' : 's'} imported</b><small>They're in Trade Logs now.</small><button type="button" className="itp-btn is-pri" onClick={onOpenTradeLogs}>Open Trade Logs</button><button type="button" className="itp-lnk" onClick={reset}>Import another file</button></div>
            : <div className="itp-acts"><button type="button" className="itp-btn is-pri" disabled={readOnly || !plan || (!chosen.length && !cash)} onClick={run}><FileUp size={16}/>Import {plan ? `${chosen.length} ` : ''}trades</button><button type="button" className="itp-btn" onClick={onBack}>Cancel</button></div>}
        </aside>
      </div>
      </>}
    </div>
  </section>;
}
