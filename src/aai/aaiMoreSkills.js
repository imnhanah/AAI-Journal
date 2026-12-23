// More AAI skills: sessions, sizing, pre-trade checks, streaks, comparisons, day recaps, open markups,
// and four actions that open the app's own forms (the member always saves). Read-only, no network
// except the economic calendar the News page already uses. Session times come from sessionClock.js,
// the same times used for trade labels, so AAI and Trade Logs always agree.
import { isUkSummer, sessionWindows } from '../sessionClock.js';
import { calculatePositionSize, getInstrumentSpec } from '../positionSizing.js';
import { getCalendarWeek } from '../forexFactory.js';
import { startOfDisplayWeek } from '../displayPreferences.js';
import { pairOf } from './aaiQuick.js';

const DAY = 864e5;
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const pnl = trade => Number(trade?.pnl) || 0;
const sum = list => list.reduce((total, trade) => total + pnl(trade), 0);
const pct = (part, whole) => whole ? Math.round(part / whole * 100) : 0;
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const tone = value => value > 0 ? 'profit' : value < 0 ? 'loss' : 'muted';
const closed = ctx => (ctx.trades || []).filter(trade => !ctx.isRunning?.(trade));
const dateOf = trade => String(trade.closeDate || trade.date || '').slice(0, 10);
const byTime = list => [...list].sort((a, b) => `${dateOf(a)} ${a.closeTime || a.time || ''}`.localeCompare(`${dateOf(b)} ${b.closeTime || b.time || ''}`));
const tradeName = trade => `${trade.asset || 'Trade'}${trade.direction ? ` ${String(trade.direction).toLowerCase() === 'sell' ? 'Sell' : 'Buy'}` : ''}`;
const money = (ctx, value) => ctx.fmtMoney(value);
const plain = (ctx, value) => String(ctx.fmtMoney(value)).replace(/^\+/, '');

// ---------- session clock helpers ----------
export const SESSION_LABEL = { Tokyo: 'Tokyo', London: 'London', 'NYC AM': 'New York AM', 'NYC PM': 'New York PM', Sydney: 'Sydney', 'Off Hours': 'Off hours' };
const utcISO = d => d.toISOString().slice(0, 10);
const utcMinutes = d => d.getUTCHours() * 60 + d.getUTCMinutes();
const atUtc = (iso, minutes) => new Date(Date.parse(`${iso}T00:00:00Z`) + minutes * 60000);
// Forex is shut from the Friday New York close to Sydney's open on Sunday 22:00 UTC.
export function marketClosed(now = new Date()) {
  const day = now.getUTCDay(), minutes = utcMinutes(now);
  const nyClose = sessionWindows(utcISO(now)).find(w => w.name === 'NYC PM').end;
  return day === 6 || (day === 0 && minutes < 22 * 60) || (day === 5 && minutes >= nyClose);
}
export function currentSession(now = new Date()) {
  if (marketClosed(now)) return null;
  const windows = sessionWindows(utcISO(now)), minutes = utcMinutes(now);
  const here = windows.find(w => minutes >= w.start && minutes < w.end);
  return here ? { name: here.name, ends: atUtc(utcISO(now), here.end) } : null;
}
export function nextOpen(name, now = new Date()) {
  for (let add = 0; add <= 8; add += 1) {
    const iso = utcISO(new Date(now.getTime() + add * DAY));
    const window = sessionWindows(iso).find(w => w.name === name);
    if (!window) continue;
    const at = atUtc(iso, window.start);
    if (at > now && !marketClosed(new Date(at.getTime() + 60000))) return at;
  }
  return null;
}
const clock = (ctx, date) => { try { return date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit', hour12: ctx.timeFormat !== '24', timeZone: ctx.timezone || undefined }); } catch { return date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }); } };
const dayClock = (ctx, date, now) => { const same = (a, b) => { try { const f = d => d.toLocaleDateString('en-CA', { timeZone: ctx.timezone || undefined }); return f(a) === f(b); } catch { return a.toDateString() === b.toDateString(); } };
  if (same(date, now)) return `${clock(ctx, date)} today`;
  if (same(date, new Date(now.getTime() + DAY))) return `${clock(ctx, date)} tomorrow`;
  try { return `${date.toLocaleDateString(undefined, { weekday: 'long', timeZone: ctx.timezone || undefined })} ${clock(ctx, date)}`; } catch { return clock(ctx, date); } };
const span = (from, to) => { const m = Math.max(0, Math.round((to - from) / 60000)); const h = Math.floor(m / 60); return h ? `${h} h ${m % 60} min` : `${m} min`; };
const ORDER = ['Tokyo', 'London', 'NYC AM', 'NYC PM', 'Sydney'];
function sessionCard(ctx, lead) {
  const now = ctx.now || new Date(), iso = utcISO(now);
  const rows = sessionWindows(iso).filter(w => w.name !== 'Off Hours').map(w => ({ name: SESSION_LABEL[w.name], key: w.name.replace(/\W/g, '').toLowerCase(), start: w.start, end: w.end, opens: clock(ctx, atUtc(iso, w.start)) }));
  return { type: 'sessions', lead, rows, now: marketClosed(now) ? null : utcMinutes(now), closed: marketClosed(now), zone: ctx.timezone || '' };
}
function askedSession(q) {
  const t = String(q || '').toLowerCase();
  if (/\b(new york|newyork|ny|nyc|us session|american|wall street)\b/.test(t)) return /\b(pm|afternoon|second)\b/.test(t) ? 'NYC PM' : 'NYC AM';
  if (/\blondon|uk session|european|europe\b/.test(t)) return 'London';
  if (/\b(tokyo|asia|asian|japan)\b/.test(t)) return 'Tokyo';
  if (/\bsydney|australia\b/.test(t)) return 'Sydney';
  return null;
}
// One line for AAI's greeting: the next session within 3 hours, or the one running now.
export function sessionLine(ctx) {
  try {
    const now = ctx.now || new Date();
    if (marketClosed(now)) return '';
    const soon = ORDER.map(name => ({ name, at: nextOpen(name, now) })).filter(x => x.at && x.at - now <= 3 * 3600000).sort((a, b) => a.at - b.at)[0];
    if (soon) return `${SESSION_LABEL[soon.name]} opens in ${span(now, soon.at)}.`;
    const live = currentSession(now);
    return live && live.name !== 'Off Hours' ? `${SESSION_LABEL[live.name]} is open until ${clock(ctx, live.ends)}.` : '';
  } catch { return ''; }
}

// ---------- shared trade stats ----------
const statOf = list => { const wins = list.filter(t => pnl(t) > 0).length; return { n: list.length, wins, rate: pct(wins, list.length), net: sum(list) }; };
function groupBy(list, keyOf) { const map = new Map(); for (const t of list) { const k = keyOf(t); if (!k) continue; if (!map.has(k)) map.set(k, []); map.get(k).push(t); } return [...map].map(([key, items]) => ({ key, ...statOf(items) })); }
const sessionOfTrade = t => t.entrySession || t.session || '';
const streakOf = list => { const ordered = byTime(list).reverse(); let kind = 0, n = 0; for (const t of ordered) { const s = Math.sign(pnl(t)); if (!s) continue; if (!kind) kind = s; if (s !== kind) break; n += 1; } return { kind, n }; };
const todayISO = ctx => ymd(ctx.now || new Date());

// ---------- the skills ----------
export const MORE_SKILLS = [
  {
    id: 'session-open',
    keywords: ['london open', 'london session', 'london opens', 'new york open', 'new york session', 'ny open', 'ny session', 'nyc open', 'tokyo open', 'tokyo session', 'asian session', 'asia session', 'sydney open', 'sydney session', 'session open', 'session opens', 'session start', 'sessions', 'market opens', 'when does the market'],
    phrasings: ['when does london open', 'what time does london session open', 'when does new york open', 'what time do the sessions open'],
    run(ctx) {
      const now = ctx.now || new Date(), name = askedSession(ctx.question);
      if (name) {
        const at = nextOpen(name, now), live = currentSession(now);
        const open = live?.name === name;
        const lead = open ? `${SESSION_LABEL[name]} is open now, until ${clock(ctx, live.ends)} (${span(now, live.ends)} left).`
          : at ? `${SESSION_LABEL[name]} opens at ${dayClock(ctx, at, now)}, in ${span(now, at)}.${marketClosed(now) ? ' Markets are closed for the weekend until then.' : ''}` : `I couldn’t work out the next ${SESSION_LABEL[name]} open.`;
        return { mood: 'idle', card: sessionCard(ctx, lead), source: 'Session times · same as your trade labels' };
      }
      const next = ORDER.map(n => ({ n, at: nextOpen(n, now) })).filter(x => x.at).sort((a, b) => a.at - b.at);
      return { mood: 'idle', card: sessionCard(ctx, next.length ? `Next up: ${SESSION_LABEL[next[0].n]} at ${dayClock(ctx, next[0].at, now)}, in ${span(now, next[0].at)}.` : 'Here are today’s sessions.'), source: 'Session times · same as your trade labels' };
    },
  },
  {
    id: 'session-now',
    keywords: ['session now', 'what session', 'which session is it', 'current session', 'session is it', 'session is open', 'sessions open now', 'overlap', 'time left in the session', 'is the market open', 'market closed', 'markets open'],
    phrasings: ['what session is it now', 'which session is open right now', 'is it the london new york overlap', 'how long is left in this session', 'is the market open now'],
    run(ctx) {
      const now = ctx.now || new Date(), live = currentSession(now);
      if (!live) { const at = nextOpen('Sydney', now); return { mood: 'calm', card: sessionCard(ctx, `Markets are closed for the weekend.${at ? ` Sydney opens ${dayClock(ctx, at, now)}, in ${span(now, at)}.` : ''}`), source: 'Session times' }; }
      const next = ORDER.map(n => ({ n, at: nextOpen(n, now) })).filter(x => x.at && x.n !== live.name).sort((a, b) => a.at - b.at)[0];
      // London's real close is 16:00 London time (15:00 UTC in UK summer, 16:00 UTC in winter).
      const iso = utcISO(now), m = utcMinutes(now), londonClose = (isUkSummer(iso) ? 15 : 16) * 60;
      const overlap = live.name === 'NYC AM' && m < londonClose;
      const lead = live.name === 'Off Hours' ? `It’s off hours, the quiet gap after New York closes.${next ? ` ${SESSION_LABEL[next.n]} opens in ${span(now, next.at)}.` : ''}`
        : `You’re in ${SESSION_LABEL[live.name]} until ${clock(ctx, live.ends)} (${span(now, live.ends)} left).${overlap ? ' London is still open too, so this is the London–New York overlap.' : ''}${next ? ` Next: ${SESSION_LABEL[next.n]}.` : ''}`;
      return { mood: 'idle', card: sessionCard(ctx, lead), source: 'Session times' };
    },
  },
  {
    id: 'best-session',
    keywords: ['best session', 'worst session', 'session do i trade best', 'trade best', 'session performance', 'by session', 'sessions do i', 'which session should i trade'],
    phrasings: ['which session do i trade best', 'what is my best session', 'what is my worst session', 'how do i do in each session'],
    run(ctx) {
      const rows = groupBy(closed(ctx), sessionOfTrade).filter(r => r.n).sort((a, b) => b.net - a.net);
      if (rows.length < 2) return { mood: 'calm', lead: 'I need closed trades in at least two sessions to compare them.', source: 'From Trade Logs' };
      const best = rows[0], worst = rows[rows.length - 1];
      return { mood: 'idle', lead: `Your best is ${SESSION_LABEL[best.key] || best.key}: ${best.rate}% wins, ${money(ctx, best.net)}. Your weakest is ${SESSION_LABEL[worst.key] || worst.key}: ${worst.wins} of ${worst.n} won, ${money(ctx, worst.net)}.`,
        stats: rows.slice(0, 6).map(r => ({ label: `${SESSION_LABEL[r.key] || r.key} · ${r.n}`, value: `${money(ctx, r.net)} · ${r.rate}%`, tone: tone(r.net) })),
        source: `From ${plural(rows.reduce((s, r) => s + r.n, 0), 'closed trade')} in Trade Logs` };
    },
  },
  {
    id: 'lot-size',
    keywords: ['lot size', 'lots', 'position size', 'how many lots', 'what size', 'size my trade', 'sizing'],
    phrasings: ['what lot size for a 20 pip stop on eurusd at 1%', 'how many lots should i use', 'what position size for my trade'],
    run(ctx) {
      const q = String(ctx.question || '').toLowerCase();
      const pair = pairOf(q, ctx.instruments || []);
      const num = v => Number(String(v || '').replace(',', '.'));
      const pipText = q.match(/(\d+(?:[.,]\d+)?)\s*(?:pips?|pip stop)/), tickText = q.match(/(\d+(?:[.,]\d+)?)\s*(?:ticks?|points?)/);
      const prices = q.match(/(?:at|entry|entered|enter)\s*(\d+(?:[.,]\d+)?)[^\d]+(?:stop|sl)(?: loss)?(?: at)?\s*(\d+(?:[.,]\d+)?)/);
      const priceGap = q.match(/(?:stop|sl)(?: of| is| distance)?\s*\$\s?(\d+(?:[.,]\d+)?)/);
      const stop = num(pipText?.[1] || tickText?.[1]);
      const riskPct = Number((q.match(/(\d+(?:[.,]\d+)?)\s*%/) || [])[1]?.replace(',', '.'));
      // A cash risk only counts when it says "risk" ("risk $20", "$20 risk"); a "$" after "stop" is the stop distance.
      const cashAfter = q.match(/(?:risk(?:ing)?|lose)\s*(?:of\s*)?\$\s?(\d+(?:[.,]\d+)?)/), cashBefore = q.match(/(?<!(?:stop|sl)\s{0,3})\$\s?(\d+(?:[.,]\d+)?)\s*(?:of\s*)?risk/);
      const riskCash = num((cashAfter || cashBefore)?.[1]);
      // Size on one account when it's named ("on 3R"); otherwise the whole workspace, and say so.
      const named = (ctx.balances || []).filter(b => b?.name).sort((a, b) => b.name.length - a.name.length).find(b => new RegExp(`\\b(?:on|for|in|with)\\s+(?:my\\s+|the\\s+)?${b.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(String(ctx.question || '')));
      let balance = Number(ctx.accountBalance);
      if (named && ctx.financeTotals && ctx.account) { try { const one = Number(ctx.financeTotals(ctx.account, named.id)?.tradingBalance); if (Number.isFinite(one)) balance = one; } catch { /* keep workspace balance */ } }
      const whose = named ? named.name : (ctx.balances || []).length > 1 ? `the whole ${ctx.accountName || 'your'} workspace (say “on 3R” for one account)` : (ctx.accountName || 'your account');
      const defaultPct = Number(ctx.account?.defaultRiskPct) || 1;
      if (!pair || (!(stop > 0) && !prices && !priceGap)) return { mood: 'calm', lead: 'Tell me the pair and the stop, like “lot size for a 20 pip stop on EURUSD at 1%”, or for gold “entry 2350 stop 2340”.', source: 'Lot size · same maths as Log trade' };
      const pctUsed = riskPct > 0 ? riskPct : defaultPct;
      const risk = riskCash > 0 ? riskCash : (balance > 0 ? balance * pctUsed / 100 : 0);
      if (!(risk > 0)) return { mood: 'calm', lead: 'I couldn’t read your balance to work out the risk. Say the amount instead, like “risk $20”.', source: 'Lot size' };
      const specs = ctx.account?.positionSizing?.instrumentSpecifications || ctx.account?.instrumentSpecifications || {};
      const { spec } = getInstrumentSpec(pair, specs);
      // Gold, indices and crypto have no standard pip: brokers count them differently, so never guess. Ask for prices instead.
      if (pipText && !spec?.pipSize && !prices && !priceGap) return { mood: 'calm', lead: `${pair} has no standard pip, and brokers count it differently, so I won’t guess. Give me the entry and stop, like “${pair} entry 2350 stop 2340”, or the stop in price, like “stop $3”.`, source: 'Lot size · same maths as Log trade' };
      const byPrice = prices ? { entryPrice: num(prices[1]), stopLossPrice: num(prices[2]), distanceUnit: 'price' } : priceGap ? { stopLossDistance: num(priceGap[1]), distanceUnit: 'price' } : { stopLossDistance: stop, distanceUnit: pipText ? 'pips' : 'ticks' };
      const result = calculatePositionSize({ instrument: pair, accountCurrency: ctx.account?.baseCurrency || 'USD', riskAmount: risk, specifications: specs, ...byPrice });
      if (!result.ok) return { mood: 'calm', lead: `I can’t size ${pair} here: ${result.error}${result.conversionRequired ? ' Log trade can do it with a manual rate.' : ''}`, source: 'Lot size · same maths as Log trade' };
      const stopText = byPrice.distanceUnit === 'price' ? `${Number(result.distance.toFixed(5))} in price` : `${stop} ${pipText ? 'pips' : 'ticks'}`;
      return { mood: 'idle', lead: `${riskCash > 0 ? `Risking ${plain(ctx, risk)}` : `At ${pctUsed}% of ${plain(ctx, balance)} you risk ${plain(ctx, risk)}`}. With a stop of ${stopText} that’s ${result.volume} ${spec?.volumeUnit || 'lots'} on ${result.symbol || pair}.`,
        stats: [{ label: 'Risk', value: plain(ctx, risk) }, { label: 'Stop', value: stopText }, { label: 'Size', value: `${result.volume} ${spec?.volumeUnit || 'lots'}`, tone: 'accent' }, { label: 'Actual risk', value: plain(ctx, result.actualRisk ?? risk) }],
        source: `${whose} · same maths as Log trade` };
    },
  },
  {
    id: 'can-trade',
    keywords: ['can i take', 'should i take', 'take this trade', 'take a trade', 'take a buy', 'take a sell', 'safe to trade', 'ok to trade', 'okay to trade', 'good time to trade', 'trade now', 'enter now', 'should i trade'],
    phrasings: ['can i take a gold buy now', 'should i take this trade', 'is it a good time to trade', 'can i trade now'],
    async run(ctx) {
      const now = ctx.now || new Date(), q = String(ctx.question || '');
      const pair = pairOf(q.toLowerCase(), ctx.instruments || []);
      const checks = [];
      const g = ctx.guardrails;
      if (g?.tradeEntryLocked) checks.push({ text: 'Your loss limit is hit. Trading is locked until it resets.', tone: 'loss' });
      else if (g?.dailyLossLimitPct) { const left = Math.max(0, Number(g.dailyLossCap || 0) - Math.max(0, -Number(g.dailyPnl || 0))); checks.push({ text: `Loss left today: ${plain(ctx, left)}`, tone: left > (g.dailyLossCap || 0) * 0.3 ? 'profit' : 'warn' }); }
      else checks.push({ text: 'No daily loss limit set', tone: 'muted', open: 'goals' });
      const today = closed(ctx).filter(t => dateOf(t) === todayISO(ctx));
      const s = streakOf(today);
      if (s.kind < 0 && s.n >= 2) checks.push({ text: `${s.n} losses in a row today. Take a breather first.`, tone: 'warn' });
      else checks.push({ text: `Trades today: ${today.length}${today.length ? ` · ${money(ctx, sum(today))}` : ''}`, tone: 'profit' });
      const live = currentSession(now);
      if (!live) checks.push({ text: 'Markets are closed for the weekend', tone: 'loss' });
      else checks.push({ text: live.name === 'Off Hours' ? 'Off hours: thin, quiet market' : `Session: ${SESSION_LABEL[live.name]}`, tone: live.name === 'Off Hours' ? 'warn' : 'profit' });
      try {
        const week = await getCalendarWeek(0);
        const ccys = pair && pair.length >= 6 ? [pair.slice(0, 3), pair.slice(3, 6)] : null;
        const soon = (week?.events || []).filter(e => e.impact === 'high' && (!ccys || ccys.includes(e.currency)) && Date.parse(e.isoDate) >= now - 15 * 60000 && Date.parse(e.isoDate) <= now.getTime() + 60 * 60000);
        checks.push(soon.length ? { text: `${soon[0].currency} ${soon[0].title} at ${clock(ctx, new Date(soon[0].isoDate))}, high impact`, tone: 'warn', open: 'news' } : { text: 'No high-impact news in the next hour', tone: 'profit' });
      } catch { checks.push({ text: 'Couldn’t check the news right now', tone: 'muted', open: 'news' }); }
      const marked = (ctx.markups || []).filter(m => String(m.date || '').slice(0, 10) === todayISO(ctx));
      const planned = pair ? marked.filter(m => String(m.instrument || m.market || '').toUpperCase().replace(/[^A-Z0-9]/g, '') === pair) : marked;
      checks.push(planned.length ? { text: `${pair ? `${pair} markup` : 'A markup'} from today`, tone: 'profit' } : { text: pair ? `No ${pair} markup today` : 'No markup today', tone: 'warn', open: 'markups' });
      const bad = checks.filter(c => c.tone === 'loss').length, warn = checks.filter(c => c.tone === 'warn').length;
      return { mood: bad ? 'alert' : warn ? 'calm' : 'win',
        lead: bad ? 'Not now. Something important says no.' : warn ? `Careful: ${plural(warn, 'thing')} to check before you enter.` : 'Everything checks out. Stick to your plan and your stop.',
        items: checks.map(c => ({ text: c.text, tone: c.tone, open: c.open })), source: 'From risk guards, News, Markups and today’s trades' };
    },
  },
  {
    id: 'streak',
    keywords: ['streak', 'losing streak', 'winning streak', 'in a row', 'tilt', 'on tilt', 'how am i doing today', 'today so far', 'how is today going'],
    phrasings: ['how am i doing today', 'am i on a losing streak', 'am i on tilt', 'whats my streak'],
    run(ctx) {
      const all = closed(ctx), today = all.filter(t => dateOf(t) === todayISO(ctx)), s = streakOf(all), st = streakOf(today);
      const g = ctx.guardrails, left = g?.dailyLossLimitPct ? Math.max(0, Number(g.dailyLossCap || 0) - Math.max(0, -Number(g.dailyPnl || 0))) : null;
      let lead;
      if (st.kind < 0 && st.n >= 2) lead = `${st.n} losses in a row today (${money(ctx, sum(today))}). Step away for a bit before the next one.${left != null ? ` You have ${plain(ctx, left)} of loss left today.` : ''}`;
      else if (!today.length) lead = `No closed trades yet today.${s.n ? ` Your last ${plural(s.n, s.kind > 0 ? 'trade was a win' : 'trade was a loss', s.kind > 0 ? 'trades were wins' : 'trades were losses')}.` : ''}`;
      else lead = `Today: ${plural(today.length, 'trade')}, ${money(ctx, sum(today))}.${st.n >= 2 ? ` ${st.n} ${st.kind > 0 ? 'wins' : 'losses'} in a row.` : ''}`;
      return { mood: st.kind < 0 && st.n >= 2 ? 'alert' : 'idle', lead,
        stats: [{ label: 'Today', value: money(ctx, sum(today)), tone: tone(sum(today)) }, { label: 'Current streak', value: s.n ? `${s.n} ${s.kind > 0 ? 'win' : 'loss'}${s.n === 1 ? '' : s.kind > 0 ? 's' : 'es'}` : '—', tone: s.kind > 0 ? 'profit' : s.kind < 0 ? 'loss' : 'muted' }, ...(left != null ? [{ label: 'Loss left today', value: plain(ctx, left), tone: 'warn' }] : [])],
        source: 'From today’s trades and risk guards' };
    },
  },
  {
    id: 'week-compare',
    keywords: ['last week', 'previous week', 'compare', 'compared', 'vs last week', 'versus last week', 'better than last week', 'week on week'],
    phrasings: ['how does this week compare to last week', 'am i doing better than last week', 'this week vs last week'],
    run(ctx) {
      const start = startOfDisplayWeek(ctx.now || new Date());
      const prev = new Date(start); prev.setDate(prev.getDate() - 7);
      const all = closed(ctx), inWeek = (a, b) => all.filter(t => dateOf(t) >= ymd(a) && dateOf(t) < ymd(b));
      const end = new Date(start); end.setDate(end.getDate() + 7);
      const cur = inWeek(start, end), old = inWeek(prev, start);
      const tag = list => list.reduce((n, t) => n + (Array.isArray(t.mistakes) ? t.mistakes.length : 0), 0);
      const a = statOf(cur), b = statOf(old), ma = tag(cur), mb = tag(old);
      if (!a.n && !b.n) return { mood: 'calm', lead: 'No closed trades this week or last week yet.', source: 'From Trade Logs' };
      const better = a.net > b.net;
      return { mood: better ? 'win' : 'idle', lead: `This week ${money(ctx, a.net)} from ${plural(a.n, 'trade')} vs ${money(ctx, b.net)} from ${plural(b.n, 'trade')} last week.${ma !== mb ? ` ${Math.abs(ma - mb)} ${ma < mb ? 'fewer' : 'more'} mistake ${Math.abs(ma - mb) === 1 ? 'tag' : 'tags'}.` : ''}`,
        stats: [{ label: 'This week', value: `${money(ctx, a.net)} · ${a.rate}%`, tone: tone(a.net) }, { label: 'Last week', value: `${money(ctx, b.net)} · ${b.rate}%`, tone: tone(b.net) }, { label: 'Trades', value: `${a.n} vs ${b.n}` }, { label: 'Mistakes', value: `${ma} vs ${mb}`, tone: ma <= mb ? 'profit' : 'warn' }],
        source: 'From Trade Logs · this week vs last week' };
    },
  },
  {
    id: 'best-worst',
    keywords: ['best pair', 'worst pair', 'best day', 'worst day', 'best model', 'worst model', 'best entry', 'best setup', 'worst setup', 'my edge', 'where do i make money', 'what works best', 'best instrument', 'best asset'],
    phrasings: ['whats my best pair and day', 'which entry model works best', 'where is my edge', 'what is my worst pair'],
    run(ctx) {
      const all = closed(ctx);
      if (all.length < 5) return { mood: 'calm', lead: 'I need at least 5 closed trades to find your best and worst.', source: 'From Trade Logs' };
      const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      const pairs = groupBy(all, t => String(t.asset || '').toUpperCase()).sort((x, y) => y.net - x.net);
      const dayRows = groupBy(all, t => { const [y, m, d] = String(t.date || '').split('-').map(Number); return y ? days[new Date(y, m - 1, d).getDay()] : ''; }).sort((x, y) => y.net - x.net);
      const models = groupBy(all, t => t.entryType || t.model || '').filter(r => r.n >= 2).sort((x, y) => y.net - x.net);
      const items = [];
      if (pairs.length) items.push({ text: `Best pair: ${pairs[0].key}`, sub: `${money(ctx, pairs[0].net)} · ${pairs[0].wins} of ${pairs[0].n} won`, tone: 'profit' });
      if (pairs.length > 1 && pairs[pairs.length - 1].net < pairs[0].net) items.push({ text: `Worst pair: ${pairs[pairs.length - 1].key}`, sub: `${money(ctx, pairs[pairs.length - 1].net)} · ${pairs[pairs.length - 1].wins} of ${pairs[pairs.length - 1].n} won`, tone: 'loss' });
      if (dayRows.length) items.push({ text: `Best day: ${dayRows[0].key}`, sub: `${dayRows[0].wins} of ${dayRows[0].n} won · ${money(ctx, dayRows[0].net)}`, tone: 'profit' });
      if (models.length) items.push({ text: `Best entry model: ${models[0].key}`, sub: `${money(ctx, models[0].net)} · ${models[0].rate}% wins`, tone: 'accent' });
      return { mood: 'idle', lead: `From ${plural(all.length, 'closed trade')}, here’s where you make and lose money.`, items, source: 'From Trade Logs' };
    },
  },
  {
    id: 'wrap-up',
    keywords: ['wrap up', 'wrap my day', 'end of day', 'end my day', 'day summary', 'summary of today', 'today summary', 'how did today go', 'recap today', 'my day'],
    phrasings: ['wrap up my day', 'how did today go', 'give me a summary of today'],
    run(ctx) {
      const today = todayISO(ctx), trades = closed(ctx).filter(t => dateOf(t) === today);
      const marked = (ctx.markups || []).filter(m => String(m.date || '').slice(0, 10) === today);
      const fromPlan = trades.filter(t => t.premarketMarkupId).length;
      const tags = trades.flatMap(t => Array.isArray(t.mistakes) ? t.mistakes : []);
      const counts = tags.reduce((m, tag) => m.set(tag, (m.get(tag) || 0) + 1), new Map());
      let routine = null; try { routine = ctx.routineStatus?.(); } catch { routine = null; }
      return { mood: sum(trades) >= 0 ? 'win' : 'calm', lead: trades.length ? `Today: ${plural(trades.length, 'trade')}, ${money(ctx, sum(trades))}.` : 'No closed trades today.',
        stats: [{ label: 'Trades', value: `${trades.length} · ${money(ctx, sum(trades))}`, tone: tone(sum(trades)) }, { label: 'From a markup', value: `${fromPlan} of ${trades.length}` }, { label: 'Markups', value: String(marked.length) }, { label: 'Mistakes', value: counts.size ? [...counts].map(([k, n]) => `${k}${n > 1 ? ` ×${n}` : ''}`).join(', ') : 'None', tone: counts.size ? 'warn' : 'profit' }, ...(routine?.total ? [{ label: 'Start Day', value: `${routine.ticked} of ${routine.total}` }] : [])],
        source: 'From Trade Logs, Markups and Routine · today', actions: trades.length ? [{ label: 'Review today', open: 'reviews' }] : [] };
    },
  },
  {
    id: 'day-recap',
    keywords: ['what did i do', 'on monday', 'on tuesday', 'on wednesday', 'on thursday', 'on friday', 'yesterday', 'that day', 'last monday', 'last tuesday', 'last wednesday', 'last thursday', 'last friday'],
    phrasings: ['what did i do on monday', 'how did yesterday go', 'what happened yesterday'],
    run(ctx) {
      const q = String(ctx.question || '').toLowerCase(), now = ctx.now || new Date();
      const names = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
      let day = null;
      if (/yesterday/.test(q)) day = new Date(now.getTime() - DAY);
      const wd = names.findIndex(n => q.includes(n));
      if (!day && wd >= 0) { day = new Date(now); do { day = new Date(day.getTime() - DAY); } while (day.getDay() !== wd); }
      const iso = q.match(/(\d{4})-(\d{2})-(\d{2})/); if (!day && iso) day = new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
      if (!day) return { mood: 'calm', lead: 'Which day? Try “yesterday” or “on Monday”.', source: 'From Calendar' };
      const key = ymd(day), trades = closed(ctx).filter(t => dateOf(t) === key), marked = (ctx.markups || []).filter(m => String(m.date || '').slice(0, 10) === key);
      const label = day.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' });
      const sessions = [...new Set(trades.map(t => SESSION_LABEL[sessionOfTrade(t)] || sessionOfTrade(t)).filter(Boolean))];
      return { mood: 'idle', lead: trades.length || marked.length ? `${label}: ${plural(trades.length, 'trade')}, ${money(ctx, sum(trades))}${sessions.length ? ` (${sessions.join(', ')})` : ''}. ${plural(marked.length, 'markup')}.` : `Nothing in your journal on ${label}.`,
        items: trades.slice(0, 6).map(t => ({ text: tradeName(t), sub: `${t.time || ''} · ${money(ctx, pnl(t))}`.replace(/^ · /, ''), tone: tone(pnl(t)) })), source: 'From Trade Logs and Markups', actions: [{ label: 'Open Calendar', open: 'calendar' }] };
    },
  },
  {
    id: 'open-markups',
    keywords: ['markups waiting', 'markups still', 'open markups', 'untraded markups', 'pending markups', 'markups not traded', 'still waiting', 'waiting markups', 'active markups', 'markups left'],
    phrasings: ['which markups are still waiting', 'what markups havent i traded', 'do i have open markups'],
    run(ctx) {
      const since = ymd(new Date((ctx.now || new Date()).getTime() - 2 * DAY));
      const used = new Set((ctx.trades || []).map(t => t.premarketMarkupId).filter(Boolean));
      const waiting = (ctx.markups || []).filter(m => String(m.date || '').slice(0, 10) >= since && !used.has(m.id) && !/invalid|cancel|missed|done/i.test(String(m.status || m.outcome || '')));
      if (!waiting.length) return { mood: 'idle', lead: 'No markups waiting from the last 2 days.', source: 'From Markups', actions: [{ label: 'New markup', open: 'markups' }] };
      return { mood: 'idle', lead: `${plural(waiting.length, 'markup')} from the last 2 days ${waiting.length === 1 ? 'hasn’t' : 'haven’t'} been traded yet.`,
        items: waiting.slice(0, 6).map(m => ({ text: `${m.instrument || m.market || 'Markup'}${m.bias ? ` · ${m.bias}` : ''}`, sub: [m.levels || m.zone, String(m.date || '').slice(0, 10)].filter(Boolean).join(' · '), tone: 'accent', open: 'markups' })), source: 'From Markups' };
    },
  },
];
