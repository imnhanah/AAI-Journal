-- AAI coach: per-member AAI switch (Administration Center) + Teach AAI tables.
--
-- REVIEW AND APPLY MANUALLY through your normal Supabase migration process. Nothing has been run.
-- Pairs with: src/memberAccess.js, src/adminOfficeApi.js, src/AdminOffice.jsx and
-- supabase/functions/admin-office/core.js (Codex deploys the function).
--
-- What it does
--   1. tj_member_access.aai_allowed (default ON for every member, new and existing).
--      Kept outside the strict five-key features map, the same way goals_allowed is.
--   2. my_access(), tj_office.member_snapshot() and tj_office_dispatch() learn aai_allowed.
--      The three function bodies below are the LIVE definitions read on 2026-12-22 with only the
--      aai_allowed additions; the preimage check stops the script if any of them changed since.
--   3. Teach AAI tables:
--        aai_answers   read: every signed-in member      write: Owners only
--        aai_questions add: signed-in members whose AAI is on (their own question only)
--                      read / remove: Owners only
-- Rollback: supabase/aai_coach_rollback.sql
begin;
set local lock_timeout='5s';set local statement_timeout='30s';
do $$begin
  if not exists(select 1 from pg_proc where oid=to_regprocedure('public.my_access()') and md5(prosrc)='bc310a3615dbeb8bd0ed063435e96343') then raise exception 'AAI permission preimage differs: public.my_access()';end if;
  if not exists(select 1 from pg_proc where oid=to_regprocedure('tj_office.member_snapshot(uuid)') and md5(prosrc)='a2fdd3e76e1bcc9d6d32705484ec4967') then raise exception 'AAI permission preimage differs: tj_office.member_snapshot(uuid)';end if;
  if not exists(select 1 from pg_proc where oid=to_regprocedure('public.tj_office_dispatch(uuid,uuid,text,jsonb)') and md5(prosrc)='a6691a8d4b9bee13520224928df5a11e') then raise exception 'AAI permission preimage differs: public.tj_office_dispatch(uuid,uuid,text,jsonb)';end if;
  if exists(select 1 from information_schema.columns where table_schema='public' and table_name='tj_member_access' and column_name='aai_allowed') then raise exception 'AAI permission is already installed; inspect before retry';end if;
end$$;

-- 1. Per-member switch, on for everyone.
alter table public.tj_member_access add column aai_allowed boolean not null default true;

-- 2. Server functions (live bodies + aai_allowed).
CREATE OR REPLACE FUNCTION tj_office.member_snapshot(who uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
 select jsonb_build_object('user_id',u.id,'email',u.email,'plan',coalesce(m.membership,'free'),'status',x.status,
 'status_reason',x.status_reason,'deletion_at',x.deletion_at,'journal_sync',p.cloud_sync_enabled,'image_access',coalesce(g.enabled,false),
 'features',x.features,'goals_allowed',x.goals_allowed,'aai_allowed',x.aai_allowed,'multiple_accounts_allowed',x.multiple_accounts_allowed,'account_limit',x.account_limit,
 'accounts_used',tj_office.accounts_used(u.id),'revision',x.revision,
 'off_count',(case when x.goals_allowed then 0 else 1 end)+(case when x.aai_allowed then 0 else 1 end)+(select count(*) from jsonb_each(x.features) e where e.value='false')+(case when x.multiple_accounts_allowed then 0 else 1 end)+
 (case when x.account_limit is not null and tj_office.accounts_used(u.id)>x.account_limit then 1 else 0 end))
 from auth.users u join public.tj_member_access x on x.user_id=u.id join public.profiles p on p.id=u.id
 left join public.tj_memberships m on m.user_id=u.id left join tj_images.grants g on g.user_id=u.id where u.id=who
$function$;

CREATE OR REPLACE FUNCTION public.my_access()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
declare a public.tj_member_access%rowtype;
begin
 if auth.uid() is null then raise exception 'Authentication required' using errcode='42501';end if;
 select * into a from public.tj_member_access where user_id=auth.uid();
 if not found then return jsonb_build_object('available',false,'error','access_unavailable','journal_cloud_write_allowed',false,'image_upload_allowed',false,'support_email','aaicorefx@gmail.com');end if;
 return jsonb_build_object('available',true,'status',a.status,'deletion_at',a.deletion_at,'features',a.features,'goals_allowed',a.goals_allowed,'aai_allowed',a.aai_allowed,'multiple_accounts_allowed',a.multiple_accounts_allowed,
 'account_limit',a.account_limit,'accounts_used',tj_office.accounts_used(auth.uid()),'journal_cloud_write_allowed',tj_office.write_allowed(auth.uid()),
 'image_upload_allowed',a.status='active' and coalesce((select enabled from tj_images.grants where user_id=auth.uid()),false),'support_email','aaicorefx@gmail.com');
end$function$;

CREATE OR REPLACE FUNCTION public.tj_office_dispatch(actor uuid, auth_session uuid, action text, payload jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
#variable_conflict use_variable
declare req uuid;result jsonb;check_result jsonb;mutating boolean;security tj_administration.admin_security%rowtype;
 target uuid;access public.tj_member_access%rowtype;old_value jsonb;new_value jsonb;next_plan text;features jsonb;multiple boolean;lim integer;
 reason text;next_status text;mail text;note_id uuid;codes text[];code text;after_user uuid;page_count integer;rows jsonb;
begin
 -- Service-only entry point; Edge validates the bearer token before deriving actor/session.
 req:=coalesce(nullif(payload->>'request_id','')::uuid,gen_random_uuid());
 if actor is null or auth_session is null or not tj_office.is_owner_admin(actor) then
  perform tj_office.record_action(actor,req,'sec',coalesce(action,'unknown'),null,false);
  return jsonb_build_object('ok',false,'error','not_allowed');end if;
 if action='admin_change_pin' then perform pg_advisory_xact_lock(31422021);end if;
 perform pg_advisory_xact_lock(hashtextextended(actor::text,31422));
 perform 1 from tj_administration.administrators where user_id=actor for share;
 if not found then return jsonb_build_object('ok',false,'error','not_allowed');end if;
 perform 1 from tj_office.protected_owners where user_id=actor for share;
 if not found then return jsonb_build_object('ok',false,'error','not_allowed');end if;
 if not exists(select 1 from auth.sessions s where s.id=auth_session and s.user_id=actor and (s.not_after is null or s.not_after>clock_timestamp())) then
  return jsonb_build_object('ok',false,'error','session_unavailable');end if;
 if action='admin_lock' then
  delete from tj_administration.office_sessions where user_id=actor and auth_session_id=auth_session;
  perform tj_office.record_action(actor,req,'sec',action,null,true);return jsonb_build_object('ok',true);end if;
 select * into security from tj_administration.admin_security where user_id=actor for update;
 if not found then return jsonb_build_object('ok',false,'error','not_configured');end if;
 if security.locked_until>clock_timestamp() then
  perform tj_office.record_action(actor,req,'sec','locked_attempt',null,false);
  return jsonb_build_object('ok',false,'error','locked','until',security.locked_until);end if;
 if action in ('begin_unlock','admin_unlock') then
  check_result:=tj_office.check_pin(actor,payload->>'pin',req);if not (check_result->>'ok')::boolean then return check_result;end if;
  if action='begin_unlock' then return jsonb_build_object('ok',true);end if;
  if payload->'mfa_verified' is distinct from 'true'::jsonb or not exists(select 1 from auth.mfa_factors f where f.user_id=actor and f.id=(payload->>'mfa_factor_id')::uuid and exists(select 1 from tj_office.owner_authenticators a where a.user_id=actor and a.factor_id=f.id) and f.status::text='verified' and f.factor_type::text='totp') then
   return jsonb_build_object('ok',false,'error','wrong_code');end if;
  if not tj_office.consume_authenticator_proof(actor,payload->>'code_digest') then return jsonb_build_object('ok',false,'error','authenticator_code_used');end if;
  update tj_administration.admin_security set code_failed_attempts=0 where user_id=actor;
  insert into tj_administration.office_sessions(user_id,auth_session_id,expires_at,credential_revision,mfa_verified_at,mfa_factor_id)
  values(actor,auth_session,clock_timestamp()+interval '15 minutes',security.credential_revision,clock_timestamp(),(payload->>'mfa_factor_id')::uuid)
  on conflict(user_id,auth_session_id) do update set expires_at=excluded.expires_at,last_seen_at=clock_timestamp(),credential_revision=excluded.credential_revision,mfa_verified_at=excluded.mfa_verified_at,mfa_factor_id=excluded.mfa_factor_id;
  perform tj_office.record_action(actor,req,'sec',action,null,true);
  return jsonb_build_object('ok',true,'expires_at',(select expires_at from tj_administration.office_sessions where user_id=actor and auth_session_id=auth_session));
 elsif action='wrong_code' then
  update tj_administration.admin_security set code_failed_attempts=least(5,code_failed_attempts+1),locked_until=case when code_failed_attempts+1>=5 then clock_timestamp()+interval '10 minutes' else null end where user_id=actor returning * into security;
  perform tj_office.record_action(actor,req,'sec','wrong_code',null,false);
  if security.code_failed_attempts>=5 then
   delete from tj_administration.office_sessions where user_id=actor;
   perform tj_office.record_action(actor,req,'sec','lockout',null,false);
   return jsonb_build_object('ok',false,'error','locked','until',security.locked_until);end if;
  return jsonb_build_object('ok',false,'error','wrong_code');
 end if;
 if not exists(select 1 from tj_administration.office_sessions o where o.user_id=actor and o.auth_session_id=auth_session and o.expires_at>clock_timestamp() and o.credential_revision=security.credential_revision)
  or not exists(select 1 from auth.mfa_factors f join tj_administration.office_sessions o on o.mfa_factor_id=f.id and o.user_id=f.user_id where f.user_id=actor and o.auth_session_id=auth_session and f.status::text='verified' and f.factor_type::text='totp') then
  return jsonb_build_object('ok',false,'error','office_locked');end if;
 mutating:=action in ('admin_update_member','admin_set_status','admin_send_announcement','admin_change_pin','admin_backup_codes_enable','admin_backup_codes_disable');
 if mutating then
  check_result:=tj_office.check_pin(actor,case when action='admin_change_pin' then payload->>'current_pin' else payload->>'pin' end,req);
  if not (check_result->>'ok')::boolean then return check_result;end if;
  select r.result into result from tj_office.receipts r where r.actor=tj_office_dispatch.actor and r.request_id=req;
  if found then return result;end if;
 end if;
 -- Keep authorization rows locked until the mutation commits, serializing revocation.
 perform 1 from tj_administration.administrators where user_id=actor for share;
 perform 1 from tj_office.protected_owners where user_id=actor for share;
 update tj_administration.office_sessions set last_seen_at=clock_timestamp(),expires_at=clock_timestamp()+interval '15 minutes' where user_id=actor and auth_session_id=auth_session;
 -- This block rolls back only business changes on a failure. PIN counters/audits above survive.
 begin
 if action='admin_list_members' then
  after_user:=nullif(payload->>'after','')::uuid;page_count:=least(50,greatest(1,coalesce((payload->>'page_size')::integer,50)));
  if coalesce(payload->>'filter','all') not in ('all','owner','premium','free','restricted') then raise exception 'bad_filter';end if;
  select coalesce(jsonb_agg(x.v order by x.id),'[]') into rows from (
   select u.id,tj_office.member_snapshot(u.id) v from auth.users u where (after_user is null or u.id>after_user)
   and strpos(lower(coalesce(u.email,'')),lower(left(trim(coalesce(payload->>'search','')),254)))>0
   and (coalesce(payload->>'filter','all')='all' or coalesce(payload->>'filter','all')=coalesce((select membership from public.tj_memberships where user_id=u.id),'free')
    or payload->>'filter'='restricted' and ((tj_office.member_snapshot(u.id)->>'status')<>'active' or (tj_office.member_snapshot(u.id)->>'off_count')::integer>0))
   order by u.id limit page_count) x;
  result:=jsonb_build_object('ok',true,'rows',rows,'counts',jsonb_build_object(
   'all',(select count(*) from auth.users),
   'owner',(select count(*) from public.tj_memberships where membership='owner'),
   'premium',(select count(*) from public.tj_memberships where membership='premium'),
   'free',(select count(*) from auth.users u left join public.tj_memberships m on m.user_id=u.id where coalesce(m.membership,'free')='free'),
   'restricted',(select count(*) from auth.users u left join public.tj_member_access a on a.user_id=u.id where a.user_id is null or a.status<>'active' or not a.multiple_accounts_allowed
    or not a.goals_allowed or not a.aai_allowed or exists(select 1 from jsonb_each(a.features) e where e.value='false') or a.account_limit is not null and tj_office.accounts_used(u.id)>a.account_limit)),
   'next_after',case when jsonb_array_length(rows)=page_count then rows->(page_count-1)->>'user_id' end);
 elsif action in ('admin_update_member','admin_set_status') then
  target:=(payload->>'user_id')::uuid;perform pg_advisory_xact_lock(hashtextextended(target::text,78123));
  perform 1 from auth.users where id=target for update;
  if not found then raise exception 'account_unavailable';end if;
  if exists(select 1 from public.tj_memberships where user_id=target and membership='owner') or exists(select 1 from tj_office.protected_owners where user_id=target) then raise exception 'owner_protected' using errcode='42501';end if;
  perform 1 from public.profiles where id=target for update;
  perform 1 from tj_images.grants where user_id=target for update;
  select * into access from public.tj_member_access where user_id=target for update;
  if not found then raise exception 'access_unavailable';end if;
  if access.revision is distinct from (payload->>'expected_revision')::bigint then raise sqlstate 'PT409' using message='stale';end if;
  old_value:=tj_office.member_snapshot(target);
  if action='admin_update_member' then
   if payload ? 'goals_allowed' and jsonb_typeof(payload->'goals_allowed') is distinct from 'boolean' then raise exception 'bad_permission';end if;
   if payload ? 'aai_allowed' and jsonb_typeof(payload->'aai_allowed') is distinct from 'boolean' then raise exception 'bad_permission';end if;
 next_plan:=payload->>'plan';if next_plan is null or next_plan not in ('free','premium') then raise exception 'bad_plan';end if;
   if jsonb_typeof(payload->'journal_sync') is distinct from 'boolean' or jsonb_typeof(payload->'image_access') is distinct from 'boolean'
    or (payload ? 'apply_plan_defaults' and jsonb_typeof(payload->'apply_plan_defaults') is distinct from 'boolean') then raise exception 'bad_permission';end if;
   if coalesce((payload->>'apply_plan_defaults')::boolean,false) then
    features:=case when next_plan='free' then '{"trade_logs":true,"finance":true,"challenge":false,"case_studies":false,"strategy_testing":false}'::jsonb else '{"trade_logs":true,"finance":true,"challenge":true,"case_studies":true,"strategy_testing":true}'::jsonb end;
    multiple:=next_plan='premium';lim:=case when next_plan='premium' then 5 else 1 end;
   elsif next_plan is distinct from old_value->>'plan' then features:=access.features;multiple:=access.multiple_accounts_allowed;lim:=access.account_limit;
   else features:=payload->'features';multiple:=(payload->>'multiple_accounts_allowed')::boolean;lim:=(payload->>'account_limit')::integer;end if;
   if not tj_office.valid_features(features) or multiple is null or lim<0 then raise exception 'bad_settings';end if;
   if exists(select 1 from tj_images.grants where user_id=target and protected_owner) and payload->'image_access'='false'::jsonb then raise exception 'Protected image access' using errcode='42501';end if;
   insert into public.tj_memberships(user_id,membership) values(target,next_plan) on conflict(user_id) do update set membership=excluded.membership,updated_at=clock_timestamp();
   update public.profiles set cloud_sync_enabled=(payload->>'journal_sync')::boolean where id=target;
   insert into tj_images.grants as g(user_id,enabled) values(target,(payload->>'image_access')::boolean)
    on conflict(user_id) do update set enabled=excluded.enabled,revision=g.revision+1,updated_at=clock_timestamp();
   insert into tj_images.audit(actor,target,old_enabled,new_enabled,action) values(actor,target,(old_value->>'image_access')::boolean,(payload->>'image_access')::boolean,'office-image-grant');
   insert into tj_administration.membership_audit(actor,target,old_membership,new_membership,old_cloud_flag,new_cloud_flag)
    values(actor,target,old_value->>'plan',next_plan,(old_value->>'journal_sync')::boolean,(payload->>'journal_sync')::boolean);
   update public.tj_member_access set goals_allowed=case when payload ? 'goals_allowed' then (payload->>'goals_allowed')::boolean else access.goals_allowed end,aai_allowed=case when payload ? 'aai_allowed' then (payload->>'aai_allowed')::boolean else access.aai_allowed end,features=features,multiple_accounts_allowed=multiple,account_limit=lim,revision=revision+1 where user_id=target;
  else
   reason:=nullif(trim(payload->>'reason'),'');if length(reason)>1000 then raise exception 'reason_too_long';end if;
   next_status:=case payload->>'action' when 'suspend' then 'suspended' when 'ban' then 'banned' when 'reactivate' then 'active' when 'unban' then 'active' when 'delete' then 'deleting' when 'cancel_delete' then 'active' end;
   if next_status is null or (payload->>'action'='reactivate' and access.status<>'suspended') or (payload->>'action'='unban' and access.status<>'banned')
    or (payload->>'action'='cancel_delete' and access.status<>'deleting') or (payload->>'action' in ('suspend','ban','delete') and access.status not in ('active','suspended')) then raise exception 'bad_transition';end if;
   select lower(trim(email)) into mail from auth.users where id=target;
   if next_status='banned' then insert into tj_administration.banned_emails(email_lower,banned_by,reason) values(mail,actor,reason) on conflict(email_lower) do update set banned_at=clock_timestamp(),banned_by=excluded.banned_by,reason=excluded.reason;
   elsif payload->>'action'='unban' then delete from tj_administration.banned_emails where email_lower=mail;end if;
   update public.tj_member_access set status=next_status,status_reason=reason,status_changed_at=clock_timestamp(),deletion_at=case when next_status='deleting' then clock_timestamp()+interval '14 days' end,revision=revision+1 where user_id=target;
  end if;
  new_value:=tj_office.member_snapshot(target);
  perform tj_office.record_action(actor,req,'mem',action,target::text,true,old_value,new_value||jsonb_build_object('apply_plan_defaults',coalesce((payload->>'apply_plan_defaults')::boolean,false)));
  result:=jsonb_build_object('ok',true,'member',new_value);
 elsif action='admin_change_pin' then
  if coalesce(payload->>'new_pin','') !~ '^[0-9]{6}$' then raise exception 'bad_pin';end if;
  update tj_office.shared_pin set pin_hash=extensions.crypt(payload->>'new_pin',extensions.gen_salt('bf',12)),revision=revision+1 where singleton;
  if not found then raise exception 'Shared PIN unavailable';end if;
  update tj_administration.admin_security set pin_hash=(select pin_hash from tj_office.shared_pin where singleton),credential_revision=credential_revision+1;
  update tj_administration.admin_security set failed_attempts=0,code_failed_attempts=0,locked_until=null where user_id=actor;
  delete from tj_administration.office_sessions;
  result:=jsonb_build_object('ok',true);
 elsif action='admin_backup_codes_enable' then
  update tj_administration.backup_codes set used_at=coalesce(used_at,clock_timestamp()) where user_id=actor;
  codes:=array[]::text[];
  for i in 1..8 loop
   code:=encode(extensions.gen_random_bytes(16),'hex');codes:=array_append(codes,code);
   insert into tj_administration.backup_codes values(actor,encode(extensions.digest(code,'sha256'),'hex'),clock_timestamp()+interval '365 days',null);
  end loop;
  update tj_administration.admin_security set backup_codes_enabled=true where user_id=actor;
  result:=jsonb_build_object('ok',true,'codes',to_jsonb(codes));
 elsif action='admin_backup_codes_disable' then
  update tj_administration.backup_codes set used_at=clock_timestamp() where user_id=actor and used_at is null and expires_at>clock_timestamp() and code_hash=encode(extensions.digest(coalesce(payload->>'code',''),'sha256'),'hex');
  if not found then raise exception 'wrong_code';end if;
  update tj_administration.backup_codes set used_at=coalesce(used_at,clock_timestamp()) where user_id=actor;
  update tj_administration.admin_security set backup_codes_enabled=false where user_id=actor;
  result:=jsonb_build_object('ok',true);
 elsif action='admin_send_announcement' then
  if coalesce(payload->'audience'->>'mode','') not in ('all','group','pick') then raise exception 'bad_audience';end if;
  if payload->'audience'->>'mode'='group' and (jsonb_typeof(payload->'audience'->'groups') is distinct from 'array' or exists(select 1 from jsonb_array_elements_text(payload->'audience'->'groups') g where g not in ('free','premium'))) then raise exception 'bad_groups';end if;
  if payload->'audience'->>'mode'='pick' and (jsonb_typeof(payload->'audience'->'user_ids') is distinct from 'array' or jsonb_array_length(payload->'audience'->'user_ids')>500) then raise exception 'bad_recipients';end if;
  insert into public.tj_announcements(title,body,created_by,audience) values(payload->>'title',payload->>'body',actor,payload->'audience') returning id into note_id;
  insert into public.tj_announcement_recipients(announcement_id,user_id)
   select note_id,user_id from tj_office.announcement_recipient_ids(payload->'audience');
  result:=jsonb_build_object('ok',true,'id',note_id,'recipient_count',(select count(*) from public.tj_announcement_recipients where announcement_id=note_id));
 elsif action='admin_list_announcements' then
  select coalesce(jsonb_agg(v order by (v->>'id')),'[]') into rows from(select jsonb_build_object('id',a.id,'title',a.title,'audience',a.audience,'created_at',a.created_at,
   'read_count',(select count(*) from public.tj_announcement_recipients r where r.announcement_id=a.id and read_at is not null),
   'total',(select count(*) from public.tj_announcement_recipients r where r.announcement_id=a.id)) v from public.tj_announcements a
   where nullif(payload->>'after','') is null or a.id>(payload->>'after')::uuid order by a.id limit least(50,greatest(1,coalesce((payload->>'page_size')::integer,50)))) q;
  result:=jsonb_build_object('ok',true,'rows',rows);
 elsif action='admin_list_log' then
  select coalesce(jsonb_agg(to_jsonb(l) order by l.id desc),'[]') into rows from(select * from tj_administration.activity_log l
   where (nullif(payload->>'category','') is null or l.category=payload->>'category') and (nullif(payload->>'before_id','') is null or l.id<(payload->>'before_id')::bigint)
   and strpos(lower(coalesce(l.action,'')||' '||coalesce(l.target,'')||' '||coalesce(l.actor_label,'')),lower(left(coalesce(payload->>'search',''),254)))>0
   order by id desc limit least(50,greatest(1,coalesce((payload->>'page_size')::integer,50)))) l;
  result:=jsonb_build_object('ok',true,'rows',rows);
 else raise exception 'unsupported_action';end if;
 if action in ('admin_backup_codes_enable','admin_backup_codes_disable') then delete from tj_administration.office_sessions where user_id=actor;end if;
 if action not in ('admin_update_member','admin_set_status') then perform tj_office.record_action(actor,req,case when action like '%announcement%' then 'ann' else 'sec' end,action,null,true);end if;
 if mutating then insert into tj_office.receipts values(actor,req,case when action='admin_backup_codes_enable' then jsonb_build_object('ok',false,'error','codes_already_shown') else result end);end if;
 return result;
 exception when others then
  -- Never log SQLERRM, request payload, PINs or codes. Persistent conflicts use PT409.
  perform tj_office.record_action(actor,req,case when action like '%announcement%' then 'ann' else 'mem' end,action,target::text,false);
  return jsonb_build_object('ok',false,'error',case when sqlstate='PT409' then 'stale' when sqlstate='42501' then 'not_allowed' else 'invalid_request' end,'sqlstate',case when sqlstate='PT409' then 'PT409' else null end);
 end;
end$function$;

-- 3. Is AAI on for the signed-in member? (No row yet = on.)
create or replace function public.tj_aai_allowed()
returns boolean language sql stable security definer set search_path = pg_catalog, public as $$
  select coalesce((select a.aai_allowed and a.status = 'active' from public.tj_member_access a where a.user_id = auth.uid()), true);
$$;
revoke all on function public.tj_aai_allowed() from public, anon;
grant execute on function public.tj_aai_allowed() to authenticated;
grant execute on function public.tj_is_current_owner() to authenticated;

-- 4. Taught answers: every member reads, only Owners write.
create table if not exists public.aai_answers (
  id          uuid primary key default gen_random_uuid(),
  question    text not null check (char_length(question) between 3 and 300),
  answer      text not null check (char_length(answer) between 1 and 4000),
  keywords    text[] not null default '{}' check (cardinality(keywords) <= 30),
  created_by  uuid references auth.users(id) on delete set null default auth.uid(),
  updated_by  uuid references auth.users(id) on delete set null default auth.uid(),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
alter table public.aai_answers enable row level security;
revoke all on table public.aai_answers from public, anon;
grant select, insert, update, delete on table public.aai_answers to authenticated;
create policy "aai answers read by members" on public.aai_answers for select to authenticated using (true);
create policy "aai answers insert by owners" on public.aai_answers for insert to authenticated with check (public.tj_is_current_owner());
create policy "aai answers update by owners" on public.aai_answers for update to authenticated using (public.tj_is_current_owner()) with check (public.tj_is_current_owner());
create policy "aai answers delete by owners" on public.aai_answers for delete to authenticated using (public.tj_is_current_owner());

create or replace function public.aai_answers_touch()
returns trigger language plpgsql set search_path = pg_catalog, public as $$
begin
  new.updated_at := now(); new.updated_by := auth.uid();
  new.created_by := old.created_by; new.created_at := old.created_at;
  return new;
end $$;
create trigger aai_answers_touch before update on public.aai_answers for each row execute function public.aai_answers_touch();

-- 5. Questions AAI couldn't answer: members add their own, only Owners read or remove.
create table if not exists public.aai_questions (
  id          uuid primary key default gen_random_uuid(),
  question    text not null check (char_length(question) between 3 and 300),
  asked_by    uuid not null references auth.users(id) on delete cascade default auth.uid(),
  created_at  timestamptz not null default now()
);
create index if not exists aai_questions_created_at on public.aai_questions (created_at desc);
alter table public.aai_questions enable row level security;
revoke all on table public.aai_questions from public, anon;
grant select, insert, delete on table public.aai_questions to authenticated;
create policy "aai questions insert own" on public.aai_questions for insert to authenticated with check (asked_by = auth.uid() and public.tj_aai_allowed());
create policy "aai questions read by owners" on public.aai_questions for select to authenticated using (public.tj_is_current_owner());
create policy "aai questions delete by owners" on public.aai_questions for delete to authenticated using (public.tj_is_current_owner());

commit;
