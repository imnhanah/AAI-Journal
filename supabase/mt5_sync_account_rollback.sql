-- Undo mt5_sync_account.sql. Unattached keys are removed first (workspace_id becomes required again).
begin;
drop function if exists public.mt5_sync_attach_link(uuid, uuid, uuid);
drop function if exists public.mt5_sync_create_pending_link();
delete from public.mt5_sync_links where workspace_id is null;
alter table public.mt5_sync_links alter column workspace_id set not null;
alter table public.mt5_sync_links
  drop column if exists account_login, drop column if exists account_server, drop column if exists account_currency,
  drop column if exists account_balance, drop column if exists account_equity, drop column if exists account_deposits,
  drop column if exists account_withdrawals, drop column if exists account_first_deposit_at, drop column if exists account_at;
commit;
