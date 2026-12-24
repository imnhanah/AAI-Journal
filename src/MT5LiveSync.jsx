// MT5 live sync: the Live sync tab on Import trades.
// Keys come from the database (shown once) and the EA fills a small inbox. Open positions become running
// trades in Trade Logs; closed ones are filled in on the same trade (or saved through the broker import).
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, ChevronRight, Copy, Download, KeyRound, Link2, List, Lock, Radio, RefreshCw } from 'lucide-react';
import SyncedTrades from './SyncedTrades.jsx';
import { matchBrokerTrades } from './brokerImportPlan.js';
import { MT5_LIVE_TAG, findHandLogged, mt5AccountFigures, mt5Money, positionToTrade } from './mt5Sync.js';
import './mt5LiveSync.css';

export const MT5_SYNC_HOST = 'https://vuopjbkkbrcohtjlzlxt.supabase.co';
export const LIVE_SYNC_CONTACT = 'aaicorefx@gmail.com';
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
const initial = (name) => String(name || '?').trim().charAt(0).toUpperCase() || '?';
function copyText(text, done) {
  const fallback = () => { done?.(false); };
  try { navigator.clipboard.writeText(text).then(() => done?.(true), fallback); } catch { fallback(); }
}

// What the journal last sent to the EA's trade panel for this account (EA 1.12): the same numbers the panel uses.
const PANEL_MODES = { risk: 'Risk limit', streak: 'Two-loss streak', adaptive: 'Adaptive Balance' };
function PanelRules({ rules, at, money, balance }) {
  if (!rules || typeof rules !== 'object' || Array.isArray(rules)) return null;
  const sent = at ? new Date(at).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }) : null;
  const cap = (value) => Number(value) > 0 ? money(Number(value)) : 'None set';
  const reward = Number(rules.reward_r) || 0;
  const r = (value) => (Math.round(value * 10) / 10).toFixed(1);
  const base = Number(rules.balance) > 0 ? Number(rules.balance) : Number(balance);
  const share = rules.challenge && base > 0 ? Number(rules.risk_usd) / base * 100 : 0;
  return <section className="mt5-rules" aria-label="MT5 trade panel rules">
    <div className="mt5-rules-h"><span>MT5 panel</span>{sent && <small>Sent {sent}</small>}</div>
    {rules.lock ? <>
      <div className="mt5-rules-mode"><span className="mt5-pill is-lock">Locked</span><b>{rules.lock}</b></div>
      <p className="mt5-rules-bad">New trades are blocked in MT5 for now.</p>
    </> : rules.challenge ? <>
      <div className="mt5-rules-mode"><span className="mt5-pill">Challenge</span><b>{PANEL_MODES[rules.mode] || 'Challenge'} · Level {rules.level}{rules.levels ? ` of ${rules.levels}` : ''}</b></div>
      <div className="mt5-rules-figs">
        <span><small>Risk per trade</small><b>{money(Number(rules.risk_usd))}</b></span>
        <span><small>Target</small><b>{r(reward)}R – {r(reward + 0.5)}R</b></span>
        <span><small>Next level at</small><b>{Number(rules.next_at) > 0 ? money(Number(rules.next_at)) : '—'}</b></span>
      </div>
      <div className="mt5-rules-figs">
        <span><small>Daily loss limit</small><b>{cap(rules.day_cap)}</b></span>
        <span><small>Monthly limit</small><b>{cap(rules.month_cap)}</b></span>
        <span><small>Trades at a time</small><b>One</b></span>
      </div>
      {share > 5 && <p className="mt5-rules-warn">Risk per trade is {share.toFixed(1)}% of the balance.</p>}
    </> : <>
      <div className="mt5-rules-mode"><span className="mt5-pill is-normal">Normal</span><b>No challenge</b></div>
      <div className="mt5-rules-figs">
        <span><small>Usual risk</small><b>{Number(rules.risk_pct) > 0 ? `${Number(rules.risk_pct).toFixed(2)}%` : 'Not set'}</b></span>
        <span><small>Daily loss limit</small><b>{cap(rules.day_cap)}</b></span>
        <span><small>Monthly limit</small><b>{cap(rules.month_cap)}</b></span>
      </div>
    </>}
  </section>;
}

function AccountCard({ target, link, fresh, busy, readOnly, locked = false, onMake, onRevoke, runningCount, todayCount }) {
  const state = locked ? 'locked' : linkState(link);
  const [copied, setCopied] = useState(false);
  const label = { none: 'No key', waiting: 'Waiting for EA', online: 'Online', offline: 'Offline', locked: 'Locked' }[state];
  const fig = mt5AccountFigures(link);
  const money = (value) => mt5Money(value, fig.currency);
  return <article className={`mt5-acct${state === 'online' ? ' is-lit' : ''}`}>
    <header className="mt5-ah"><span className="mt5-av" aria-hidden="true">{initial(target.name)}</span>
      <span className="mt5-an"><b>{target.name}</b><small>{link?.last_ping_at ? `MetaTrader 5${fig.server ? ` · ${fig.server}` : ''}` : link ? 'Key made · not connected yet' : 'Not linked'}</small></span>
      <span className="mt5-tags">{!locked && link && fig.tag && <span className={`mt5-tag is-${fig.tag.toLowerCase()}`}>{fig.tag}</span>}
        <span className={`mt5-st is-${state}`}>{locked && <Lock size={11} aria-hidden="true"/>}{label}</span></span></header>
    {locked ? <>
      <p className="mt5-note">Not linked. Ask the admin to switch on Live sync.</p>
      <button type="button" className="mt5-b is-locked" disabled><Lock size={13} aria-hidden="true"/>Make key</button>
    </> : link ? <>
      {link.last_ping_at && <div className="mt5-bal">
        <span className="mt5-bal-main"><small>Balance</small><b>{money(fig.balance)}{fig.balance !== null && fig.currency && <em>{fig.currency}</em>}</b></span>
        <span className="mt5-bal-side"><small>Equity</small><b className="is-eq">{money(fig.equity)}</b></span>
        <span className="mt5-bal-side"><small>Floating</small><b className={fig.tone}>{money(fig.floating)}</b></span>
      </div>}
      <PanelRules rules={link.ea_rules} at={link.ea_rules_at} money={money} balance={fig.balance}/>
      <div className="mt5-meta">
        <span>{state === 'online' ? <>Checked in <b>{ago(link.last_ping_at)}</b>{fig.readAt && <> · balance read <b>{ago(fig.readAt)}</b></>}</> : state === 'waiting' ? <>Add the EA in MT5 and paste the key</> : <>Last check-in <b>{ago(link.last_ping_at)}</b>{fig.readAt && <> · balance read <b>{ago(fig.readAt)}</b></>}</>}</span>
        <span>Last trade received <b>{ago(link.last_trade_at)}</b></span>
        <span><b>{todayCount}</b> today · <b>{runningCount}</b> running</span>
      </div>
      {fresh ? <div className="mt5-newkey" role="status">
        <small>Your sync key. It's shown only now, so paste it into the EA's Inputs.</small>
        <div className="mt5-key is-full"><KeyRound size={14} aria-hidden="true"/><code>{fresh}</code></div>
        <button type="button" className="mt5-b" onClick={() => copyText(fresh, setCopied)}>{copied ? <><Check size={14}/>Copied</> : <><Copy size={14}/>Copy key</>}</button>
      </div> : <div className="mt5-key"><KeyRound size={14} aria-hidden="true"/><code>aai_live_••••••••{link.key_hint}</code></div>}
      <div className="mt5-btns">
        <button type="button" className="mt5-b" disabled={busy || readOnly} onClick={onMake}>New key</button>
        <button type="button" className="mt5-b is-red" disabled={busy || readOnly} onClick={onRevoke}>Turn off</button>
      </div>
    </> : <>
      <p className="mt5-note">Not linked yet. Make a key and paste it into the AAI EA on this account.</p>
      <button type="button" className="mt5-b is-main" disabled={busy || readOnly} onClick={onMake}>Make key</button>
    </>}
  </article>;
}

function PastTrades({ link, target, rows, existing, money, busy, onAdd, onSkip, sessionOf }) {
  const [decided, setDecided] = useState({});
  const trades = useMemo(() => rows.map((row) => positionToTrade(row.state, { sessionOf })).filter(Boolean), [rows, sessionOf]);
  const { known, fresh, suspects } = useMemo(() => {
    const { unique } = matchBrokerTrades(existing, trades, null, () => false);
    const set = new Set(unique);
    const suspects = unique.map((trade) => ({ trade, match: findHandLogged(trade, existing) })).filter((item) => item.match);
    const suspectIds = new Set(suspects.map((item) => item.trade.id));
    return { known: trades.length - unique.length, fresh: unique.filter((trade) => !suspectIds.has(trade.id)), suspects, set };
  }, [trades, existing]);
  if (!trades.length) return null;
  const extra = suspects.filter((item) => decided[item.trade.id] === 'different').map((item) => item.trade);
  const toAdd = [...fresh, ...extra];
  const total = trades.length || 1;
  const short = (trade) => `${new Date(`${trade.date}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })} ${trade.time}`;
  return <section className="mt5-card">
    <div className="mt5-sec"><h3>Past trades · {target.name}</h3><small>Checked once, when you connected</small></div>
    <p className="mt5-note">MT5 sent your last 90 days. Only trades missing from your journal get added.</p>
    <div className="mt5-bar" aria-hidden="true"><i className="is-known" style={{ width: `${known / total * 100}%` }}/><i className="is-new" style={{ width: `${fresh.length / total * 100}%` }}/><i className="is-check" style={{ width: `${suspects.length / total * 100}%` }}/></div>
    <div className="mt5-legend"><span className="is-known"><b>{known}</b> already in journal</span><span className="is-new"><b>{fresh.length}</b> new</span>{suspects.length > 0 && <span className="is-check"><b>{suspects.length}</b> to check</span>}</div>
    {suspects.length > 0 && <div className="mt5-check">{suspects.map(({ trade, match }) => <div key={trade.id} className={`mt5-cr${decided[trade.id] ? ' is-done' : ''}`}>
      <span><b>MT5 · {trade.asset} {trade.direction === 'BUY' ? 'Buy' : 'Sell'}</b><small>{short(trade)} · {money(trade.pnl)}</small></span>
      <span><b>Your log · {match.asset} {String(match.direction).toUpperCase() === 'BUY' ? 'Buy' : 'Sell'}</b><small>{short(match)} · no ticket</small></span>
      <span className="mt5-crb">
        <button type="button" className="mt5-b" aria-pressed={decided[trade.id] === 'same'} onClick={() => setDecided((d) => ({ ...d, [trade.id]: 'same' }))}>Same trade</button>
        <button type="button" className="mt5-b is-ghost" aria-pressed={decided[trade.id] === 'different'} onClick={() => setDecided((d) => ({ ...d, [trade.id]: 'different' }))}>Different</button>
      </span>
    </div>)}</div>}
    <div className="mt5-btns">
      <button type="button" className="mt5-b is-main" disabled={busy || !toAdd.length} onClick={() => onAdd(toAdd)}>{toAdd.length ? `Add ${toAdd.length} new trade${toAdd.length === 1 ? '' : 's'}` : 'Nothing new to add'}</button>
      <button type="button" className="mt5-b is-ghost" disabled={busy} onClick={onSkip}>{toAdd.length ? 'Skip them' : 'Done'}</button>
    </div>
  </section>;
}

// The Live sync tab. api: { list, create, revoke, readInbox, clear }, onAddTrades(trades, balanceId) → Promise<bool>.
export function MT5LiveSync({ account, accounts = [], money, readOnly = false, available = true, locked = false, contact = LIVE_SYNC_CONTACT, api, onAddTrades, sessionOf, isRunning = () => false, onOpenTrade = null }) {
  // The Trades tile: every synced trade, in place of the account cards while it's open.
  const [showTrades, setShowTrades] = useState(false);
  const targets = useMemo(() => (accounts.length ? accounts : [{ id: null, name: account.name }]), [accounts, account.name]);
  const [links, setLinks] = useState([]);
  const [inbox, setInbox] = useState([]);
  const [fresh, setFresh] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [missing, setMissing] = useState(false);
  const [eaCopied, setEaCopied] = useState(false);

  const [mailCopied, setMailCopied] = useState(false);
  const load = useCallback(async () => {
    if (!available || locked) return;
    const [l, i] = await Promise.all([api.list(account.id), api.readInbox(account.id)]);
    if (l.error === 'unavailable' || i.error === 'unavailable') { setMissing(true); return; }
    if (l.error) setError(l.error); else setLinks(l.data);
    if (!i.error) setInbox(i.data);
  }, [api, account.id, available, locked]);
  useEffect(() => { void load(); }, [load]);

  const linkFor = (target) => links.find((link) => (link.balance_id || null) === (target.id || null)) || null;
  const today = new Date().toISOString().slice(0, 10);
  const synced = (account.trades || []).filter((trade) => String(trade.context || '').includes(MT5_LIVE_TAG));
  const weekAgo = new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10);
  const onlineCount = links.filter((link) => linkState(link) === 'online').length;

  const make = async (target) => {
    setBusy(true); setError('');
    const res = await api.create(account.id, target.id || null);
    setBusy(false);
    if (res.error) { setError(res.error); return; }
    setFresh((f) => ({ ...f, [target.id || 'one']: res.data.key }));
    window.dispatchEvent(new CustomEvent('tj:mt5-links'));
    await load();
  };
  const revoke = async (link) => {
    setBusy(true); setError('');
    const res = await api.revoke(link.id);
    setBusy(false);
    if (res.error) { setError(res.error); return; }
    window.dispatchEvent(new CustomEvent('tj:mt5-links'));
    await load();
  };
  const addPast = async (link, target, trades, rows) => {
    setBusy(true);
    const ok = trades.length ? await onAddTrades(trades, target.id || null) : true;
    if (ok) await api.clear(link.id, rows.map((row) => row.ticket));
    setBusy(false);
    await load();
  };

  if (!available) return <div className="mt5-empty"><b>Live sync needs a cloud journal.</b><p>This journal is saved on this device only, so MT5 can't reach it.</p></div>;
  if (missing) return <div className="mt5-empty"><b>Live sync is being set up.</b><p>The journal's live sync database isn't switched on yet. It appears here once it is.</p></div>;

  return <div className={`mt5${locked ? ' is-locked' : ''}`}>
    {locked && <div className="mt5-lock" role="note">
      <span className="mt5-lock-i" aria-hidden="true"><Lock size={18}/></span>
      <span className="mt5-lock-t"><b>Live sync isn’t on for your account</b><small>You can look around. To have your MT5 trades sync on their own, contact the journal admin.</small></span>
      <span className="mt5-mail"><code>{contact || LIVE_SYNC_CONTACT}</code><button type="button" onClick={() => copyText(contact || LIVE_SYNC_CONTACT, setMailCopied)}>{mailCopied ? 'Copied' : 'Copy'}</button></span>
    </div>}
    <section className="mt5-hero">
      <div><span className="mt5-kick"><i aria-hidden="true"/>Live sync · MT5</span>
        <h2>Your trades land in the journal on their own, straight from MT5.</h2>
        <div className="mt5-stats">
          <span><i aria-hidden="true"><Link2 size={17}/></i><span><small>Linked</small><b>{links.length}<em>/ {targets.length}</em></b></span></span>
          <span className={onlineCount ? 'is-g' : ''}><i aria-hidden="true"><Radio size={17}/></i><span><small>Online now</small><b>{onlineCount}</b></span></span>
          <span><i aria-hidden="true"><RefreshCw size={17}/></i><span><small>This week</small><b>{synced.filter((trade) => String(trade.closeDate || trade.date) >= weekAgo).length}<em>synced</em></b></span></span>
          <button type="button" className={`mt5-stat-go${showTrades ? ' is-on' : ''}`} aria-expanded={showTrades} onClick={() => setShowTrades((value) => !value)}><i aria-hidden="true"><List size={17}/></i><span><small>Trades</small><b>{synced.length}<em>all synced</em></b></span><em className="mt5-stat-view">{showTrades ? 'Hide' : 'View'}<ChevronRight size={13} aria-hidden="true"/></em></button>
        </div></div>
      <div className="mt5-flow" aria-hidden="true"><span className="mt5-node">MT5</span><span className="mt5-wire"><i/><i/><i/></span><span className="mt5-node is-aai">AAI</span></div>
    </section>
    {error && <p className="mt5-err" role="alert">{error}</p>}
    {showTrades ? <SyncedTrades trades={account.trades || []} accounts={accounts} isRunning={isRunning} money={money} onOpenTrade={onOpenTrade} onBack={() => setShowTrades(false)}/> : <>
    <div className="mt5-sec"><h3>Your accounts</h3><small>{locked ? 'Read-only' : 'One key per account, pasted into the EA once'}</small></div>
    <div className="mt5-accts">{targets.map((target) => {
      const link = linkFor(target);
      const rows = link ? inbox.filter((row) => row.link_id === link.id) : [];
      return <AccountCard key={target.id || 'one'} target={target} link={link} fresh={fresh[target.id || 'one']} busy={busy} readOnly={readOnly} locked={locked}
        runningCount={rows.filter((row) => !row.closed && !row.history).length}
        todayCount={synced.filter((trade) => trade.closeDate === today || trade.date === today).length}
        onMake={() => make(target)} onRevoke={() => link && revoke(link)}/>;
    })}</div>
    </>}
    <div className="mt5-two">
      {targets.map((target) => { const link = linkFor(target); const rows = link ? inbox.filter((row) => row.link_id === link.id && row.history) : [];
        return link && rows.length ? <PastTrades key={`h-${link.id}`} link={link} target={target} rows={rows} existing={account.trades || []} money={money} busy={busy} sessionOf={sessionOf}
          onAdd={(trades) => addPast(link, target, trades, rows)} onSkip={() => addPast(link, target, [], rows)}/> : null; })}
      <section className="mt5-card">
        <div className="mt5-sec"><h3>Set up the EA</h3><small>About two minutes, once per account</small></div>
        <ol className="mt5-steps">
          <li><b>Get the EA</b><span>Download it, then in MT5 open File › Open Data Folder › MQL5 › Experts and put it there. Open it in MetaEditor and press Compile.</span>
            {locked ? <button type="button" className="mt5-b is-locked" disabled><Lock size={13} aria-hidden="true"/>Download AAI Sync EA</button>
              : <a className="mt5-b is-main" href="/downloads/AAI_Sync.mq5" download><Download size={14}/>Download AAI Sync EA</a>}</li>
          <li><b>Allow the journal</b><span>Tools › Options › Expert Advisors › tick “Allow WebRequest for listed URL” and add:</span>
            {!locked && <span className="mt5-url"><code>{MT5_SYNC_HOST}</code><button type="button" className="mt5-b is-ghost" onClick={() => copyText(MT5_SYNC_HOST, setEaCopied)}>{eaCopied ? 'Copied' : 'Copy'}</button></span>}</li>
          <li><b>Drop it on one chart</b><span>It watches every pair on the account, not just that chart.</span></li>
          <li><b>Paste the key</b><span>Under Sync key in the EA's Inputs. Trades match on their MT5 ticket, so a file import never adds one twice.</span></li>
        </ol>
      </section>
      <section className="mt5-card">
        <div className="mt5-sec"><h3>How it syncs</h3></div>
        <dl className="mt5-rules">
          <div><dt>You open a trade</dt><dd>Shows as Running</dd></div>
          <div><dt>Stop or target moved</dt><dd>Updated · R keeps your first stop</dd></div>
          <div><dt>Closed in parts</dt><dd>Stays one trade</dd></div>
          <div><dt>Fully closed</dt><dd>Saved to your journal</dd></div>
          <div><dt>Every trade on the account</dt><dd>Synced</dd></div>
        </dl>
        <p className="mt5-light-h">Light on data</p>
        <ul className="mt5-light"><li>About 3 tiny messages per trade, under 1 KB each</li><li>A check-in every 2 minutes, weekdays only, saved over one row</li><li>No live profit, and saved messages are cleared</li><li>MT5 offline? It holds the trades and sends them later</li></ul>
      </section>
    </div>
    <div className="mt5-sec"><h3>cTrader accounts <em className="is-ct">Sign-in</em></h3><small>Comes after MT5</small></div>
    <section className="mt5-card is-ct"><span className="mt5-av" aria-hidden="true">cT</span><span className="mt5-ctx"><b>cTrader live sync is next</b><small>Waiting for Spotware to approve the journal's cTrader app. Then you sign in once with your cTrader ID.</small></span><span className="mt5-soon">Next</span></section>
  </div>;
}
