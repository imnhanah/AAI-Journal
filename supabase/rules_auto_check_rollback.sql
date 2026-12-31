-- Undo rules_auto_check.sql. Removes the saved auto checks; rule texts and ticks on trades stay.
alter table public.rules drop constraint if exists rules_auto_check_shape;
alter table public.rules drop column if exists auto_check;
