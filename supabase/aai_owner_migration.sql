-- AAI Owner tools: member activity, question counts and AAI announcements.
-- Review first. Apply AFTER supabase/aai_coach_migration.sql (it uses aai_questions from that file).
-- Nothing here is run by AAI or the app. Rollback: supabase/aai_owner_rollback.sql
--
-- Privacy:
--  * Members can only add to their own usage counts (topic + day, never the words they typed).
--  * Only an Owner (public.tj_is_current_owner()) can read member activity, counts or inactive announcements.
--  * Members read active announcements only.

begin;

-- 1. How members use AAI: one row per member, per day, per topic (e.g. 'week', 'challenge', 'guide', 'unanswered').
create table if not exists public.aai_usage (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  day date not null default current_date,
  topic text not null check (topic ~ '^[a-z0-9-]{1,40}$'),
  uses integer not null default 1 check (uses > 0),
  primary key (user_id, day, topic)
);
alter table public.aai_usage enable row level security;
-- No direct reads or writes from the app: members count through aai_log_use(), Owners read through the functions below.
revoke all on public.aai_usage from anon, authenticated;

create or replace function public.aai_log_use(p_topic text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then return; end if;
  if p_topic is null or p_topic !~ '^[a-z0-9-]{1,40}$' then return; end if;
  insert into public.aai_usage (user_id, day, topic, uses)
  values (auth.uid(), current_date, p_topic, 1)
  on conflict (user_id, day, topic) do update set uses = public.aai_usage.uses + 1;
end;
$$;
revoke all on function public.aai_log_use(text) from public, anon;
grant execute on function public.aai_log_use(text) to authenticated;

-- 2. Owners only: every member's last sign-in, last trade and AAI use.
create or replace function public.aai_member_activity()
returns table (user_id uuid, name text, email text, last_sign_in_at timestamptz, last_trade_at timestamptz, aai_last_used date, aai_today boolean)
language plpgsql
stable
security definer
set search_path = public, auth
as $$
begin
  if not public.tj_is_current_owner() then
    raise exception 'Owners only' using errcode = '42501';
  end if;
  return query
    select u.id,
           coalesce(nullif(trim(p.display_name), ''), nullif(trim(u.raw_user_meta_data ->> 'display_name'), ''), nullif(trim(u.raw_user_meta_data ->> 'full_name'), ''), split_part(u.email, '@', 1))::text,
           u.email::text,
           u.last_sign_in_at,
           (select max(t.created_at) from public.trades t where t.user_id = u.id),
           (select max(a.day) from public.aai_usage a where a.user_id = u.id),
           exists (select 1 from public.aai_usage a where a.user_id = u.id and a.day = current_date)
      from auth.users u
      left join public.profiles p on p.id = u.id
     where u.deleted_at is null
     order by u.last_sign_in_at desc nulls last;
end;
$$;
revoke all on function public.aai_member_activity() from public, anon;
grant execute on function public.aai_member_activity() to authenticated;

-- 3. Owners only: what members ask most (topics, not their words), over the last p_days days.
create or replace function public.aai_top_topics(p_days integer default 30)
returns table (topic text, uses bigint, members bigint)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.tj_is_current_owner() then
    raise exception 'Owners only' using errcode = '42501';
  end if;
  return query
    select a.topic, sum(a.uses)::bigint, count(distinct a.user_id)::bigint
      from public.aai_usage a
     where a.day >= current_date - greatest(1, least(coalesce(p_days, 30), 365))
     group by a.topic
     order by 2 desc
     limit 20;
end;
$$;
revoke all on function public.aai_top_topics(integer) from public, anon;
grant execute on function public.aai_top_topics(integer) to authenticated;

-- 4. AAI announcements: an Owner writes one; every member sees it once in AAI's greeting bubble.
create table if not exists public.aai_announcements (
  id uuid primary key default gen_random_uuid(),
  body text not null check (char_length(trim(body)) between 1 and 240),
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  author_name text,
  created_at timestamptz not null default now(),
  active boolean not null default true
);
alter table public.aai_announcements enable row level security;
revoke all on public.aai_announcements from anon;
grant select, insert, update on public.aai_announcements to authenticated;

drop policy if exists aai_announcements_read on public.aai_announcements;
create policy aai_announcements_read on public.aai_announcements
  for select to authenticated
  using (active or public.tj_is_current_owner());

drop policy if exists aai_announcements_owner_insert on public.aai_announcements;
create policy aai_announcements_owner_insert on public.aai_announcements
  for insert to authenticated
  with check (public.tj_is_current_owner() and created_by = auth.uid());

-- Owners "remove" an announcement by switching it off (kept for the record).
drop policy if exists aai_announcements_owner_update on public.aai_announcements;
create policy aai_announcements_owner_update on public.aai_announcements
  for update to authenticated
  using (public.tj_is_current_owner())
  with check (public.tj_is_current_owner());

commit;
