// Pure helpers for linking a new account to MT5 Live sync (no React, so they can be tested).

const cents = value => Math.round((Number(value) || 0) * 100);

// What MT5 reported, in journal terms. Starting balance = money put in (deposits − withdrawals),
// so starting + the synced trades lands on MT5's balance. Current balance is MT5's own figure.
export function mt5Snapshot(row) {
  if (!row?.account_at || row.account_balance == null) return null;
  const starting = (cents(row.account_deposits) - cents(row.account_withdrawals)) / 100;
  return {
    login: String(row.account_login || ''), server: row.account_server || '', currency: String(row.account_currency || '').toUpperCase(),
    starting: starting > 0 ? starting : null, current: Number(row.account_balance), equity: row.account_equity == null ? null : Number(row.account_equity),
    firstDeposit: row.account_first_deposit_at || null, at: row.account_at,
  };
}

// MT5 wins: keep the journal's starting balance only when it already matches MT5's to the cent.
export function startingAfterLink(journalStarting, snapshot) {
  if (!snapshot || snapshot.starting == null) return { value: Number(journalStarting) || 0, changed: false };
  if (cents(journalStarting) === cents(snapshot.starting)) return { value: Number(journalStarting) || 0, changed: false };
  return { value: snapshot.starting, changed: true };
}

// Checklist: 1 key made/copied, 2 MT5 connected, 3 balance read.
export function liveSteps({ key, copied, snapshot }) {
  return [
    { id: 'key', done: !!key && copied },
    { id: 'mt5', done: !!snapshot },
    { id: 'balance', done: !!snapshot && snapshot.starting != null },
  ];
}
