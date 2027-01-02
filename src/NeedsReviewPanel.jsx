import { useEffect, useMemo, useState } from "react";
import "./needsReview.css";

// The trades still waiting for a review, as a slide-in panel (desktop) or bottom sheet (phone).
// Opening a row hands the trade to the existing trade review window, with the rest queued behind it.
const FILTERS = [["all", "All"], ["loss", "Losses"], ["win", "Wins"]];
const hintsOf = (trade) => {
  const note = String(trade?.context || "").replace(/\[running\]/gi, "").trim();
  const hints = [];
  if (!note) hints.push("No note");
  if (!trade?.premarketMarkupId) hints.push("No trade plan");
  return hints;
};
const dateLabel = (iso) => {
  const [y, m, d] = String(iso || "").split("-").map(Number);
  if (!y) return "";
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString(undefined, { month: "short", day: "numeric", timeZone: "UTC" });
};

export default function NeedsReviewPanel({ open, onClose, trades, onOpenTrade, formatMoney, phone = false, label = "this year" }) {
  const [filter, setFilter] = useState("all");
  useEffect(() => { if (open) setFilter("all"); }, [open]);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  const rows = useMemo(() => trades.filter((trade) => filter === "all" || (filter === "loss" ? Number(trade.pnl) < 0 : Number(trade.pnl) > 0)), [trades, filter]);
  if (!open) return null;
  const money = (value) => formatMoney(Number(value) || 0).replace("-", "−");
  return <div className={`rv2-nr-layer${phone ? " is-phone" : ""}`} role="dialog" aria-modal="true" aria-label="Trades that need a review">
    <button type="button" className="rv2-nr-scrim" aria-label="Close" onClick={onClose} />
    <aside className="rv2-nr-panel">
      {phone && <span className="rv2-nr-grab" aria-hidden="true" />}
      <header className="rv2-nr-head">
        <div><h3>Needs review</h3><p>{trades.length} {trades.length === 1 ? "trade" : "trades"} waiting · {label}</p></div>
        <button type="button" className="rv2-nr-x" onClick={onClose}>Close</button>
      </header>
      <div className="rv2-nr-chips" role="tablist">
        {FILTERS.map(([id, text]) => <button key={id} type="button" role="tab" aria-selected={filter === id} className={filter === id ? "is-on" : ""} onClick={() => setFilter(id)}>{text}</button>)}
      </div>
      <div className="rv2-nr-list">
        {rows.length ? rows.map((trade) => {
          const pnl = Number(trade.pnl) || 0;
          return <button type="button" key={trade.id} className="rv2-nr-row" onClick={() => onOpenTrade(trade)}>
            <span className={`rv2-nr-bar ${pnl < 0 ? "is-loss" : "is-win"}`} />
            <span className="rv2-nr-main">
              <b>{trade.asset || "Trade"} · {dateLabel(trade.date)}</b>
              <small>{[trade.entryType || trade.strategy, trade.session].filter(Boolean).join(" · ") || "Closed trade"}</small>
              <span className="rv2-nr-hints">{hintsOf(trade).map((hint) => <i key={hint}>{hint}</i>)}</span>
            </span>
            <span className={`rv2-nr-pnl ${pnl < 0 ? "is-loss" : "is-win"}`}>{money(pnl)}</span>
          </button>;
        }) : <p className="rv2-nr-empty">No {filter === "loss" ? "losing" : "winning"} trades waiting.</p>}
      </div>
      <footer className="rv2-nr-foot">
        <button type="button" className="rv2-nr-all" disabled={!rows.length} onClick={() => onOpenTrade(rows[0], rows)}>Start with the oldest</button>
        <span>Reviewed trades leave this list on their own.</span>
      </footer>
    </aside>
  </div>;
}
