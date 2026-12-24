-- MT5 trade panel rules (EA 1.12).
-- The journal app works out each linked account's trading rules (challenge level risk and target,
-- daily and monthly loss limits, lock reason) and saves them on its sync link. The mt5-sync edge
-- function returns them to the EA, whose trade panel sizes and blocks trades with them.
-- Only the link's owner can save rules, and only small JSON. Run before deploying mt5-sync.
alter table public.mt5_sync_links add column if not exists ea_rules jsonb;
alter table public.mt5_sync_links add column if not exists ea_rules_at timestamptz;

create or replace function public.mt5_sync_set_rules(p_link uuid, p_rules jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  if p_rules is null or jsonb_typeof(p_rules) <> 'object' or octet_length(p_rules::text) > 4000 then
    raise exception 'Rules not valid' using errcode = '22023';
  end if;
  update public.mt5_sync_links set ea_rules = p_rules, ea_rules_at = now()
   where id = p_link and user_id = auth.uid() and revoked_at is null;
end $$;

revoke all on function public.mt5_sync_set_rules(uuid, jsonb) from public, anon;
grant execute on function public.mt5_sync_set_rules(uuid, jsonb) to authenticated;
