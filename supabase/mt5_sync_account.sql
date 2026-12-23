-- Live sync, part 2: the EA reports the MT5 account (number, server, currency, balance, equity, deposits),
-- and a key can be made before the journal account exists (new-account flow), then attached on Create.
-- Run once after mt5_sync_migration.sql. Rollback: mt5_sync_account_rollback.sql.
begin;

alter table public.mt5_sync_links alter column workspace_id drop not null;
alter table public.mt5_sync_links add column if not exists account_login text;
alter table public.mt5_sync_links add column if not exists account_server text;
alter table public.mt5_sync_links add column if not exists account_currency text;
alter table public.mt5_sync_links add column if not exists account_balance numeric(18,2);
alter table public.mt5_sync_links add column if not exists account_equity numeric(18,2);
alter table public.mt5_sync_links add column if not exists account_deposits numeric(18,2);
alter table public.mt5_sync_links add column if not exists account_withdrawals numeric(18,2);
alter table public.mt5_sync_links add column if not exists account_first_deposit_at timestamptz;
alter table public.mt5_sync_links add column if not exists account_at timestamptz;

-- A key with no journal account yet. Older unattached keys of this user are switched off.
create or replace function public.mt5_sync_create_pending_link()
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare plain text; link_id uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if not public.tj_live_sync_allowed() then raise exception 'Live sync is not on for this account' using errcode = '42501'; end if;
  update public.mt5_sync_links set revoked_at = now()
   where user_id = auth.uid() and workspace_id is null and revoked_at is null;
  plain := 'aai_live_' || encode(extensions.gen_random_bytes(24), 'hex');
  insert into public.mt5_sync_links(user_id, workspace_id, balance_id, key_hash, key_hint)
  values (auth.uid(), null, null, encode(extensions.digest(plain, 'sha256'), 'hex'), right(plain, 4))
  returning id into link_id;
  return jsonb_build_object('id', link_id, 'key', plain, 'hint', right(plain, 4));
end $$;

-- Attach a waiting key to the account that was just created. Other active keys for the same account are switched off.
create or replace function public.mt5_sync_attach_link(p_link uuid, p_workspace uuid, p_balance uuid default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if not exists (select 1 from public.accounts a where a.id = p_workspace and a.user_id = auth.uid()) then
    raise exception 'Account not found' using errcode = '42501';
  end if;
  if p_balance is not null and not exists (
    select 1 from public.workspace_balances b where b.id = p_balance and b.workspace_id = p_workspace and b.user_id = auth.uid()) then
    raise exception 'Trading account not found' using errcode = '42501';
  end if;
  if not exists (select 1 from public.mt5_sync_links l where l.id = p_link and l.user_id = auth.uid() and l.revoked_at is null and l.workspace_id is null) then
    raise exception 'Sync key not found' using errcode = '42501';
  end if;
  update public.mt5_sync_links set revoked_at = now()
   where user_id = auth.uid() and workspace_id = p_workspace and balance_id is not distinct from p_balance and revoked_at is null;
  update public.mt5_sync_links set workspace_id = p_workspace, balance_id = p_balance where id = p_link;
end $$;

revoke all on function public.mt5_sync_create_pending_link() from public, anon;
revoke all on function public.mt5_sync_attach_link(uuid, uuid, uuid) from public, anon;
grant execute on function public.mt5_sync_create_pending_link() to authenticated;
grant execute on function public.mt5_sync_attach_link(uuid, uuid, uuid) to authenticated;

-- Members read these nine fields on their own links (row rules unchanged). key_hash stays private.
grant select (account_login, account_server, account_currency, account_balance, account_equity, account_deposits, account_withdrawals, account_first_deposit_at, account_at) on public.mt5_sync_links to authenticated;

commit;
