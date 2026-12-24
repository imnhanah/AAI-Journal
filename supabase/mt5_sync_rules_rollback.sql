-- Undo mt5_sync_rules.sql. The EA panel then works without journal rules (Normal mode only).
drop function if exists public.mt5_sync_set_rules(uuid, jsonb);
alter table public.mt5_sync_links drop column if exists ea_rules_at;
alter table public.mt5_sync_links drop column if exists ea_rules;
