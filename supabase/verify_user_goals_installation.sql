-- Read-only catalogs only; no Goals/Auth records or document contents read.
begin read only;
do $$
declare target oid := to_regclass('public.user_goals'); api oid := to_regprocedure('public.tj_save_user_goals(bigint,jsonb)');
  impl oid := to_regprocedure('tj_write_control.tj_save_user_goals(bigint,jsonb)'); role_name text; permission text;
begin
  if target is null or api is null or impl is null then
    raise exception 'Goals cloud contract is absent/incomplete (or intentionally rolled back).';
  end if;
  if not (select relrowsecurity from pg_class where oid=target) then raise exception 'Goals RLS is disabled'; end if;
  if (select count(*) from pg_attribute where attrelid=target and not attisdropped and attnum>0) <> 4 then raise exception 'Unexpected Goals columns'; end if;
  if (select count(*) from pg_constraint where conrelid=target and contype='c' and convalidated
      and conname in ('user_goals_revision_nonnegative','user_goals_document_shape','user_goals_document_size')) <> 3 then raise exception 'Goals constraints missing'; end if;
  if not exists(select 1 from pg_constraint where conrelid=target and contype='f'
      and confrelid='auth.users'::regclass and confdeltype='c') then raise exception 'Goals Auth FK cascade missing'; end if;
  if (select count(*) from pg_policy where polrelid=target) <> 1
    or not exists(select 1 from pg_policy where polrelid=target and polcmd='r'
        and polroles=array['authenticated'::regrole::oid]
        and pg_get_expr(polqual,polrelid) like '%auth.uid()%') then raise exception 'Unexpected Goals read policy'; end if;
  foreach role_name in array array['anon','authenticated'] loop
    foreach permission in array array['INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER'] loop
      if has_table_privilege(role_name,target,permission) then raise exception 'Unexpected Goals privilege: % %',role_name,permission; end if;
      if permission in ('INSERT','UPDATE','REFERENCES') and has_any_column_privilege(role_name,target,permission) then raise exception 'Unexpected Goals column privilege: % %',role_name,permission; end if;
    end loop;
    if has_function_privilege(role_name,impl,'EXECUTE') then raise exception 'Private Goals implementation exposed to %',role_name; end if;
  end loop;
  if has_table_privilege('anon',target,'SELECT') or not has_table_privilege('authenticated',target,'SELECT') then raise exception 'Goals SELECT grants incorrect'; end if;
  if has_function_privilege('anon',api,'EXECUTE') or not has_function_privilege('authenticated',api,'EXECUTE') then raise exception 'Goals RPC grants incorrect'; end if;
  if has_function_privilege('service_role',api,'EXECUTE') or has_function_privilege('service_role',impl,'EXECUTE') then raise exception 'Unexpected service-role Goals RPC grant'; end if;
  if exists(select 1 from pg_proc p, lateral aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a where p.oid in(api,impl) and a.grantee=0 and a.privilege_type='EXECUTE') then raise exception 'Public Goals execution grant'; end if;
  if exists(select 1 from pg_proc where oid in(api,impl) and (not prosecdef or not ('search_path=pg_catalog, public'=any(proconfig)))) then raise exception 'Goals function security settings incorrect'; end if;
  if pg_get_functiondef(api) not like '%tj_office.write_allowed($1, null::text)%'
      or pg_get_functiondef(api) not like '%public.tj_can_write_cloud()%'
      or pg_get_functiondef(api) not like '%errcode = ''42501''%' then raise exception 'Goals membership wrapper missing'; end if;
  if to_regprocedure('tj_office.write_allowed(uuid,text)') is null
      and to_regprocedure('public.tj_can_write_cloud()') is null then raise exception 'Goals membership dependency missing'; end if;
  if not exists(select 1 from pg_trigger where tgrelid=target and tgname='tj_user_goals_updated_at' and tgenabled='O' and not tgisinternal) then raise exception 'Goals timestamp trigger absent/disabled'; end if;
end;
$$;
select 'PASS' as installation_checks,
  case when to_regprocedure('tj_office.write_allowed(uuid,text)') is not null then 'Office write_allowed (current)' else 'tj_can_write_cloud (legacy)' end as membership_guard;
select column_name,data_type,is_nullable,column_default from information_schema.columns
  where table_schema='public' and table_name='user_goals' order by ordinal_position;
select p.oid::regprocedure as routine, pg_get_userbyid(p.proowner) as trusted_owner,
  p.prosecdef as security_definer,p.proconfig,pg_get_function_result(p.oid) as result
from pg_proc p where p.oid in(to_regprocedure('public.tj_save_user_goals(bigint,jsonb)'),to_regprocedure('tj_write_control.tj_save_user_goals(bigint,jsonb)'));
select conname,pg_get_constraintdef(oid) as definition from pg_constraint where conrelid='public.user_goals'::regclass order by conname;
commit;
