-- Non-destructive disable: preserve every Goals document/revision/timestamp.
-- No CAS implementation remains callable. Reads remain owner-scoped so a
-- previously synced device can still recover its cloud copy. Saves fall back
-- to the client's missing-RPC handling. Does not alter other features/guards.
begin;
set local lock_timeout = '5s';
drop function if exists public.tj_save_user_goals(bigint,jsonb);
drop function if exists tj_write_control.tj_save_user_goals(bigint,jsonb);
-- Keep table, SELECT RLS policy, constraints and timestamp trigger intact.
notify pgrst, 'reload schema';
commit;
-- Re-enable only using a reviewed repair migration, not the initial installer:
-- its existing-table check deliberately stops accidental reinstallation.
