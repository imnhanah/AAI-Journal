// Mistake tags and what each one costs. Free and rule-based: it only reads the member's own trades.
// Tags only label a trade; nothing here changes P&L, R or any other trade value.

export const PRESET_MISTAKE_TAGS = Object.freeze([
  'Entered early', 'Entered late', 'Moved stop', 'Closed too early', 'Oversized',
  'Revenge trade', 'Broke session rule', 'No trade plan', 'FOMO',
]);
// AAI needs at least this many tagged trades before it names a costliest mistake.
export const MIN_TAGGED_TRADES = 3;

// Tags renamed after Markups became Trade Plans: an old name on a saved trade reads as the new one.
const RENAMED_TAGS = Object.freeze({'no markup': 'No trade plan'});
export const renamedTag = (value) => { const text = String(value ?? '').trim(); return RENAMED_TAGS[text.toLowerCase()] || text; };
const clean = (value) => renamedTag(value);
export const tagKey = (value) => clean(value).toLowerCase();
const finite = (value) => { const number = Number(value); return Number.isFinite(number) ? number : null; };

const uniqueTags = (list) => {
  const seen = new Set();
  return list.map(clean).filter((tag) => { const key = tagKey(tag); if (!tag || seen.has(key)) return false; seen.add(key); return true; });
};

// Presets plus the member's own tags, in that order, without repeats (capital letters don't matter).
export const allMistakeTagNames = (custom = []) => uniqueTags([...PRESET_MISTAKE_TAGS, ...(Array.isArray(custom) ? custom : [])]);

// The tags a member can tap: everything they haven't hidden, plus any tag already on this trade.
export function visibleMistakeTags(custom = [], hidden = [], selected = []) {
  const off = new Set((Array.isArray(hidden) ? hidden : []).map(tagKey));
  const shown = allMistakeTagNames(custom).filter((tag) => !off.has(tagKey(tag)));
  return uniqueTags([...shown, ...(Array.isArray(selected) ? selected : [])]);
}

export const isTagHidden = (hidden = [], tag) => (Array.isArray(hidden) ? hidden : []).some((item) => tagKey(item) === tagKey(tag));
export const toggleHiddenTag = (hidden = [], tag) => isTagHidden(hidden, tag)
  ? hidden.filter((item) => tagKey(item) !== tagKey(tag))
  : [...(Array.isArray(hidden) ? hidden : []), clean(tag)];

export const tradeTags = (trade) => uniqueTags(Array.isArray(trade?.mistakes) ? trade.mistakes : []);
export const sameTags = (a = [], b = []) => {
  const left = uniqueTags(a).map(tagKey).sort(), right = uniqueTags(b).map(tagKey).sort();
  return left.length === right.length && left.every((tag, index) => tag === right[index]);
};

const tradeR = (trade) => finite(trade?.realizedRr ?? trade?.rMultiple ?? trade?.rr);

// For each tag over a set of trades: how often, total P&L and R, and win rate with vs without it.
// Rows are sorted by cost, the biggest loss first. A trade with two tags counts in both rows.
export function mistakeCosts(trades = [], { minTagged = MIN_TAGGED_TRADES } = {}) {
  const rows = (Array.isArray(trades) ? trades : []).filter((trade) => finite(trade?.pnl) !== null);
  const groups = new Map();
  let tagged = 0, totalTags = 0;
  rows.forEach((trade) => {
    const tags = tradeTags(trade);
    if (tags.length) tagged += 1;
    totalTags += tags.length;
    tags.forEach((tag) => {
      const key = tagKey(tag);
      const group = groups.get(key) || { tag, key, count: 0, pnl: 0, r: 0, rCount: 0, wins: 0 };
      const pnl = finite(trade.pnl), r = tradeR(trade);
      group.count += 1; group.pnl += pnl; if (pnl > 0) group.wins += 1;
      if (r !== null) { group.r += r; group.rCount += 1; }
      groups.set(key, group);
    });
  });
  const list = [...groups.values()].map((group) => {
    const without = rows.filter((trade) => !tradeTags(trade).some((tag) => tagKey(tag) === group.key));
    const withoutWins = without.filter((trade) => finite(trade.pnl) > 0).length;
    return {
      ...group,
      pnl: Math.round(group.pnl * 100) / 100,
      r: group.rCount ? Math.round(group.r * 100) / 100 : null,
      winRate: group.count ? group.wins / group.count : 0,
      winRateWithout: without.length ? withoutWins / without.length : null,
      without: without.length,
    };
  }).sort((a, b) => a.pnl - b.pnl || b.count - a.count || a.tag.localeCompare(b.tag));
  return { rows: list, tagged, total: rows.length, totalTags, enough: tagged >= minTagged, minTagged };
}

// The tag that cost the most (a real loss only). Null when too few trades are tagged.
export function costliestMistake(costs) {
  if (!costs?.enough) return null;
  const top = costs.rows[0];
  return top && top.pnl < 0 ? top : null;
}

const plainMoney = (value) => `${value < 0 ? '-' : '+'}$${Math.abs(value).toFixed(2)}`;
export const formatR = (value) => value === null || value === undefined ? '' : `${value < 0 ? '-' : '+'}${Math.abs(value).toFixed(1)}R`;
export const pct = (value) => value === null || value === undefined ? '—' : `${Math.round(value * 100)}%`;

// "Entered early: 4 times this month, -$120.00, -2.6R."
export function describeCost(row, { money = plainMoney, period = 'this month' } = {}) {
  if (!row) return '';
  const parts = [`${row.count} time${row.count === 1 ? '' : 's'} ${period}`, money(row.pnl)];
  if (row.r !== null) parts.push(formatR(row.r));
  return `${row.tag}: ${parts.join(', ')}.`;
}

// "Fix: entering early cost me $120.00 this month."
export function fixLine(row, { money = plainMoney, period = 'this month', voice = 'me' } = {}) {
  if (!row || row.pnl >= 0) return '';
  return `Fix: ${row.tag.toLowerCase()} cost ${voice} ${money(Math.abs(row.pnl)).replace(/^\+/, '')} ${period}.`;
}

export const tooFewLine = (costs) => `Only ${costs.tagged} of ${costs.total} trade${costs.total === 1 ? '' : 's'} ${costs.tagged === 1 ? 'has' : 'have'} a mistake tag, so it's too early to say which mistake costs the most.`;

// Words a member might use for a tag in chat ("moving my stop" → Moved stop).
const TAG_WORDS = {
  'entered early': ['enter early', 'entering early', 'entered early', 'early entr', 'too early in', 'jumped in early'],
  'entered late': ['enter late', 'entering late', 'entered late', 'late entr', 'chas'],
  'moved stop': ['moved stop', 'moving my stop', 'moving stop', 'move my stop', 'moved my stop', 'stop loss move', 'moving the stop', 'move stop', 'moving sl', 'moved sl', 'move sl'],
  'closed too early': ['closed too early', 'closing too early', 'close too early', 'closed early', 'cut winner', 'cutting winner', 'early exit', 'exit early', 'exiting early'],
  'oversized': ['oversiz', 'over siz', 'too big', 'too much risk', 'over risk', 'over-risk', 'lot size'],
  'revenge trade': ['revenge'],
  'broke session rule': ['session rule', 'broke session', 'breaking session', 'outside session', 'wrong session'],
  'no trade plan': ['no trade plan', 'without a trade plan', 'without trade plan', 'no markup', 'without markup', 'without a markup', 'unplanned', 'no plan'],
  'fomo': ['fomo', 'fear of missing'],
};

export function findTagInText(text, tags = []) {
  const said = ` ${tagKey(text).replace(/[^a-z0-9%\- ]/g, ' ').replace(/\s+/g, ' ')} `;
  const list = uniqueTags(tags);
  const direct = list.filter((tag) => said.includes(` ${tagKey(tag)}`)).sort((a, b) => b.length - a.length)[0];
  if (direct) return direct;
  for (const tag of list) {
    const words = TAG_WORDS[tagKey(tag)];
    if (words?.some((word) => said.includes(word))) return tag;
  }
  for (const [key, words] of Object.entries(TAG_WORDS)) {
    if (words.some((word) => said.includes(word))) return PRESET_MISTAKE_TAGS.find((tag) => tagKey(tag) === key);
  }
  return null;
}
