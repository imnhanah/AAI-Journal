-- Lets the journal show, on each Live sync account card, the trade panel rules it last sent to the EA.
-- Owners read only their own links (the existing row rule). Run after mt5_sync_rules.sql.
grant select (ea_rules, ea_rules_at) on public.mt5_sync_links to authenticated;
