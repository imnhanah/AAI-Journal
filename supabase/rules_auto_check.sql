-- Trading rules the journal can check by itself (Journal Setup › Trading rules › Auto check).
-- Additive: one nullable column. Rules without a check keep being ticked by hand.
-- Shape (see src/ruleAutoCheck.js): {"kind":"hours","from":"08:00","to":"18:00"} and similar.
alter table public.rules add column if not exists auto_check jsonb;

alter table public.rules drop constraint if exists rules_auto_check_shape;
alter table public.rules add constraint rules_auto_check_shape check (
  auto_check is null
  or (jsonb_typeof(auto_check) = 'object'
      and auto_check ->> 'kind' in ('hours','tradesPerDay','lossesPerDay','stopTarget','risk')
      and pg_column_size(auto_check) < 2048)
);

comment on column public.rules.auto_check is 'Optional automatic check for this rule, set in Journal Setup. Null means the trader ticks it by hand.';
