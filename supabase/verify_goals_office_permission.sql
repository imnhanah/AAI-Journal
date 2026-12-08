-- Read-only Goals permission contract verification; no user documents returned.
begin read only;
do $$begin
 if not exists(select 1 from information_schema.columns where table_schema='public' and table_name='tj_member_access' and column_name='goals_allowed' and data_type='boolean' and is_nullable='NO' and column_default='true') then raise exception 'Goals permission column missing/incompatible';end if;
 if not tj_office.valid_features('{"trade_logs":true,"finance":true,"challenge":true,"case_studies":true,"strategy_testing":true}') or tj_office.valid_features('{"trade_logs":true,"finance":true,"challenge":true,"case_studies":true,"strategy_testing":true,"goals":true}') then raise exception 'Existing five-key feature contract changed';end if;
 if has_any_column_privilege('authenticated','public.tj_member_access','UPDATE') or has_table_privilege('anon','public.user_goals','INSERT') then raise exception 'Unexpected direct write permission';end if;
 if has_function_privilege('authenticated','public.tj_office_dispatch(uuid,uuid,text,jsonb)','execute') or has_function_privilege('anon','public.tj_office_dispatch(uuid,uuid,text,jsonb)','execute') or not has_function_privilege('service_role','public.tj_office_dispatch(uuid,uuid,text,jsonb)','execute') then raise exception 'Office gateway permissions changed';end if;
 if pg_get_functiondef('public.my_access()'::regprocedure) not like '%''goals_allowed'',a.goals_allowed%' or pg_get_functiondef('tj_office.member_snapshot(uuid)'::regprocedure) not like '%''goals_allowed'',x.goals_allowed%' then raise exception 'Goals permission API fields missing';end if;
 if pg_get_functiondef('public.tj_office_dispatch(uuid,uuid,text,jsonb)'::regprocedure) not like '%else access.goals_allowed end%' then raise exception 'Old Office writer preservation missing';end if;
 if pg_get_functiondef('public.tj_save_user_goals(bigint,jsonb)'::regprocedure) not like '%a.goals_allowed%' or pg_get_functiondef('public.tj_save_user_goals(bigint,jsonb)'::regprocedure) not like '%pg_advisory_xact_lock%' then raise exception 'Goals write permission enforcement missing';end if;
end$$;
select 'PASS' as goals_office_permission;
commit;
