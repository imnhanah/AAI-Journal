# Goals cloud sync installation candidate — 5 December 2026

Status: local SQL implementation and synthetic verification only. No hosted staging or production connection was made. No browser Goals records were exported or uploaded. No app code, credentials, memberships, or existing database objects were changed.

## Files

- `supabase/user_goals_install.sql`: initial install, all-or-nothing transaction; aborts if the table already exists. Run as the trusted database migration owner.
- `supabase/verify_user_goals_installation.sql`: read-only catalog assertions; no document contents, Auth records, or private data are returned.
- `supabase/user_goals_rollback.sql`: removes the public/private save RPCs; retains every document, revision, timestamp, constraint, trigger, owner-read policy and SELECT grant. Never drops the table or private schema.
- `supabase/user_goals_resume.sql`: recreates only the same save RPCs after that rollback; preserves retained rows. Run the verifier afterward.

## Contract and permissions

The client API is unchanged: own-row `data,revision,updated_at` read and `tj_save_user_goals(expected_revision,next_data).single()` write. Exactly one saved/conflict row is returned. A conflict against an absent row returns null data/revision/time, matching the client's empty-cloud reconciliation.

One row per authenticated website login (not workspace), FK to Auth with delete cascade. JSON defaults to `{"version":1,"goals":[],"pillars":[],"plans":{}}`. Unknown JSON fields are preserved server-side. Requires an object with a `goals` array, nonnegative revision, and at most 524,288 bytes of canonical JSON UTF-8 text; exactly at the cap is accepted. Oversize saves produce SQLSTATE 22001 and a clear message. No data URLs or account/journal data are copied by installation.

All browser direct writes are revoked; the sole RLS policy permits authenticated owner SELECT. The public SECURITY DEFINER wrapper derives identity exclusively from auth.uid(), raises 28000 for missing identity, and checks cloud membership before returning even a conflict. Private implementation and timestamp helper cannot be invoked by browser roles. Both public and private RPCs have fixed `pg_catalog, public` search paths; service-role execution is not granted.

The requested `tj_write_control` wrapper arrangement is retained. The reviewed Office deployment uses `tj_office.write_allowed(uuid,text)` instead of the older `tj_can_write_cloud()`. If present, the Office predicate is authoritative, called with a null feature because Goals is not a Finance, Challenge, Case Studies, Trade Logs, or Strategy Testing entitlement. It includes active status and cloud-sync permission. Only installations lacking that newer predicate use the existing legacy predicate. Missing/false/null permission denies saving; no new permissive guard is introduced. Hosted staging must confirm the actual target's current predicate and neutral-rollout behavior before activation.

The CAS write is a single statement with mutually exclusive insert/update CTEs. A null expected revision can only insert; a non-null expected revision can only update a matching existing revision. Conflicts never update payload, revision or timestamp. The fallback read is a separate statement to obtain the competing committed row after a concurrent first insert; putting that SELECT in the same CTE statement can miss it under PostgreSQL READ COMMITTED. Reference: [PostgreSQL 17 transaction isolation](https://www.postgresql.org/docs/17/transaction-iso.html#XACT-READ-COMMITTED).

## Verification completed

- 36 native PostgreSQL 17.12 database checks in a disposable synthetic cluster with TCP listening disabled; Unix sockets only. Includes concurrent first inserts, concurrent revision updates, waiting-writer recovery after rollback, JSON/UTF-8 size boundaries, ownership isolation, anonymous/direct/private write denial, active/suspended/banned/deleting/cloud-disabled states, legacy guard compatibility, fail-closed behavior and data-preserving rollback.
- 32 existing Goals model/sync/account/savings tests passed.
- 6 tests against the actual unchanged goalsCloud.js adapter passed: exact read/RPC contracts, conflict document handling, absent-backend fallback, global pause, permission/size errors.
- Install/rollback/resume/catalog verification cycle tested locally. No full repository build was necessary for these SQL-only additions; frontend source and dependencies are unchanged.

Evidence and executable synthetic harnesses are in `/Users/new/Documents/Codex/2026-11-13/implemented-the-safe-recovery-path-for/outputs/goals-cloud-sync/20261205/`.

## Staging and production sequence (not executed)

1. Confirm the staging project identity and current membership predicates. Use synthetic logins/documents only; do not point the Desktop app's existing production-configured client at staging by accident.
2. Record the target's table/RPC absence and snapshot relevant schema/ACL definitions. If `user_goals` already exists, stop: the initial installer intentionally refuses to proceed. Preserve any existing cloud Goals and compare the actual contract before proposing an upgrade.
3. Install on staging; run the read-only verifier. Run real PostgREST own/other-user reads, first save, stale save, racing saves, suspended/banned/deleting/cloud-off denials, and normal allowed saves.
4. Test two isolated browser profiles/devices: first local upload to empty cloud, fresh-device download, concurrent edits with losing-copy backup, 1.5-second debounce, offline retry, reload and user switching. Browser storage is not part of a database backup: export the current Goals localStorage document plus its corresponding meta and last-three conflict backups securely per test/real device before first activation. Never paste their contents into chat or logs.
5. Exercise rollback, verify retained row counts/hashes/revisions, observe missing-RPC local fallback, resume, and verify again. No table drops or record deletion are needed.
6. Before production, obtain the usual separate backup/checkpoint and deployment approval. Initial installation touches only new Goals objects, but activation causes existing clients to upload local Goals on their next successful lookup/retry; use synthetic staging to verify the merge policy first. Production remains unchanged until approval.
7. With approval, install once, verify catalogs, then test only approved production test accounts. Stop/rollback on ACL, ownership, membership, conflict-return or preservation failure. Existing users' unrelated journal functions remain untouched.

## Remaining limits and review notes

Hosted staging and end-to-end browser verification are pending; local results are not a production activation pass. The existing client has no account-switch response epoch guard in useGoalsCloud, and `apply` does not check `pushBackup`'s boolean result before replacing a conflict copy. These are read-only observations, not changed in this backend task. Before broad activation, test delayed user switching and storage-full/conflict backup failure; do not claim that losing-copy preservation is guaranteed when browser storage refuses writes. Client last-write selection also compares device edit time to server save time, so clock skew and offline edits need real-device checks. The CAS prevents silent server overwrites; it does not independently choose the user's newest edit.

The existing generic server journal export/recovery routines were not expanded in this narrowly scoped task. Verify their desired Goals coverage separately before claiming they include Goals. Ordinary Goals sync does not require images/Storage changes. Nothing here modifies production security settings or adds a deployment credential.
