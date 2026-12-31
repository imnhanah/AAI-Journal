// Backtest results for Case Studies. UI-free: a study keeps one `backtest`
// object (setup, its own columns and a trade table) and every number in the
// report is worked out from it here, so adding or importing trades rebuilds
// the whole report.

export const CASE_STUDY_BACKTEST_VERSION = 1;
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const WEEKDAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const WEEK_ORDER = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];

const text = (value) => (value === null || value === undefined ? '' : String(value)).trim();
const pad = (value) => String(value).padStart(2, '0');
let counter = 0;
export const backtestId = (prefix = 'bt') => `${prefix}-${Date.now().toString(36)}-${(counter++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

// "+2.4", "−1.0R", "2,4" → number. Blank → undefined. "Missed", "-", "—" → null (did not fill).
export const parseR = (value) => {
  if (typeof value === 'number') return Number.isFinite(value) ? value : undefined;
  const raw = text(value);
  if (!raw) return undefined;
  if (/^(missed|miss|no fill|not filled|n\/?a|-|—|–)$/i.test(raw)) return null;
  const number = Number(raw.replace(/[−–]/g, '-').replace(/r$/i, '').replace(',', '.').replace(/^\+/, '').trim());
  return Number.isFinite(number) ? number : undefined;
};
const parseNumber = (value) => { const number = parseR(value); return typeof number === 'number' ? number : undefined; };

export const normaliseSide = (value) => {
  const raw = text(value).toLowerCase();
  if (/^(b|buy|long)/.test(raw)) return 'Buy';
  if (/^(s|sell|short)/.test(raw)) return 'Sell';
  return '';
};

// Accepts "2026-07-07 10:00", "2026-07-07T10:00", "07/07/2026 10:00", "Jul 7 10:00" (year taken from fallbackYear).
export const parseWhen = (value, fallbackYear = new Date().getFullYear()) => {
  const raw = text(value);
  if (!raw) return '';
  let match = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2}))?/);
  if (match) return `${match[1]}-${pad(match[2])}-${pad(match[3])}T${pad(match[4] || 0)}:${match[5] || '00'}`;
  match = raw.match(/^(\d{1,2})[/.](\d{1,2})[/.](\d{4})(?:[ ,T]+(\d{1,2}):(\d{2}))?/);
  if (match) return `${match[3]}-${pad(match[2])}-${pad(match[1])}T${pad(match[4] || 0)}:${match[5] || '00'}`;
  match = raw.match(/^([A-Za-z]{3})[a-z]*\.?\s+(\d{1,2})(?:,?\s+(\d{4}))?(?:,?\s+(\d{1,2}):(\d{2}))?/);
  if (match) {
    const month = MONTHS.findIndex((name) => name.toLowerCase() === match[1].toLowerCase());
    if (month >= 0) return `${match[3] || fallbackYear}-${pad(month + 1)}-${pad(match[2])}T${pad(match[4] || 0)}:${match[5] || '00'}`;
  }
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return '';
  return `${parsed.getFullYear()}-${pad(parsed.getMonth() + 1)}-${pad(parsed.getDate())}T${pad(parsed.getHours())}:${pad(parsed.getMinutes())}`;
};
const whenParts = (value) => { const match = text(value).match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/); return match ? match.slice(1).map(Number) : null; };
const whenMs = (value) => { const parts = whenParts(value); return parts ? Date.UTC(parts[0], parts[1] - 1, parts[2], parts[3], parts[4]) : NaN; };
export const formatWhen = (value) => { const parts = whenParts(value); return parts ? `${MONTHS[parts[1] - 1]} ${parts[2]} ${pad(parts[3])}:${pad(parts[4])}` : text(value); };
export const tradeHours = (trade) => {
  if (typeof trade?.hours === 'number') return trade.hours;
  const start = whenMs(trade?.opened), end = whenMs(trade?.closed);
  if (Number.isFinite(start) && Number.isFinite(end) && end >= start) return Math.round((end - start) / 36e5 * 100) / 100;
  return undefined;
};
export const tradeMonth = (trade) => { const parts = whenParts(trade?.opened); return parts ? `${parts[0]}-${pad(parts[1])}` : ''; };
export const tradeWeekday = (trade) => { const parts = whenParts(trade?.opened); return parts ? WEEKDAYS[new Date(Date.UTC(parts[0], parts[1] - 1, parts[2])).getUTCDay()] : ''; };
const monthLabel = (key, multiYear) => { const [year, month] = key.split('-').map(Number); return key ? `${MONTHS[month - 1]}${multiYear ? ` ${year}` : ''}` : 'No date'; };

export const emptyBacktest = () => ({
  version: CASE_STUDY_BACKTEST_VERSION,
  market: '', timeframe: '', model: '', period: '',
  primaryLabel: 'Taken', primaryRR: '', altLabel: '', altRR: '',
  columns: [], trades: [], notes: '', caution: '',
});

const normaliseColumn = (column) => {
  const id = text(column?.id), label = text(column?.label);
  return id && label ? { id, label, group: column.group !== false } : null;
};
const normaliseTrade = (trade, columns) => {
  const fields = {};
  for (const column of columns) { const value = text(trade?.fields?.[column.id]); if (value) fields[column.id] = value; }
  const r = parseR(trade?.r), alt = trade?.alt === null ? null : parseR(trade?.alt);
  return {
    id: text(trade?.id) || backtestId('trade'),
    opened: text(trade?.opened), closed: text(trade?.closed),
    side: normaliseSide(trade?.side),
    r: typeof r === 'number' ? r : undefined,
    alt: alt === null ? null : typeof alt === 'number' ? alt : undefined,
    hours: typeof trade?.hours === 'number' ? trade.hours : undefined,
    note: text(trade?.note),
    fields,
  };
};
// Tags for the study's linked live trades, by the backtest's own columns: { [tradeId]: { [columnId]: value } }.
export const normaliseLiveTags = (raw, columns = []) => {
  const ids = new Set((columns || []).map((column) => column.id));
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [tradeId, tags] of Object.entries(raw)) {
    if (!text(tradeId) || !tags || typeof tags !== 'object') continue;
    const kept = {};
    for (const [columnId, value] of Object.entries(tags)) if (ids.has(columnId) && text(value)) kept[columnId] = text(value).slice(0, 60);
    if (Object.keys(kept).length) out[tradeId] = kept;
  }
  return out;
};
export const normaliseBacktest = (raw) => {
  if (!raw || typeof raw !== 'object') return null;
  const base = emptyBacktest();
  const columns = (Array.isArray(raw.columns) ? raw.columns : []).map(normaliseColumn).filter(Boolean);
  const out = { ...base };
  for (const key of ['market','timeframe','model','period','primaryLabel','primaryRR','altLabel','altRR','notes','caution']) out[key] = typeof raw[key] === 'string' ? raw[key] : raw[key] === undefined || raw[key] === null ? base[key] : String(raw[key]);
  if (!text(out.primaryLabel)) out.primaryLabel = 'Taken';
  out.columns = columns;
  out.trades = (Array.isArray(raw.trades) ? raw.trades : []).map((trade) => normaliseTrade(trade, columns));
  const liveTags = normaliseLiveTags(raw.liveTags, columns);
  if (Object.keys(liveTags).length) out.liveTags = liveTags;
  return out;
};

export const hasAlt = (backtest) => !!text(backtest?.altLabel);
const valueOf = (trade, field) => (field === 'alt' ? trade.alt : trade.r);

// field 'r' = what was taken, 'alt' = the what-if. A what-if of null means it never filled.
export const backtestStats = (trades, field = 'r') => {
  const list = Array.isArray(trades) ? trades : [];
  const filled = list.filter((trade) => typeof valueOf(trade, field) === 'number');
  const wins = filled.filter((trade) => valueOf(trade, field) > 0), losses = filled.filter((trade) => valueOf(trade, field) < 0);
  const total = filled.reduce((sum, trade) => sum + valueOf(trade, field), 0);
  let run = 0, peak = 0, drawdown = 0, losing = 0, longestLosing = 0;
  for (const trade of filled) {
    run += valueOf(trade, field); peak = Math.max(peak, run); drawdown = Math.min(drawdown, run - peak);
    losing = valueOf(trade, field) < 0 ? losing + 1 : 0; longestLosing = Math.max(longestLosing, losing);
  }
  const hoursOf = (items) => { const values = items.map(tradeHours).filter((value) => typeof value === 'number'); return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null; };
  return {
    all: list.length, count: filled.length, missed: list.filter((trade) => valueOf(trade, field) === null).length,
    wins: wins.length, losses: losses.length, flat: filled.length - wins.length - losses.length,
    winRate: filled.length ? wins.length / filled.length : 0,
    total, average: filled.length ? total / filled.length : 0,
    drawdown, longestLosing,
    hours: hoursOf(filled), winHours: hoursOf(wins), lossHours: hoursOf(losses),
  };
};

export const equitySeries = (trades, field = 'r') => {
  let run = 0;
  return [0, ...(trades || []).map((trade) => { const value = valueOf(trade, field); run += typeof value === 'number' ? value : 0; return Math.round(run * 100) / 100; })];
};

export const backtestSplits = (backtest) => [
  ...(backtest?.columns || []).filter((column) => column.group).map((column) => ({ id: column.id, label: column.label })),
  { id: 'side', label: 'Side' }, { id: 'month', label: 'Month' }, { id: 'weekday', label: 'Weekday' },
];

export const groupBacktestTrades = (backtest, split) => {
  const trades = backtest?.trades || [];
  const years = new Set(trades.map(tradeMonth).filter(Boolean).map((key) => key.slice(0, 4)));
  const keyOf = (trade) => split === 'side' ? trade.side || 'No side' : split === 'month' ? tradeMonth(trade) : split === 'weekday' ? tradeWeekday(trade) || 'No date' : text(trade.fields?.[split]) || 'Not set';
  const groups = new Map();
  for (const trade of trades) { const key = keyOf(trade); if (!groups.has(key)) groups.set(key, []); groups.get(key).push(trade); }
  let keys = [...groups.keys()];
  if (split === 'month') keys.sort();
  else if (split === 'weekday') keys.sort((a, b) => WEEK_ORDER.indexOf(a) - WEEK_ORDER.indexOf(b));
  else if (keys.every((key) => key === 'Not set' || Number.isFinite(Number(key)))) keys.sort((a, b) => (a === 'Not set') - (b === 'Not set') || Number(a) - Number(b));
  const column = (backtest?.columns || []).find((item) => item.id === split);
  const label = (key) => split === 'month' ? monthLabel(key, years.size > 1) : column && Number.isFinite(Number(key)) ? `${column.label} ${key}` : key;
  return keys.map((key) => ({ key, label: label(key), trades: groups.get(key) }));
};

export const formatR = (value, digits = 1) => `${value > 0 ? '+' : value < 0 ? '−' : ''}${Math.abs(value || 0).toFixed(digits)}R`;
export const formatPercent = (value) => `${Math.round((value || 0) * 100)}%`;
const plural = (count, word) => `${count} ${word}${count === 1 ? '' : word.endsWith('s') ? 'es' : 's'}`;

// Short plain-English notes written from the numbers. They refresh whenever the trade table changes.
export const backtestFindings = (backtest, field = 'r') => {
  const trades = backtest?.trades || [];
  if (!trades.length) return [];
  const findings = [];
  const all = backtestStats(trades, field);
  findings.push({ tone: 'gain', icon: 'overall', title: 'Overall', text: `${plural(all.wins, 'win')} and ${plural(all.losses, 'loss')} (${formatPercent(all.winRate)}) for ${formatR(all.total)}, about ${formatR(all.average, 2)} per trade. Worst dip ${formatR(all.drawdown)}${all.longestLosing ? ` (${plural(all.longestLosing, 'loss')} in a row)` : ''}.` });
  if (hasAlt(backtest)) {
    const primary = backtestStats(trades, 'r'), alt = backtestStats(trades, 'alt');
    if (alt.count || alt.missed) {
      const missedWins = trades.filter((trade) => trade.alt === null && trade.r > 0).length;
      const diff = alt.total - primary.total;
      findings.push({ tone: 'acc', icon: 'alt', title: backtest.altLabel, text: `${alt.count} of ${alt.all} trades filled at ${backtest.altLabel} for ${formatR(alt.total)}, ${formatR(Math.abs(diff))} ${diff >= 0 ? 'more' : 'less'} than ${backtest.primaryLabel}.${alt.missed ? ` ${plural(alt.missed, 'trade')} never filled${missedWins ? missedWins === alt.missed ? `, ${alt.missed === 1 ? 'it was a win' : `all ${alt.missed} were wins`} at ${backtest.primaryLabel}` : `, ${missedWins} of them wins at ${backtest.primaryLabel}` : ''}.` : ''}` });
    }
  }
  const buys = backtestStats(trades.filter((trade) => trade.side === 'Buy'), field), sells = backtestStats(trades.filter((trade) => trade.side === 'Sell'), field);
  if (buys.count && sells.count) {
    const lead = sells.total >= buys.total ? 'Sells' : 'Buys';
    findings.push({ tone: 'blu', icon: 'side', title: `${lead} ahead`, text: `Sells won ${sells.wins} of ${sells.count} (${formatR(sells.total)}). Buys won ${buys.wins} of ${buys.count} (${formatR(buys.total)}).` });
  }
  const splits = [...(backtest.columns || []).filter((column) => column.group).map((column) => ({ id: column.id, label: column.label })), { id: 'month', label: 'Months' }];
  for (const split of splits) {
    const groups = groupBacktestTrades(backtest, split.id).filter((group) => group.key !== 'Not set').map((group) => ({ ...group, stats: backtestStats(group.trades, field) })).filter((group) => group.stats.count);
    if (groups.length < 2) continue;
    // Best and weakest go by R per trade. Groups under 5 trades are left out when at least two have 5 or more.
    const sized = groups.filter((group) => group.stats.count >= 5);
    const pool = sized.length >= 2 ? sized : groups;
    const sorted = [...pool].sort((a, b) => b.stats.average - a.stats.average || b.stats.count - a.stats.count);
    const best = sorted[0], worst = sorted[sorted.length - 1];
    const line = (group) => `${group.label}: ${plural(group.stats.count, 'trade')}, ${formatPercent(group.stats.winRate)} won, ${formatR(group.stats.average, 2)} per trade`;
    const text = best.stats.average - worst.stats.average < 0.15
      ? `No clear difference. ${sorted.map(line).join('. ')}.`
      : `Best was ${line(best)}. Weakest was ${line(worst)}.`;
    findings.push({ tone: split.id === 'month' ? 'warn' : 'mut', icon: split.id === 'month' ? 'month' : 'group', title: split.label, text });
  }
  return findings;
};

// ---------- Import from CSV, TSV or a paste from Excel / Google Sheets ----------
export const parseTableText = (source) => {
  const input = String(source || '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const firstLine = input.split('\n')[0] || '';
  const delimiter = firstLine.includes('\t') ? '\t' : (firstLine.match(/;/g) || []).length > (firstLine.match(/,/g) || []).length ? ';' : ',';
  const rows = []; let row = [], cell = '', quoted = false;
  for (let index = 0; index < input.length; index++) {
    const char = input[index];
    if (quoted) {
      if (char === '"' && input[index + 1] === '"') { cell += '"'; index++; }
      else if (char === '"') quoted = false;
      else cell += char;
    } else if (char === '"' && !cell) quoted = true;
    else if (char === delimiter) { row.push(cell); cell = ''; }
    else if (char === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += char;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.map((cells) => cells.map((value) => value.trim())).filter((cells) => cells.some(Boolean));
};

const HEADER_RULES = [
  ['opened', /^(open(ed)?|opened at|open time|date|entry (time|date)|time|date opened)$/i],
  ['closed', /^(close(d)?|closed at|close time|exit( time)?|date closed)$/i],
  ['side', /^(side|direction|type|buy\/sell|long\/short)$/i],
  ['alt', /(what.?if|alt(ernative)?\s*r|second r|r\s*\(?alt)/i],
  ['r', /^(r|r multiple|result r|r result|r taken|taken r|pnl r|p&l r|net r|r at .*)$/i],
  ['hours', /^(hours?|duration|time in trade|hours in trade)$/i],
  ['note', /^(notes?|comments?|remarks?)$/i],
];
const IGNORE_HEADERS = /^(#|no\.?|n|trade|trade ?#|id)$/i;

export const importBacktestTrades = (source, backtest = emptyBacktest(), { fallbackYear } = {}) => {
  const rows = parseTableText(source);
  if (rows.length < 2) return { error: 'Paste or choose a table with a header row and at least one trade.' };
  const headers = rows[0];
  const roles = headers.map((header) => { if (IGNORE_HEADERS.test(header)) return 'ignore'; const rule = HEADER_RULES.find(([, pattern]) => pattern.test(header)); return rule ? rule[0] : 'column'; });
  const firstRole = (name) => roles.indexOf(name);
  if (firstRole('r') < 0 && firstRole('alt') < 0) return { error: 'Add a column called R (the result of each trade in R) so the report can be worked out.' };
  // Only the first column of each role counts; extra ones become their own columns.
  const used = new Set();
  roles.forEach((role, index) => { if (role !== 'column' && role !== 'ignore') { if (used.has(role)) roles[index] = 'column'; else used.add(role); } });
  const year = fallbackYear || Number((text(backtest.period).match(/\d{4}/) || [])[0]) || new Date().getFullYear();
  const columns = [...(backtest.columns || [])];
  const columnFor = headers.map((header, index) => {
    if (roles[index] !== 'column' || !header) return null;
    const existing = columns.find((column) => column.label.toLowerCase() === header.toLowerCase());
    if (existing) return existing.id;
    const values = rows.slice(1).map((cells) => text(cells[index])).filter(Boolean);
    const distinct = new Set(values).size;
    const numeric = values.length && values.every((value) => Number.isFinite(Number(value.replace(/[−–]/g, '-'))));
    const whole = numeric && values.every((value) => Number.isInteger(Number(value.replace(/[−–]/g, '-'))));
    const column = { id: backtestId('col'), label: header, group: distinct > 0 && distinct <= 8 && (!numeric || (whole && distinct <= 4)) };
    columns.push(column);
    return column.id;
  });
  const trades = rows.slice(1).map((cells) => {
    const at = (role) => { const index = firstRole(role); return index < 0 ? '' : cells[index]; };
    const alt = firstRole('alt') < 0 ? undefined : parseR(at('alt'));
    const fields = {};
    columnFor.forEach((id, index) => { if (id && text(cells[index])) fields[id] = text(cells[index]); });
    return normaliseTrade({ opened: parseWhen(at('opened'), year), closed: parseWhen(at('closed'), year), side: at('side'), r: at('r'), alt: alt === null ? null : alt, hours: parseNumber(at('hours')), note: at('note'), fields }, columns);
  }).filter((trade) => typeof trade.r === 'number' || trade.alt !== undefined);
  if (!trades.length) return { error: 'No trades with an R result were found in that table.' };
  return { columns, trades, altFound: firstRole('alt') >= 0 };
};
