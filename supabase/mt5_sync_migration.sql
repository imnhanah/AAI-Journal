-- MT5 live sync (Codex applies this; Claude does not run it).
-- The AAI Sync EA posts small position snapshots to the mt5-sync Edge Function, which keeps them
-- in a tiny inbox. The journal app reads the inbox and saves closed trades through the existing
-- broker import (tj_commit_broker_import), then deletes those inbox rows. Nothing piles up.
-- Keys: the plain key is shown once; only its SHA-256 hash is stored.
-- Access: Owners always; members only with tj_member_access.live_sync_allowed (off by default).

begin;

create table if not exists public.mt5_sync_links (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  workspace_id uuid not null references public.accounts(id) on delete cascade,
  balance_id uuid references public.workspace_balances(id) on delete cascade,
  key_hash text not null unique,
  key_hint text not null,
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  last_ping_at timestamptz,
  last_trade_at timestamptz,
  history_done boolean not null default false
);
create index if not exists mt5_sync_links_owner on public.mt5_sync_links(user_id, workspace_id);

create table if not exists public.mt5_sync_inbox (
  link_id uuid not null references public.mt5_sync_links(id) on delete cascade,
  ticket text not null check (ticket ~ '^[0-9]{1,20}$'),
  user_id uuid not null references auth.users(id) on delete cascade,
  workspace_id uuid not null references public.accounts(id) on delete cascade,
  balance_id uuid,
  state jsonb not null check (pg_column_size(state) < 8192),
  closed boolean not null default false,
  history boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (link_id, ticket)
);
create index if not exists mt5_sync_inbox_owner on public.mt5_sync_inbox(user_id, workspace_id);

alter table public.mt5_sync_links enable row level security;
alter table public.mt5_sync_inbox enable row level security;

-- Members read their own links (never the hash) and their own inbox; they may delete inbox rows
-- once saved. All writes to links go through the two functions below; inbox writes come only from
-- the Edge Function (service role).
drop policy if exists mt5_links_read on public.mt5_sync_links;
create policy mt5_links_read on public.mt5_sync_links for select to authenticated using (user_id = auth.uid());
drop policy if exists mt5_inbox_read on public.mt5_sync_inbox;
create policy mt5_inbox_read on public.mt5_sync_inbox for select to authenticated using (user_id = auth.uid());
drop policy if exists mt5_inbox_delete on public.mt5_sync_inbox;
create policy mt5_inbox_delete on public.mt5_sync_inbox for delete to authenticated using (user_id = auth.uid());

revoke all on public.mt5_sync_links from anon, authenticated;
revoke all on public.mt5_sync_inbox from anon, authenticated;
grant select (id, user_id, workspace_id, balance_id, key_hint, created_at, revoked_at, last_ping_at, last_trade_at, history_done)
  on public.mt5_sync_links to authenticated;
grant select, delete on public.mt5_sync_inbox to authenticated;

-- Who may use Live sync: Owners always; members only when an Owner switches it on (off by default).
alter table public.tj_member_access add column if not exists live_sync_allowed boolean not null default false;

create or replace function public.tj_live_sync_allowed_for(who uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select m.membership = 'owner' from public.tj_memberships m where m.user_id = who), false)
      or coalesce((select a.live_sync_allowed and a.status = 'active' from public.tj_member_access a where a.user_id = who), false);
$$;
create or replace function public.tj_live_sync_allowed()
returns boolean language sql stable security definer set search_path = public as $$
  select public.tj_live_sync_allowed_for(auth.uid());
$$;
revoke all on function public.tj_live_sync_allowed_for(uuid) from public, anon, authenticated;
grant execute on function public.tj_live_sync_allowed_for(uuid) to service_role;
revoke all on function public.tj_live_sync_allowed() from public, anon;
grant execute on function public.tj_live_sync_allowed() to authenticated;

-- Make a key for one trading account. Revokes any earlier key for the same account.
-- Returns the plain key once; it is never stored.
create or replace function public.mt5_sync_create_link(p_workspace uuid, p_balance uuid default null)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare plain text; link_id uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if not public.tj_live_sync_allowed() then raise exception 'Live sync is not on for this account' using errcode = '42501'; end if;
  if not exists (select 1 from public.accounts a where a.id = p_workspace and a.user_id = auth.uid()) then
    raise exception 'Account not found' using errcode = '42501';
  end if;
  if p_balance is not null and not exists (
    select 1 from public.workspace_balances b where b.id = p_balance and b.workspace_id = p_workspace and b.user_id = auth.uid()) then
    raise exception 'Trading account not found' using errcode = '42501';
  end if;
  update public.mt5_sync_links set revoked_at = now()
   where user_id = auth.uid() and workspace_id = p_workspace and balance_id is not distinct from p_balance and revoked_at is null;
  plain := 'aai_live_' || encode(extensions.gen_random_bytes(24), 'hex');
  insert into public.mt5_sync_links(user_id, workspace_id, balance_id, key_hash, key_hint)
  values (auth.uid(), p_workspace, p_balance, encode(extensions.digest(plain, 'sha256'), 'hex'), right(plain, 4))
  returning id into link_id;
  return jsonb_build_object('id', link_id, 'key', plain, 'hint', right(plain, 4));
end $$;

create or replace function public.mt5_sync_revoke_link(p_link uuid)
returns void language sql security definer set search_path = public as $$
  update public.mt5_sync_links set revoked_at = now() where id = p_link and user_id = auth.uid() and revoked_at is null;
  delete from public.mt5_sync_inbox where link_id = p_link and user_id = auth.uid();
$$;

revoke all on function public.mt5_sync_create_link(uuid, uuid) from public, anon;
revoke all on function public.mt5_sync_revoke_link(uuid) from public, anon;
grant execute on function public.mt5_sync_create_link(uuid, uuid) to authenticated;
grant execute on function public.mt5_sync_revoke_link(uuid) to authenticated;

commit;
