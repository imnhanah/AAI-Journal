import React, { useMemo, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { MT5_LIVE_TAG, mt5TicketOf } from './mt5Sync.js';
import { tradePips } from './tradePips.js';

// Live sync → "Trades": every trade MT5 live sync has sent, running and closed, newest first, by day.
// Read only: a row opens the trade in Trade Logs.
const dayKey = (trade) => String(trade.date || '').slice(0, 10);
const dayLabel = (key) => {
  const day = new Date(`${key}T12:00:00`);
  if (Number.isNaN(day.getTime())) return key || 'No date';
  const today = new Date(); const yesterday = new Date(); yesterday.setDate(today.getDate() - 1);
  const same = (a, b) => a.toDateString() === b.toDateString();
  const short = day.toLocaleDateString(undefined, { day:'numeric', month:'short' });
  return same(day, today) ? `Today · ${short}` : same(day, yesterday) ? `Yesterday · ${short}` : day.toLocaleDateString(undefined, { weekday:'short', day:'numeric', month:'short', year: day.getFullYear() === today.getFullYear() ? undefined : 'numeric' });
};
const clock = (value) => {
  const [h, m] = String(value || '').split(':').map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return '—';
  const at = new Date(); at.setHours(h, m, 0, 0);
  return at.toLocaleTimeString(undefined, { hour:'numeric', minute:'2-digit' });
};
const pipsText = (value) => `${value > 0 ? '+' : value < 0 ? '−' : ''}${Math.abs(value).toLocaleString(undefined, { maximumFractionDigits:1 })} pips`;
const level = (value) => (value === '' || value == null ? '—' : String(value));

export default function SyncedTrades({ trades = [], accounts = [], isRunning = () => false, money = (value) => String(value), onOpenTrade, onBack }) {
  const [filter, setFilter] = useState('all');
  const [accountId, setAccountId] = useState('all');
  const synced = useMemo(() => trades.filter((trade) => mt5TicketOf(trade) && String(trade.context || '').includes(MT5_LIVE_TAG))
    .sort((a, b) => `${b.date || ''} ${b.time || ''}`.localeCompare(`${a.date || ''} ${a.time || ''}`)), [trades]);
  const accountOf = (trade) => (trade.balanceResults || [])[0]?.balanceId || '';
  const names = new Map(accounts.map((item) => [item.id, item.name]));
  const linkedAccounts = [...new Set(synced.map(accountOf).filter(Boolean))];
  const inAccount = synced.filter((trade) => accountId === 'all' || accountOf(trade) === accountId);
  const running = inAccount.filter((trade) => isRunning(trade));
  const list = filter === 'running' ? running : filter === 'closed' ? inAccount.filter((trade) => !isRunning(trade)) : inAccount;

  if (!synced.length) return <section className="itp-card itp-synced">{onBack && <div className="itp-synced-head"><h3>Synced trades</h3><button type="button" className="itp-synced-back" onClick={onBack}>← Back to accounts</button></div>}<p className="itp-synced-empty">No synced trades yet. Once an account is linked in Live sync, every trade MT5 sends shows here, running and closed.</p></section>;

  let lastDay = '';
  return <section className="itp-card itp-synced">
    {onBack && <div className="itp-synced-head"><h3>Synced trades</h3><button type="button" className="itp-synced-back" onClick={onBack}>← Back to accounts</button></div>}
    <div className="itp-synced-tools">
      <div className="itp-synced-chips" role="radiogroup" aria-label="Show">
        {[['all', `All ${inAccount.length}`], ['running', `Running ${running.length}`], ['closed', `Closed ${inAccount.length - running.length}`]].map(([value, label]) => <button key={value} type="button" role="radio" aria-checked={filter === value} className={filter === value ? 'is-on' : ''} onClick={() => setFilter(value)}>{label}</button>)}
      </div>
      {linkedAccounts.length > 1 ? <div className="itp-synced-chips" role="radiogroup" aria-label="Account">
        {[['all', 'All accounts'], ...linkedAccounts.map((id) => [id, names.get(id) || 'Account'])].map(([value, label]) => <button key={value} type="button" role="radio" aria-checked={accountId === value} className={accountId === value ? 'is-on' : ''} onClick={() => setAccountId(value)}>{label}</button>)}
      </div> : linkedAccounts.length === 1 ? <span className="itp-synced-acct">{names.get(linkedAccounts[0]) || ''}</span> : null}
    </div>
    {!list.length && <p className="itp-synced-empty">Nothing here yet.</p>}
    {list.map((trade) => {
      const day = dayKey(trade); const head = day !== lastDay ? dayLabel(day) : null; lastDay = day;
      const live = isRunning(trade);
      const pips = live ? null : tradePips(trade);
      const lots = (trade.balanceResults || [])[0]?.positionSize || trade.positionSize || '';
      const result = Number(trade.pnl) || 0;
      return <React.Fragment key={trade.id}>
        {head && <div className="itp-synced-day">{head}</div>}
        <button type="button" className="itp-synced-row" onClick={() => onOpenTrade?.(trade.id)} aria-label={`Open ${trade.asset} ${trade.direction} in Trade Logs`}>
          <span className="itp-synced-time"><b>{clock(trade.time)}</b>opened</span>
          <span className="itp-synced-sym"><b>{trade.asset}<i className={trade.direction === 'SELL' ? 'is-sell' : 'is-buy'}>{trade.direction}</i></b><small>{lots ? `${lots} lots · ` : ''}#{mt5TicketOf(trade)}</small></span>
          <span className="itp-synced-lv">{live ? <>Entry <b>{level(trade.entryPrice)}</b><br/>SL <b>{level(trade.stopLossPrice)}</b> · TP <b>{level(trade.takeProfitPrice)}</b></> : <><b>{level(trade.entryPrice)}</b> → <b>{level(trade.exitPrice)}</b></>}</span>
          <span className="itp-synced-st">{live ? <em className="is-run"><i/>Running</em> : <em>Closed {trade.closeDate && trade.closeDate !== trade.date ? `${new Date(`${trade.closeDate}T12:00:00`).toLocaleDateString(undefined, { day:'numeric', month:'short' })}, ` : ''}{clock(trade.closeTime)}</em>}</span>
          <span className="itp-synced-res">{live ? <span className="is-muted">—</span> : <><b className={result < 0 ? 'is-loss' : 'is-gain'}>{`${result < 0 ? '−' : '+'}${String(money(Math.abs(result))).replace(/^[+-]/, '')}`}</b>{pips && pips.result != null && <small className={pips.result < 0 ? 'is-loss' : 'is-gain'}>{pipsText(pips.result)}</small>}</>}</span>
          <ChevronRight size={16} className="itp-synced-chev" aria-hidden="true"/>
        </button>
      </React.Fragment>;
    })}
  </section>;
}
