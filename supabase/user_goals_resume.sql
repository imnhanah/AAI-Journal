-- Resume only after the non-destructive Goals rollback. No table/row changes.
-- Verify the retained table before running. Staging first; separate approval.
begin;
set local lock_timeout = '5s';
do $$ begin
  if to_regclass('public.user_goals') is null
      or to_regprocedure('tj_write_control.tj_user_goals_touch_updated_at()') is null then
    raise exception 'Retained Goals installation missing; use the initial installer after review.';
  end if;
end; $$;
create or replace function tj_write_control.tj_save_user_goals(expected_revision bigint, next_data jsonb)
returns table(outcome text, data jsonb, revision bigint, updated_at timestamptz)
language plpgsql security definer set search_path = pg_catalog, public as $$
declare requesting_user uuid := auth.uid();
begin
  if requesting_user is null then
    raise exception using errcode = '28000', message = 'Authentication is required to save Goals.';
  end if;
  if next_data is null or jsonb_typeof(next_data) <> 'object'
     or jsonb_typeof(next_data -> 'goals') is distinct from 'array' then
    raise exception using errcode = '22023', message = 'Goals data must be a JSON object containing a goals array.';
  end if;
  if octet_length(next_data::text) > 524288 then
    raise exception using errcode = '22001', message = 'Goals data exceeds the 512 KiB cloud limit; your local copy is unchanged.';
  end if;
  if expected_revision is not null and expected_revision < 0 then
    raise exception using errcode = '22023', message = 'Expected Goals revision cannot be negative.';
  end if;

  -- One atomic CAS statement. The two write branches are mutually exclusive.
  -- Concurrent first saves: unique key permits one insert. Concurrent updates:
  -- PostgreSQL rechecks revision after acquiring the row lock; only one wins.
  return query
  with inserted as (
    insert into public.user_goals as target (user_id, data, revision)
      select requesting_user, next_data, 1 where expected_revision is null
      on conflict (user_id) do nothing
      returning target.data, target.revision, target.updated_at
  ), changed as (
    update public.user_goals as target
      set data = next_data, revision = target.revision + 1
      where expected_revision is not null and target.user_id = requesting_user
        and target.revision = expected_revision
      returning target.data, target.revision, target.updated_at
  )
  select 'saved'::text, i.data, i.revision, i.updated_at from inserted i
  union all
  select 'saved'::text, c.data, c.revision, c.updated_at from changed c;
  if found then return; end if;

  -- Deliberately a fresh statement: a same-statement fallback SELECT can miss
  -- the competing first insert's committed row under READ COMMITTED.
  return query select 'conflict'::text, g.data, g.revision, g.updated_at
    from public.user_goals g where g.user_id = requesting_user;
  if not found then
    return query select 'conflict'::text, null::jsonb, null::bigint, null::timestamptz;
  end if;
end;
$$;
revoke all on function tj_write_control.tj_save_user_goals(bigint,jsonb) from public, anon, authenticated;

create or replace function public.tj_save_user_goals(expected_revision bigint, next_data jsonb)
returns table(outcome text, data jsonb, revision bigint, updated_at timestamptz)
language plpgsql security definer set search_path = pg_catalog, public as $$
declare allowed boolean := false;
begin
  if auth.uid() is null then
    raise exception using errcode = '28000', message = 'Authentication is required to save Goals.';
  end if;
  -- Mirror Case Study's private implementation/public membership wrapper.
  -- No unrelated feature entitlement (Finance, Trade Logs, etc.) is added.
  if to_regprocedure('tj_office.write_allowed(uuid,text)') is not null then
    execute 'select tj_office.write_allowed($1, null::text)' into allowed using auth.uid();
  elsif to_regprocedure('public.tj_can_write_cloud()') is not null then
    execute 'select public.tj_can_write_cloud()' into allowed;
  end if;
  if allowed is distinct from true then
    raise exception using errcode = '42501', message = 'Cloud saving is paused for this account; Goals remain on this device.';
  end if;
  return query select * from tj_write_control.tj_save_user_goals(expected_revision, next_data);
end;
$$;
revoke all on function public.tj_save_user_goals(bigint,jsonb) from public, anon;
grant execute on function public.tj_save_user_goals(bigint,jsonb) to authenticated;
-- No service-role RPC access is needed, including installations with defaults.
revoke all on function public.tj_save_user_goals(bigint,jsonb),
  tj_write_control.tj_save_user_goals(bigint,jsonb),
  tj_write_control.tj_user_goals_touch_updated_at() from service_role;
notify pgrst, 'reload schema';
commit;
