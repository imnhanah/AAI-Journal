// AAI quick tools: read one sentence and fill in Log trade or a new markup, or tick Start Day steps.
// Plain keyword rules, no AI. Nothing here saves anything: AAI only fills in forms the member saves.

const ALIASES = {
  gold: 'XAUUSD', xau: 'XAUUSD', silver: 'XAGUSD', xag: 'XAGUSD',
  eu: 'EURUSD', euro: 'EURUSD', fiber: 'EURUSD', gu: 'GBPUSD', cable: 'GBPUSD', pound: 'GBPUSD', uj: 'USDJPY', yen: 'USDJPY',
  gj: 'GBPJPY', ej: 'EURJPY', au: 'AUDUSD', aussie: 'AUDUSD', nu: 'NZDUSD', kiwi: 'NZDUSD', uc: 'USDCAD', loonie: 'USDCAD', uchf: 'USDCHF', swissy: 'USDCHF',
  nas: 'NAS100', nasdaq: 'NAS100', us100: 'NAS100', nas100: 'NAS100', dow: 'US30', us30: 'US30', spx: 'SPX500', sp500: 'SPX500', us500: 'SPX500',
  btc: 'BTCUSD', bitcoin: 'BTCUSD', eth: 'ETHUSD', ethereum: 'ETHUSD', oil: 'USOIL', wti: 'USOIL', ger40: 'GER40', dax: 'GER40',
};
const CCY = /(usd|eur|gbp|jpy|aud|nzd|cad|chf|xau|xag)/;
const NUM = '(\\d+(?:[.,]\\d+)?)';
const squash = value => String(value || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const QUESTION = /^\s*(did|do|does|how|what|which|where|when|why|who|is|are|was|were|have|has|can|could|should|will|would|show|tell|list|any)\b|\?\s*$/i;

// The pair, spelled the way the member's own instrument list spells it when it's there.
export function pairOf(text, instruments = []) {
  const t = String(text || '').toLowerCase();
  let symbol = '';
  const six = t.match(/\b([a-z]{3})\/?([a-z]{3})\b/g) || [];
  for (const raw of six) { const s = raw.replace('/', ''); if (s.length === 6 && CCY.test(s.slice(0, 3)) && CCY.test(s.slice(3))) { symbol = s.toUpperCase(); break; } }
  if (!symbol) for (const word of t.split(/[^a-z0-9]+/)) if (ALIASES[word]) { symbol = ALIASES[word]; break; }
  if (!symbol) for (const name of instruments) { const n = squash(name); if (n.length >= 3 && new RegExp(`\\b${n.toLowerCase()}\\b`).test(t.replace(/[^a-z0-9 ]/g, ' '))) return name; }
  if (!symbol) return '';
  return instruments.find(name => squash(name) === symbol) || symbol;
}
const grab = (text, re) => { const m = String(text).match(re); return m ? m[1].replace(',', '.') : ''; };

export function isTradeLine(text) {
  const t = String(text || '').toLowerCase();
  if (QUESTION.test(t) || !/\d/.test(t)) return false;
  if (/\b(bought|sold|went long|went short|longed|shorted|entered|took a (?:buy|sell|long|short))\b/.test(t)) return true;
  return /\b(buy|sell|long|short)\b/.test(t) && /(\bat\b|@)\s*\d/.test(t) && /\b(stop|sl)\b/.test(t) && !/\b(zone|waiting|plan|watching)\b/.test(t);
}

export function parseTradeLine(text, instruments = []) {
  const t = String(text || '').toLowerCase();
  const direction = /\b(bought|buy|long|longed|went long)\b/.test(t) ? 'BUY' : /\b(sold|sell|short|shorted|went short)\b/.test(t) ? 'SELL' : '';
  const asset = pairOf(t, instruments);
  const entryPrice = grab(t, new RegExp(`(?:\\bat|@|\\bentry|\\bentered|\\bin at)\\s*${NUM}`));
  const stopLossPrice = grab(t, new RegExp(`\\b(?:stop(?:\\s*loss)?|sl)\\s*(?:at|@|of)?\\s*${NUM}`));
  const takeProfitPrice = grab(t, new RegExp(`\\b(?:target|tp|take\\s*profit|tgt)\\s*(?:at|@|of)?\\s*${NUM}`));
  const missing = [['direction', direction], ['pair', asset], ['entry', entryPrice], ['stop', stopLossPrice], ['target', takeProfitPrice]].filter(([, value]) => !value).map(([name]) => name);
  const draft = { ...(asset ? { asset } : {}), ...(direction ? { direction } : {}), ...(entryPrice ? { entryPrice } : {}), ...(stopLossPrice ? { stopLossPrice } : {}), ...(takeProfitPrice ? { takeProfitPrice } : {}), calculationMethod: 'price' };
  return { draft, direction, asset, entryPrice, stopLossPrice, takeProfitPrice, missing };
}

export function isMarkupLine(text, instruments = []) {
  const t = String(text || '').toLowerCase();
  if (QUESTION.test(t) || isTradeLine(t)) return false;
  const level = /\b(zone|level|area|target|tp|support|resistance)\b\s*\d/.test(t) || /\b(buy|sell|long|short)s?\b.*\d/.test(t);
  return level && (!!pairOf(t, instruments) || /\b(markup|mark up|plan|bias|watching|waiting for)\b/.test(t));
}

export function parseMarkupLine(text, instruments = []) {
  const t = String(text || '').toLowerCase();
  const bias = /\b(buy|buys|long|bull|bullish)\b/.test(t) ? 'Bullish' : /\b(sell|sells|short|bear|bearish)\b/.test(t) ? 'Bearish' : /\b(neutral|range|ranging)\b/.test(t) ? 'Neutral' : '';
  const instrument = pairOf(t, instruments);
  const zone = (t.match(/\b(?:zone|level|area|at|support|resistance)\s*(\d+(?:[.,]\d+)?(?:\s*(?:-|–|to)\s*\d+(?:[.,]\d+)?)?)/) || [])[1] || '';
  const target = grab(t, new RegExp(`\\b(?:target|tp|tgt)\\s*(?:at|@)?\\s*${NUM}`));
  const noteMatch = String(text).match(/\b((?:waiting|wait) for[^,.;]*|after [^,.;]*|if [^,.;]*|only [^,.;]*)/i);
  const notes = noteMatch ? noteMatch[1].trim().replace(/^\w/, c => c.toUpperCase()) : '';
  const levels = [zone && `${bias === 'Bearish' ? 'Sell' : bias === 'Bullish' ? 'Buy' : ''} zone ${zone.replace(/\s+/g, ' ')}`.trim().replace(/^zone/, 'Zone'), target && `Target ${target}`].filter(Boolean).join(' · ');
  const missing = [['pair', instrument], ['bias', bias], ['zone', zone], ['target', target]].filter(([, value]) => !value).map(([name]) => name);
  const draft = { ...(instrument ? { instrument } : {}), ...(bias ? { bias } : {}), ...(levels ? { levels } : {}), ...(notes ? { notes } : {}) };
  return { draft, instrument, bias, zone, target, notes, levels, missing };
}

// "start my routine", "walk me through start day"
export const isRoutineStart = text => /\b(start|begin|do|run|walk me through|go through)\b.{0,20}\b(my\s+)?(routine|start ?day|checklist)\b/i.test(String(text || '')) && !/\?\s*$/.test(String(text || ''));

// "read the news, checked my account" → the member's own Start Day steps that those words name.
const SYN = { news: ['news', 'calendar', 'red folder', 'events'], chart: ['chart', 'charts', 'htf', 'price'], account: ['account', 'accounts', 'balance', 'equity'], rules: ['rules', 'rule'], plan: ['plan', 'plans', 'goals', 'goal', 'markup'], risk: ['risk'], sleep: ['slept', 'sleep'], water: ['ate', 'water', 'eat', 'breakfast'], moved: ['moved', 'stretched', 'stretch', 'exercise', 'walk'], quiet: ['quiet', 'pray', 'prayed', 'meditate', 'meditated', 'breathe'], phone: ['phone', 'desk', 'silenced'] };
const stem = word => word.replace(/(ing|ed|es|s)$/, '');
const tokens = text => String(text || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(word => word.length >= 3 && !['the', 'and', 'my', 'for', 'have', 'did', 'done', 'with', 'set', 'before', 'session', 'starting', 'enough', 'had'].includes(word));
// Asking AAI to read notifications or messages is a question, never a routine report.
export const isRoutineReport = text => /\b(read|checked|looked|did|done|reviewed|wrote|slept|ate|moved|stretched|prayed|meditated|silenced|accepted|i'?ve|i have|finished)\b/i.test(String(text || '')) && !QUESTION.test(String(text || '')) && !/\b(notifications?|alerts?|bell|inbox|messages?|announcements?)\b/i.test(String(text || ''));
export function routineTicksFromText(text, items = []) {
  const clauses = String(text || '').toLowerCase().split(/,|;|\band\b|\./).map(part => part.trim()).filter(Boolean);
  const hits = new Set();
  for (const clause of clauses) {
    const said = new Set(tokens(clause).map(stem));
    let best = null, bestScore = 0;
    for (const item of items) {
      const label = String(item.label || '').toLowerCase();
      let score = tokens(label).map(stem).filter(word => said.has(word)).length;
      for (const words of Object.values(SYN)) if (words.some(w => label.includes(w)) && words.some(w => clause.includes(w))) score += 1;
      if (score > bestScore) { best = item; bestScore = score; }
    }
    if (best && bestScore >= 1) hits.add(best.id);
  }
  return [...hits];
}
// "Looked at the chart" → "Looked at the chart?"
export const stepQuestion = item => `${String(item?.label || '').replace(/[.?!]+$/, '')}?`;
