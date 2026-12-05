# Goals cloud sync: brief for Codex

Goals (goals, pillars, plans, month targets) are stored only in the browser today (`localStorage` key `aaicorefx:goals:<userId>`).
The client side is built and waiting. It needs one table and one function. Until they exist the app keeps working locally and the Goals page shows "Saved on this device".

## What to create (same pattern as `profile_case_study_libraries`)

Table `public.user_goals`
- `user_id uuid primary key references auth.users(id) on delete cascade`
- `data jsonb not null default '{"version":1,"goals":[],"pillars":[],"plans":{}}'::jsonb`
- `revision bigint not null default 0` (check `revision >= 0`)
- `updated_at timestamptz not null default clock_timestamp()` with a touch trigger
- RLS on. Policy: `select` for `authenticated` where `user_id = auth.uid()`.
- Revoke all direct writes from `public, anon, authenticated`; grant `select` only. Every write goes through the function below.
- Cap `data` at about 512 KB (reject larger with a clear error).

Function `public.tj_save_user_goals(expected_revision bigint, next_data jsonb)`
- Returns `table(outcome text, data jsonb, revision bigint, updated_at timestamptz)`.
- `security definer`, `search_path = pg_catalog, public`, uses `auth.uid()`; raise 28000 when not authenticated.
- Compare-and-swap in one statement:
  - no row and `expected_revision is null` -> insert with `revision = 1` -> outcome `'saved'`.
  - row exists and `revision = expected_revision` -> update, `revision = revision + 1` -> outcome `'saved'`.
  - anything else -> change nothing, return the current row with outcome `'conflict'`.
- `next_data` must be a JSON object with a `goals` array; reject otherwise.
- Follow the membership write-enforcement wrapper (`tj_write_control`) the case-study function uses, so paused or unentitled accounts cannot write.

Please also add a `verify_*` SQL and a rollback file like the other installs. Do not run anything on production without the usual backup and staging pass.

## What the client expects (do not change without telling me)
- Read: `from('user_goals').select('data,revision,updated_at').eq('user_id', uid).maybeSingle()`
- Write: `rpc('tj_save_user_goals', { expected_revision, next_data }).single()` returning `outcome` of `saved` or `conflict`, plus `data`, `revision`, `updated_at`.
- A missing table or function is treated as "cloud not set up yet", not as an error.
- When `globalThis.__tjCloudWritesPaused === true` the client does not call the function.

## Client behaviour (for testing)
- Edits save locally at once and to the cloud about 1.5 s later; offline edits retry when the connection returns.
- On a conflict the newer edit wins and the other copy is kept in `localStorage` under `aaicorefx:goals:backup:<userId>` (last 3).
- A brand-new device loads the cloud copy. A device whose local goals were never synced uploads them if the cloud is empty.
