-- Notifications cloud sync (read / cleared / shown / on-off for app alerts), client contract v1.
-- Mirrors user_notices_install.sql. CANDIDATE: staging first; production
-- requires a separately approved backup/checkpoint and rollout authorization.
-- No browser data is uploaded by this migration. No existing table is rewritten.
begin;
set local lock_timeout = '5s';
set local statement_timeout = '30s';

do $$
begin
  if to_regprocedure('auth.uid()') is null then
    raise exception 'Notifications install requires Supabase auth.uid().';
  end if;
  if to_regprocedure('tj_office.write_allowed(uuid,text)') is null
     and to_regprocedure('public.tj_can_write_cloud()') is null then
    raise exception 'Notifications install requires the existing membership cloud-write guard.';
  end if;
  if to_regclass('public.user_notices') is not null then
    raise exception 'user_notices already exists: inspect the read-only verifier before installing; do not replace existing data.';
  end if;
end;
$$;

create table public.user_notices (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{"version":1,"items":[],"seen":[],"cleared":{},"on":true,"onAt":0}'::jsonb,
  revision bigint not null default 0,
  updated_at timestamptz not null default clock_timestamp(),
  constraint user_notices_revision_nonnegative check (revision >= 0),
  constraint user_notices_document_shape check (
    jsonb_typeof(data) = 'object' and jsonb_typeof(data -> 'items') is not distinct from 'array'
  ),
  constraint user_notices_document_size check (octet_length(data::text) <= 131072)
);
comment on table public.user_notices is 'Notifications cloud sync v1: owner reads; revisioned RPC-only writes; 128 KiB JSON text limit.';

create schema if not exists tj_write_control;
-- Existing private schema permissions and functions are left unchanged.
create function tj_write_control.tj_user_notices_touch_updated_at()
returns trigger language plpgsql set search_path = pg_catalog as $$
begin new.updated_at := clock_timestamp(); return new; end;
$$;
revoke all on function tj_write_control.tj_user_notices_touch_updated_at() from public, anon, authenticated;
create trigger tj_user_notices_updated_at before update on public.user_notices
for each row execute function tj_write_control.tj_user_notices_touch_updated_at();

alter table public.user_notices enable row level security;
create policy user_notices_select_own on public.user_notices
  for select to authenticated using (user_id = (select auth.uid()));
revoke all on table public.user_notices from public, anon, authenticated;
grant select on table public.user_notices to authenticated;

create function tj_write_control.tj_save_user_notices(expected_revision bigint, next_data jsonb)
returns table(outcome text, data jsonb, revision bigint, updated_at timestamptz)
language plpgsql security definer set search_path = pg_catalog, public as $$
declare requesting_user uuid := auth.uid();
begin
  if requesting_user is null then
    raise exception using errcode = '28000', message = 'Authentication is required to save notifications.';
  end if;
  if next_data is null or jsonb_typeof(next_data) <> 'object'
     or jsonb_typeof(next_data -> 'items') is distinct from 'array' then
    raise exception using errcode = '22023', message = 'Notifications data must be a JSON object containing an items array.';
  end if;
  if octet_length(next_data::text) > 131072 then
    raise exception using errcode = '22001', message = 'Notifications data exceeds the 128 KiB cloud limit; your local copy is unchanged.';
  end if;
  if expected_revision is not null and expected_revision < 0 then
    raise exception using errcode = '22023', message = 'Expected notifications revision cannot be negative.';
  end if;

  -- One atomic CAS statement. The two write branches are mutually exclusive.
  -- Concurrent first saves: unique key permits one insert. Concurrent updates:
  -- PostgreSQL rechecks revision after acquiring the row lock; only one wins.
  return query
  with inserted as (
    insert into public.user_notices as target (user_id, data, revision)
      select requesting_user, next_data, 1 where expected_revision is null
      on conflict (user_id) do nothing
      returning target.data, target.revision, target.updated_at
  ), changed as (
    update public.user_notices as target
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
    from public.user_notices g where g.user_id = requesting_user;
  if not found then
    return query select 'conflict'::text, null::jsonb, null::bigint, null::timestamptz;
  end if;
end;
$$;
revoke all on function tj_write_control.tj_save_user_notices(bigint,jsonb) from public, anon, authenticated;

create function public.tj_save_user_notices(expected_revision bigint, next_data jsonb)
returns table(outcome text, data jsonb, revision bigint, updated_at timestamptz)
language plpgsql security definer set search_path = pg_catalog, public as $$
declare allowed boolean := false;
begin
  if auth.uid() is null then
    raise exception using errcode = '28000', message = 'Authentication is required to save notifications.';
  end if;
  -- Mirror Case Study's private implementation/public membership wrapper.
  -- No unrelated feature entitlement (Finance, Trade Logs, etc.) is added.
  if to_regprocedure('tj_office.write_allowed(uuid,text)') is not null then
    execute 'select tj_office.write_allowed($1, null::text)' into allowed using auth.uid();
  elsif to_regprocedure('public.tj_can_write_cloud()') is not null then
    execute 'select public.tj_can_write_cloud()' into allowed;
  end if;
  if allowed is distinct from true then
    raise exception using errcode = '42501', message = 'Cloud saving is paused for this account; notifications stay on this device.';
  end if;
  return query select * from tj_write_control.tj_save_user_notices(expected_revision, next_data);
end;
$$;
revoke all on function public.tj_save_user_notices(bigint,jsonb) from public, anon;
grant execute on function public.tj_save_user_notices(bigint,jsonb) to authenticated;
-- No service-role RPC access is needed, including installations with defaults.
revoke all on function public.tj_save_user_notices(bigint,jsonb),
  tj_write_control.tj_save_user_notices(bigint,jsonb),
  tj_write_control.tj_user_notices_touch_updated_at() from service_role;
notify pgrst, 'reload schema';
commit;
