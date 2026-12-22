// Log trade and Markups remember the last log: a new trade starts with the last trade's pair and
// direction, a new markup with the last markup's pair and bias. Read from the member's own saved
// records in this workspace, so phone and computer always agree. Nothing new is stored.

const when = (item) => `${item?.date || ''} ${item?.time || ''} ${item?.createdAt || ''}`;
const newestFirst = (list) => [...(Array.isArray(list) ? list : [])].sort((a, b) => when(b).localeCompare(when(a)));
const clean = (value) => String(value ?? '').trim();

function recentPairs(list, pairOf, limit = 4) {
  const seen = new Set(), out = [];
  for (const item of list) {
    const pair = clean(pairOf(item));
    if (!pair || seen.has(pair.toUpperCase())) continue;
    seen.add(pair.toUpperCase()); out.push(pair);
    if (out.length >= limit) break;
  }
  return out;
}

// Last saved trade: its pair and direction, plus the last few pairs.
export function lastTradeMemory(trades = []) {
  const list = newestFirst(trades);
  const last = list.find((trade) => clean(trade?.asset));
  const direction = String(last?.direction || '').toUpperCase();
  return { asset: clean(last?.asset), direction: direction === 'SELL' ? 'SELL' : direction === 'BUY' ? 'BUY' : '', recent: recentPairs(list, (trade) => trade?.asset) };
}

// Last saved markup: its pair and bias, plus the last few pairs.
export function lastMarkupMemory(markups = []) {
  const list = newestFirst(markups);
  const last = list.find((markup) => clean(markup?.instrument));
  return { instrument: clean(last?.instrument), bias: clean(last?.bias), recent: recentPairs(list, (markup) => markup?.instrument) };
}
