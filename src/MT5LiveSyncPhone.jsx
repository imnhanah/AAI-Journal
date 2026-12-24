// Phone: Live sync as its own page (More → Live sync). Same keys, inbox and rules as the desktop
// Live sync tab, laid out for a phone: status card, then Running / Synced / Setup tabs.
// Installing the EA happens on the computer that runs MT5, so the phone only makes or turns off keys.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, ChevronRight, Copy, KeyRound, Lock, Mail, Monitor, Radio, TrendingDown, TrendingUp } from 'lucide-react';
import { MT5_LIVE_TAG, mt5AccountFigures, mt5Money, sortInbox } from './mt5Sync.js';
import './mt5LiveSyncPhone.css';

const ONLINE_MINUTES = 20;
const minutesSince = (iso) => { const ms = Date.parse(iso || ''); return Number.isFinite(ms) ? (Date.now() - ms) / 60000 : Infinity; };
const ago = (iso) => {
  const m = minutesSince(iso);
  if (!Number.isFinite(m)) return 'not yet';
  if (m < 1) return 'just now';
  if (m < 60) return `${Math.round(m)} min ago`;
  const d = new Date(iso);
  return m < 1440 ? d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString(undefined, { weekday: 'short', hour: '2-digit', minute: '2-digit' });
};
const linkState = (link) => !link ? 'none' : !link.last_ping_at ? 'waiting' : minutesSince(link.last_ping_at) <= ONLINE_MINUTES ? 'online' : 'offline';
const STATE_LABEL = { none: 'No key yet', waiting: 'Waiting for the EA', online: 'Online', offline: 'Offline' };
function copyText(text, done) { try { navigator.clipboard.writeText(text).then(() => done(true), () => done(false)); } catch { done(false); } }

function LockCard({ contact }) {
  const [copied, setCopied] = useState(false);
  return <section className="ls-lock" role="note">
    <div className="ls-row"><span className="ls-ring is-off"><Lock size={20} aria-hidden="true"/></span><div><b>Live sync is locked</b><small>Ask the journal admin to switch it on for your account.</small></div></div>
    <div className="ls-mail"><Mail size={15} aria-hidden="true"/><span>{contact}</span></div>
    <button type="button" className="ls-btn is-ghost" onClick={() => copyText(contact, setCopied)}>{copied ? <><Check size={15}/>Copied</> : <><Copy size={15}/>Copy email</>}</button>
  </section>;
}

function KeyCard({ target, link, fresh, busy, readOnly, onMake, onRevoke }) {
  const [copied, setCopied] = useState(false);
  const [sure, setSure] = useState(false);
  useEffect(() => { if (!sure) return undefined; const t = setTimeout(() => setSure(false), 4000); return () => clearTimeout(t); }, [sure]);
  return <section className="ls-key">
    <div className="ls-key-top"><KeyRound size={16} aria-hidden="true"/><b>Sync key{target.name ? ` · ${target.name}` : ''}</b></div>
    {fresh ? <>
      <small>Shown in full only now. Copy it, then paste it into the EA’s Inputs on your computer.</small>
      <code className="is-full">{fresh}</code>
      <button type="button" className="ls-btn is-main" onClick={() => copyText(fresh, setCopied)}>{copied ? <><Check size={15}/>Copied</> : <><Copy size={15}/>Copy key</>}</button>
    </> : link ? <code>aai_live_••••••••{link.key_hint}</code> : <small>Not linked yet. Make a key, then paste it into the AAI EA in MT5.</small>}
    <div className="ls-two">
      <button type="button" className={`ls-btn ${link ? 'is-ghost' : 'is-main'}`} disabled={busy || readOnly} onClick={onMake}>{link ? 'Make new key' : 'Make key'}</button>
      {link && <button type="button" className={`ls-btn is-ghost${sure ? ' is-danger' : ''}`} disabled={busy || readOnly} onClick={() => { if (sure) { setSure(false); onRevoke(); } else setSure(true); }}>{sure ? 'Tap again to turn off' : 'Turn off'}</button>}
    </div>
    {link && <small>Making a new key turns the old one off.</small>}
  </section>;
}

// A linked MT5 account on the phone: its own layout (centred balance, two tiles, label / value rows,
// the key on a line and round buttons). Same data and actions as the desktop card.
function PhoneAccountCard({ target, link, fresh, busy, readOnly, onMake, onRevoke, runningCount, todayCount }) {
  const [copied, setCopied] = useState(false);
  const [sure, setSure] = useState(false);
  useEffect(() => { if (!sure) return undefined; const t = setTimeout(() => setSure(false), 4000); return () => clearTimeout(t); }, [sure]);
  const state = linkState(link);
  const fig = mt5AccountFigures(link);
  const money = (value) => mt5Money(value, fig.currency);
  return <section className={`ls-acct${state === 'online' ? ' is-lit' : ''}`}>
    <div className="ls-acct-h"><span className="ls-acct-av" aria-hidden="true">{String(target.name || '?').trim().charAt(0).toUpperCase() || '?'}</span>
      <span className="ls-acct-n"><b>{target.name}</b><small className={`is-${state}`}><i aria-hidden="true"/>{STATE_LABEL[state]}{link?.last_ping_at ? ' · MetaTrader 5' : ''}</small></span>
      {fig.tag && <span className={`ls-tag is-${fig.tag.toLowerCase()}`}>{fig.tag}</span>}</div>
    {link?.last_ping_at && <>
      <div className="ls-bal"><small>Balance</small><b>{money(fig.balance)}</b>{(fig.currency || fig.server) && <span>{[fig.currency, fig.server].filter(Boolean).join(' · ')}</span>}</div>
      <div className="ls-tiles"><div><small>Equity</small><b className="is-eq">{money(fig.equity)}</b></div><div><small>Floating</small><b className={fig.tone}>{money(fig.floating)}</b></div></div>
    </>}
    <dl className="ls-facts">
      <div><dt>Checked in</dt><dd>{ago(link?.last_ping_at)}</dd></div>
      {link?.last_ping_at && <div><dt>Balance read</dt><dd>{ago(fig.readAt)}</dd></div>}
      <div><dt>Last trade received</dt><dd>{ago(link?.last_trade_at)}</dd></div>
      <div><dt>Trades</dt><dd>{todayCount} today · {runningCount} running</dd></div>
    </dl>
    {fresh ? <div className="ls-newkey" role="status"><small>Shown in full only now. Copy it, then paste it into the EA’s Inputs on your computer.</small>
      <p className="ls-keyline is-full"><KeyRound size={16} aria-hidden="true"/><code>{fresh}</code></p>
      <button type="button" className="ls-pillbtn is-go" onClick={() => copyText(fresh, setCopied)}>{copied ? <><Check size={15}/>Copied</> : <><Copy size={15}/>Copy key</>}</button></div>
      : <p className="ls-keyline"><KeyRound size={16} aria-hidden="true"/><code>aai_live_••••••••{link?.key_hint}</code></p>}
    <div className="ls-acct-btns">
      <button type="button" className="ls-pillbtn is-go" disabled={busy || readOnly} onClick={onMake}>New key</button>
      <button type="button" className="ls-pillbtn is-off" disabled={busy || readOnly} onClick={() => { if (sure) { setSure(false); onRevoke(); } else setSure(true); }}>{sure ? 'Tap again' : 'Turn off'}</button>
    </div>
  </section>;
}

export default function MT5LiveSyncPhone({ account, accounts = [], money, readOnly = false, available = true, locked = false, contact = 'aaicorefx@gmail.com', api, running = [], onOpenTradeLogs }) {
  const targets = useMemo(() => (accounts.length ? accounts : [{ id: null, name: account.name }]), [accounts, account.name]);
  const [links, setLinks] = useState([]);
  const [waiting, setWaiting] = useState(0);
  const [fresh, setFresh] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [missing, setMissing] = useState(false);
  const [tab, setTab] = useState('running');
  const load = useCallback(async () => {
    if (!available || locked) return;
    const [l, i] = await Promise.all([api.list(account.id), api.readInbox(account.id)]);
    if (l.error === 'unavailable' || i.error === 'unavailable') { setMissing(true); return; }
    if (l.error) setError(l.error); else setLinks(l.data);
    if (!i.error) setWaiting(sortInbox(i.data).history?.length || 0);
  }, [api, account.id, available, locked]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { const again = () => { void load(); }; window.addEventListener('tj:mt5-links', again); return () => window.removeEventListener('tj:mt5-links', again); }, [load]);

  const linkFor = (target) => links.find((link) => (link.balance_id || null) === (target.id || null)) || null;
  const synced = useMemo(() => (account.trades || []).filter((trade) => String(trade.context || '').includes(MT5_LIVE_TAG))
    .sort((a, b) => `${b.closeDate || b.date} ${b.closeTime || ''}`.localeCompare(`${a.closeDate || a.date} ${a.closeTime || ''}`)), [account.trades]);
  const today = new Date().toISOString().slice(0, 10);
  const todayTrades = synced.filter((trade) => (trade.closeDate || trade.date) === today);
  const todayNet = todayTrades.reduce((sum, trade) => sum + (Number(trade.pnl) || 0), 0);
  const best = links.reduce((pick, link) => { const order = { online: 3, offline: 2, waiting: 1 }; return (order[linkState(link)] || 0) > (order[linkState(pick)] || 0) ? link : pick; }, null);
  const state = locked ? 'locked' : linkState(best);
  const heroName = best ? (targets.find((t) => (t.id || null) === (best.balance_id || null))?.name || account.name) : account.name;

  const make = async (target) => {
    setBusy(true); setError('');
    const res = await api.create(account.id, target.id || null);
    setBusy(false);
    if (res.error) { setError(res.error); return; }
    setFresh((f) => ({ ...f, [target.id || 'one']: res.data.key }));
    window.dispatchEvent(new CustomEvent('tj:mt5-links'));
  };
  const revoke = async (link) => {
    setBusy(true); setError('');
    const res = await api.revoke(link.id);
    setBusy(false);
    if (res.error) { setError(res.error); return; }
    window.dispatchEvent(new CustomEvent('tj:mt5-links'));
  };

  if (!available) return <div className="ls"><section className="ls-empty"><b>Live sync needs a cloud journal.</b><p>This journal is saved on this device only, so MT5 can’t reach it.</p></section></div>;
  if (missing) return <div className="ls"><section className="ls-empty"><b>Live sync is being set up.</b><p>Check back after the next update.</p></section></div>;

  return <div className={`ls${locked ? ' is-locked' : ''}`}>
    {locked && <LockCard contact={contact}/>}
    <div className="ls-body">
      <section className={`ls-hero is-${state}`}>
        <div className="ls-row"><span className={`ls-ring${state === 'online' ? '' : ' is-off'}`}><Radio size={22} aria-hidden="true"/></span>
          <div><b>{heroName} · {locked ? 'Locked' : STATE_LABEL[state]}</b><small>{state === 'online' || state === 'offline' ? `Last check-in ${ago(best.last_ping_at)} · weekdays every 15 min` : state === 'waiting' ? 'Add the EA in MT5 on your computer and paste the key.' : locked ? 'Read-only' : 'Make a key in Setup to link your MT5 account.'}</small></div></div>
        <div className="ls-stats">
          <div><small>Running</small><b>{running.length}</b></div>
          <div><small>Synced today</small><b>{todayTrades.length}</b></div>
          <div><small>Today</small><b className={todayNet < 0 ? 'is-loss' : todayNet > 0 ? 'is-gain' : ''}>{todayTrades.length ? money(todayNet) : '—'}</b></div>
        </div>
      </section>
      {error && <p className="ls-error" role="alert">{error}</p>}
      {waiting > 0 && <p className="ls-note"><Monitor size={15} aria-hidden="true"/>{waiting} past {waiting === 1 ? 'trade is' : 'trades are'} waiting to be checked. Open Import trades → Live sync on your computer to add {waiting === 1 ? 'it' : 'them'}.</p>}
      {!locked && links.length > 0 && <div className="ls-accts"><p className="ls-kick">Your accounts</p>
        {targets.map((target) => { const link = linkFor(target); return link ? <PhoneAccountCard key={target.id || 'one'} target={targets.length > 1 ? target : { name: target.name || account.name }} link={link} fresh={fresh[target.id || 'one']} busy={busy} readOnly={readOnly} onMake={() => make(target)} onRevoke={() => revoke(link)}
          runningCount={running.filter((row) => String(row.key || '').startsWith(`${link.id}:`)).length} todayCount={todayTrades.length}/> : null; })}</div>}
      <div className="ls-tabs" role="tablist">{[['running', 'Running'], ['synced', 'Synced'], ['setup', 'Setup']].map(([id, label]) => <button type="button" role="tab" key={id} aria-selected={tab === id} className={tab === id ? 'is-on' : ''} onClick={() => setTab(id)}>{label}</button>)}</div>
      {tab === 'running' && (running.length ? <>
        {running.map((row) => <div className="ls-tr" key={row.key}>
          <span className={`ls-ic ${row.direction === 'BUY' ? 'is-buy' : 'is-sell'}`}>{row.direction === 'BUY' ? <TrendingUp size={18} aria-hidden="true"/> : <TrendingDown size={18} aria-hidden="true"/>}</span>
          <span className="ls-m"><b>{row.asset} · {row.direction === 'BUY' ? 'Buy' : 'Sell'}</b><small>{row.volume} lots · entry {row.entry ?? '—'} · {row.time}</small><small>{row.sl ? `SL ${row.sl}` : 'No SL'}{row.tp ? ` · TP ${row.tp}` : ''}</small></span>
          <span className="ls-r">{row.partsClosed ? <><b className={row.bankedSoFar < 0 ? 'is-loss' : 'is-gain'}>{money(row.bankedSoFar)}</b><small>{row.partsClosed} part{row.partsClosed === 1 ? '' : 's'} closed</small></> : <small className="ls-pill">Running</small>}</span>
        </div>)}
        <p className="ls-cap">Trades save to Trade Logs when they close.</p>
      </> : <p className="ls-cap">No trades running in MT5 right now.</p>)}
      {tab === 'synced' && (synced.length ? <>
        {synced.slice(0, 12).map((trade) => <div className="ls-tr" key={trade.id}>
          <span className={`ls-ic ${trade.direction === 'BUY' ? 'is-buy' : 'is-sell'}`}>{trade.direction === 'BUY' ? <TrendingUp size={18} aria-hidden="true"/> : <TrendingDown size={18} aria-hidden="true"/>}</span>
          <span className="ls-m"><b>{trade.asset} · {trade.direction === 'BUY' ? 'Buy' : 'Sell'}</b><small>Closed {trade.closeDate || trade.date}{trade.closeTime ? ` ${trade.closeTime}` : ''}</small></span>
          <span className="ls-r"><b className={Number(trade.pnl) < 0 ? 'is-loss' : 'is-gain'}>{money(Number(trade.pnl) || 0)}</b>{trade.realizedRr != null && <small>{Number(trade.realizedRr) > 0 ? '+' : ''}{Number(trade.realizedRr).toFixed(1)}R</small>}</span>
        </div>)}
        {onOpenTradeLogs && <button type="button" className="ls-btn is-ghost" onClick={onOpenTradeLogs}>Open Trade Logs<ChevronRight size={15} aria-hidden="true"/></button>}
      </> : <p className="ls-cap">No synced trades yet. Closed MT5 trades appear here and in Trade Logs.</p>)}
      {tab === 'setup' && <>
        {targets.map((target) => { const link = linkFor(target); return link && !locked ? null : <KeyCard key={target.id || 'one'} target={targets.length > 1 ? target : { name: '' }} link={link} fresh={fresh[target.id || 'one']} busy={busy} readOnly={readOnly || locked} onMake={() => make(target)} onRevoke={() => link && revoke(link)}/>; })}
        <ol className="ls-steps">
          <li className={links.length ? 'is-done' : ''}><i>{links.length ? <Check size={14}/> : 1}</i><div><b>Make your key</b><small>Here on your phone, or on your computer.</small></div></li>
          <li><i><Monitor size={14}/></i><div><b>Install AAI Sync on your computer</b><small>MT5 runs on your computer, so download the EA from Import trades → Live sync there.</small></div></li>
          <li><i>3</i><div><b>Allow the journal address in MT5</b><small>Tools → Options → Expert Advisors → allow WebRequest for the journal address shown on desktop.</small></div></li>
          <li className={state === 'online' ? 'is-done' : ''}><i>{state === 'online' ? <Check size={14}/> : 4}</i><div><b>Paste your key and start</b><small>Your account turns Online here within a few minutes.</small></div></li>
        </ol>
      </>}
    </div>
  </div>;
}
