// mt5-sync: receives small messages from the AAI Sync EA in MetaTrader 5.
// Deploy with JWT verification OFF (the EA has no Supabase login); the sync key is the credential.
// Replies to ping and position also carry the trade panel's rules (EA 1.12).
// Messages: ping (every 2 min on weekdays from 1.12, 15 min before), position (open / stop or target moved / part or full close),
// history (past closed positions, sent once when the journal asks), account (the MT5 account's number, server,
// currency, balance, equity and deposits; also inside ping). Nothing here writes trades:
// the journal app reads the inbox and saves trades through its normal broker import.
import { createClient } from 'npm:@supabase/supabase-js@2';

const MAX_BODY = 256 * 1024;
const MAX_HISTORY = 100;
const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false },
});

async function sha256(text: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

const num = (value: unknown) => { const n = Number(value); return Number.isFinite(n) ? n : null; };
const TIME = /^\d{4}[.-]\d{2}[.-]\d{2} \d{2}:\d{2}(:\d{2})?$/;

// Keep only the fields the journal uses, with strict limits.
function cleanPosition(raw: any) {
  if (!raw || typeof raw !== 'object') return null;
  const ticket = String(raw.ticket ?? '');
  const symbol = String(raw.symbol ?? '').trim();
  const side = String(raw.side ?? '').toUpperCase();
  if (!/^[0-9]{1,20}$/.test(ticket) || !/^[A-Za-z0-9._#+-]{1,32}$/.test(symbol) || !['BUY', 'SELL'].includes(side)) return null;
  if (!TIME.test(String(raw.open_time ?? ''))) return null;
  const closes = Array.isArray(raw.closes) ? raw.closes.slice(0, 50).map((c: any) => ({
    t: TIME.test(String(c?.t ?? '')) ? String(c.t) : null,
    v: num(c?.v), p: num(c?.p), profit: num(c?.profit), commission: num(c?.commission), swap: num(c?.swap),
  })).filter((c: any) => c.t && c.v !== null && c.p !== null) : [];
  const state = {
    ticket, symbol, side, open_time: String(raw.open_time), open_price: num(raw.open_price), volume: num(raw.volume),
    sl0: num(raw.sl0), tp0: num(raw.tp0), sl: num(raw.sl), tp: num(raw.tp),
    commission_in: num(raw.commission_in), closes, closed: raw.closed === true,
  };
  if (state.open_price === null || state.volume === null) return null;
  return state;
}

// The trade panel's rules for this link, as the journal app last saved them (EA 1.12).
// Only flat numbers, booleans and short strings are passed on, so the EA's small reader can handle them.
function rulesFor(link: any) {
  const raw = link?.ea_rules;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw).slice(0, 40)) {
    if (!/^[a-z_]{1,24}$/.test(k)) continue;
    if (typeof v === 'number' && Number.isFinite(v)) out[k] = v;
    else if (typeof v === 'boolean') out[k] = v;
    else if (typeof v === 'string') out[k] = v.replace(/["\\\n\r]/g, ' ').slice(0, 120);
    else if (v === null) out[k] = null;
  }
  if (link.ea_rules_at) out.saved = String(link.ea_rules_at).slice(0, 19).replace('T', ' ');
  return out;
}

// The MT5 account itself, for the journal's starting and current balance. Money is kept to 2 decimals.
function cleanAccount(raw: any) {
  if (!raw || typeof raw !== 'object') return null;
  const login = String(raw.login ?? '').trim();
  const server = String(raw.server ?? '').trim().slice(0, 64);
  const currency = String(raw.currency ?? '').trim().toUpperCase();
  const balance = num(raw.balance), equity = num(raw.equity);
  const deposits = num(raw.deposits) ?? 0, withdrawals = num(raw.withdrawals) ?? 0;
  if (!/^[0-9]{1,20}$/.test(login) || !/^[A-Z]{3,4}$/.test(currency) || balance === null) return null;
  const first = TIME.test(String(raw.first_deposit ?? '')) ? String(raw.first_deposit).replace(/\./g, '-').replace(' ', 'T') + 'Z' : null;
  const money = (n: number | null) => n === null ? null : Math.round(n * 100) / 100;
  return {
    account_login: login, account_server: server || null, account_currency: currency,
    account_balance: money(balance), account_equity: money(equity), account_deposits: money(Math.max(0, deposits)),
    account_withdrawals: money(Math.max(0, withdrawals)), account_first_deposit_at: first,
  };
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json(405, { ok: false });
  const length = Number(req.headers.get('content-length') || 0);
  if (length > MAX_BODY) return json(413, { ok: false, error: 'too large' });
  let body: any;
  try { const text = await req.text(); if (text.length > MAX_BODY) return json(413, { ok: false }); body = JSON.parse(text); }
  catch { return json(400, { ok: false, error: 'bad json' }); }

  const key = String(body?.key ?? '');
  if (!/^aai_live_[0-9a-f]{48}$/.test(key)) return json(401, { ok: false, error: 'bad key' });
  const keyHash = await sha256(key);
  const readLink = (columns: string) => admin.from('mt5_sync_links').select(columns).eq('key_hash', keyHash).maybeSingle();
  // ea_rules arrives with mt5_sync_rules.sql; before that column exists the sync works as before, without rules.
  const withRules: any = await readLink('id,user_id,workspace_id,balance_id,history_done,revoked_at,ea_rules,ea_rules_at');
  const link: any = withRules.error ? (await readLink('id,user_id,workspace_id,balance_id,history_done,revoked_at') as any).data : withRules.data;
  if (!link || link.revoked_at) return json(401, { ok: false, error: 'key not active' });
  // Owners always; members only while an Owner has Live sync switched on for them.
  const { data: allowed } = await admin.rpc('tj_live_sync_allowed_for', { who: link.user_id });
  if (allowed !== true) return json(403, { ok: false, error: 'live sync off' });

  const now = new Date().toISOString();
  const kind = String(body?.kind ?? '');
  const base = { link_id: link.id, user_id: link.user_id, workspace_id: link.workspace_id, balance_id: link.balance_id };
  // A key made while creating a new account waits here until the account exists (then the journal attaches it).
  const pending = !link.workspace_id;

  if (kind === 'ping' || kind === 'account') {
    const account = cleanAccount(body?.account);
    await admin.from('mt5_sync_links').update({ last_ping_at: now, ...(account ? { ...account, account_at: now } : {}) }).eq('id', link.id);
    if (pending) return json(200, { ok: true, history: false, pending: true });
    return json(200, { ok: true, history: kind === 'ping' && !link.history_done, rules: rulesFor(link) });
  }
  // Trades wait (the EA keeps them and retries) until the key is attached to an account.
  if (pending) return json(409, { ok: false, error: 'pending', pending: true });

  if (kind === 'position') {
    const state = cleanPosition(body?.position);
    if (!state) return json(422, { ok: false, error: 'bad position' });
    const { error } = await admin.from('mt5_sync_inbox').upsert({
      ...base, ticket: state.ticket, state, closed: state.closed, history: false, updated_at: now,
    }, { onConflict: 'link_id,ticket' });
    if (error) return json(500, { ok: false });
    await admin.from('mt5_sync_links').update({ last_trade_at: now, last_ping_at: now }).eq('id', link.id);
    return json(200, { ok: true, rules: rulesFor(link) });
  }

  if (kind === 'history') {
    if (link.history_done) return json(200, { ok: true, history: false });
    const list = (Array.isArray(body?.positions) ? body.positions.slice(0, MAX_HISTORY) : [])
      .map(cleanPosition).filter((state: any) => state && state.closed);
    if (list.length) {
      // Keep any existing inbox row until the conditional update below.
      const { error } = await admin.from('mt5_sync_inbox').upsert(list.map((state: any) => ({
        ...base, ticket: state.ticket, state, closed: true, history: true, updated_at: now,
      })), { onConflict: 'link_id,ticket', ignoreDuplicates: true });
      if (error) return json(500, { ok: false });
      // A live message still saying "open" for a trade that history shows closed (it closed while MT5
      // or the EA was off) is updated with the close, so the journal closes the running trade.
      const { data: stale, error: staleError } = await admin.from('mt5_sync_inbox').select('ticket')
        .eq('link_id', link.id).eq('history', false).eq('closed', false).in('ticket', list.map((state: any) => state.ticket));
      if (staleError) return json(500, { ok: false });
      for (const row of stale ?? []) {
        const state = list.find((item: any) => item.ticket === row.ticket);
        if (!state) continue;
        const { error: updateError } = await admin.from('mt5_sync_inbox').update({ state, closed: true, updated_at: now })
          .eq('link_id', link.id).eq('ticket', row.ticket).eq('history', false).eq('closed', false);
        if (updateError) return json(500, { ok: false });
      }
    }
    if (body?.done === true) {
      const { error } = await admin.from('mt5_sync_links').update({ history_done: true, last_ping_at: now }).eq('id', link.id);
      if (error) return json(500, { ok: false });
    }
    return json(200, { ok: true, received: list.length });
  }

  return json(400, { ok: false, error: 'unknown kind' });
});
