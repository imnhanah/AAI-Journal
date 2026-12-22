-- Undo supabase/aai_owner_migration.sql (AAI Owner tools). Review before running.
begin;
drop policy if exists aai_announcements_owner_update on public.aai_announcements;
drop policy if exists aai_announcements_owner_insert on public.aai_announcements;
drop policy if exists aai_announcements_read on public.aai_announcements;
drop table if exists public.aai_announcements;
drop function if exists public.aai_top_topics(integer);
drop function if exists public.aai_member_activity();
drop function if exists public.aai_log_use(text);
drop table if exists public.aai_usage;
commit;
