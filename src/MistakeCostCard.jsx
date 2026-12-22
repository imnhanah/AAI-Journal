// "What each mistake cost" card for the Review page (month Overview, annual 04 Execution) on desktop and phone.
import { formatR, pct } from './mistakeCosts.js';
import './mistakeCostCard.css';

const plainMoney = (value) => `${value < 0 ? '-' : '+'}$${Math.abs(value).toFixed(2)}`;

export default function MistakeCostCard({ costs, title = 'What each mistake cost', period = 'this month', money = plainMoney, phone = false, className = '' }) {
  const rows = costs?.rows || [];
  const max = Math.max(1, ...rows.map((row) => Math.abs(row.pnl)));
  return <section className={`tj-mc ${phone ? 'is-phone' : ''} ${className}`.trim()} aria-label={title}>
    <header className="tj-mc-head">
      <h3>{title}</h3>
      <small>{costs?.total ? `${costs.tagged} of ${costs.total} trade${costs.total === 1 ? '' : 's'} tagged` : 'No trades yet'}</small>
    </header>
    {rows.length ? <ol className="tj-mc-list">{rows.map((row) => <li key={row.key} className="tj-mc-row">
      <span className="tj-mc-name"><b>{row.tag}</b><em>{row.count} time{row.count === 1 ? '' : 's'} · {pct(row.winRate)} win{row.winRateWithout !== null ? ` · ${pct(row.winRateWithout)} without` : ''}</em></span>
      <span className="tj-mc-bar" aria-hidden="true"><i className={row.pnl >= 0 ? 'is-up' : ''} style={{ width: `${Math.max(4, Math.abs(row.pnl) / max * 100)}%` }}/></span>
      <span className={`tj-mc-num ${row.pnl < 0 ? 'is-loss' : 'is-gain'}`}>{money(row.pnl)}{row.r !== null && <small>{formatR(row.r)}</small>}</span>
    </li>)}</ol>
      : <p className="tj-mc-empty">No mistakes tagged {period}. Tag them in Trade review to see what each one costs.</p>}
    {rows.length > 0 && !costs.enough && <p className="tj-mc-thin">Only {costs.tagged} trade{costs.tagged === 1 ? ' is' : 's are'} tagged {period}. Tag a few more before reading too much into these costs.</p>}
  </section>;
}
