-- Undo mt5_sync_migration.sql (Codex). Removes the MT5 live sync tables and functions only.
begin;
drop function if exists public.mt5_sync_revoke_link(uuid);
drop function if exists public.mt5_sync_create_link(uuid, uuid);
drop function if exists public.tj_live_sync_allowed();
drop function if exists public.tj_live_sync_allowed_for(uuid);
drop table if exists public.mt5_sync_inbox;
drop table if exists public.mt5_sync_links;
alter table public.tj_member_access drop column if exists live_sync_allowed;
commit;
