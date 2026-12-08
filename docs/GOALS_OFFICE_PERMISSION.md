# Goals permission in Administration Office

Implemented locally on 5 December 2026. Production is unchanged by this work.

## Behavior

- Each non-Owner member drawer has a separate **Goals** switch under Features. Changes use the existing fresh PIN, bound MFA/Office session, request receipts, audit trail, Owner protection and revision checks.
- Existing and new members default to Goals allowed. Disabling Goals never deletes records or changes Cloud Sync, images, Finance, Challenge, Trade Logs, Strategy Testing or membership.
- Goals off keeps saved records readable while disabling create/edit/delete, task completion, rescheduling, templates, plan building and account-target edits initiated from the Goals page. Year/view/area navigation and charts stay usable. Already-open editors close when access is revoked.
- Cloud saving requires both Goals permission and the existing active-status/Cloud Sync permission. Cloud Sync off alone still permits local Goals editing. Existing Account Settings profit targets and trading guardrails remain separate controls.
- Older tabs cannot bypass the new cloud-save restriction. Local-only edits in an older cached client cannot be prevented remotely; they cannot sync while permission is off.
- The strict five-feature JSON map is unchanged. `my_access()` adds a top-level `goals_allowed` boolean; older clients ignore it. Older Office saves omitting this field preserve its current value, including applying plan defaults.
- The new Office switch is disabled until the paired gateway explicitly advertises support and the database supplies the field. The gateway validates/forwards the boolean; other request fields remain allowlisted.

## Files and rollout (not executed)

1. Confirm Nana project identity and exact function preimages, preserve the reviewed schema/ACL checkpoint. The migration refuses different versions or a pre-existing Goals column. Existing Goals cloud installation is required.
2. Apply `supabase/goals_office_permission.sql` as the trusted migration owner. It adds only `tj_member_access.goals_allowed` with a true default and updates four reviewed functions. No Goals data, administrator grants or unrelated membership fields are rewritten.
3. Run `supabase/verify_goals_office_permission.sql` read-only.
4. Deploy the paired `supabase/functions/admin-office/` gateway, preserving its existing production target, origin restrictions, environment and JWT verification. Before deployment, compare the carried gateway entry/enrollment code with the current deployed release; this work did not fetch or change production Edge code.
5. Deploy the paired client. Do not deploy it ahead of the gateway; capability gating avoids a false successful Goals save against an older gateway. No production deployment was authorized or performed in this task.
6. Verify an authorized production test member with PIN: off/read retained/refused cloud save, on/save/reopen. Recheck Owner unlock and unrelated permitted actions. Do not modify a real member's test data without authorization.

## Concurrency and rollback

The public Goals save RPC serializes with Office member updates using the existing member advisory lock. It checks Goals permission after acquiring the lock, then uses the existing revisioned CAS. A queued save behind a committed revocation fails before writing. A save holding the lock finishes before the subsequent revocation; it never writes after a completed revocation.

Prefer rolling the client/gateway back while leaving backend enforcement active. `goals_office_permission_rollback.sql` is a compatible, non-destructive fallback: it restores the prior Office snapshot/dispatcher/member-access API definitions, but retains the new column, its stored decisions, and the Goals save denial. It never re-enables a restricted member or drops saved Goals. Older UI cannot manage Goals while rolled back. The matching `goals_office_permission_resume.sql` restores Office controls with version guards; stored restrictions and records remain unchanged. A full removal that discards stored restrictions is intentionally not supplied.

The existing Goals hook was also hardened for permission changes: queued saves are cancelled while read-only; delayed replies from a previous login are ignored; a failed conflict-backup write stops reconciliation instead of replacing the local copy. A user-keyed Goals component preserves login separation.

## Verification

- Repository: **1,513/1,513 passed**.
- Mounted Goals regressions: **7/7 passed**, including permission revocation/resume, read-only loads, delayed login responses and storage-full conflict backups.
- Native PostgreSQL 17: **34 checks passed**, using synthetic data and real Office/enrollment functions. Includes PIN/MFA, Owner protection, stale revisions, request replay, default-on preservation, old writers, audit snapshots, own/other-user reads, old-client save denial, concurrent revocation, unrelated Trade Logs writes, Cloud Sync/status denials, and rollback/resume preservation.
- Isolated production build passed. Browser checks passed for desktop/phone drawer controls, PIN-confirmed mock save, independent Cloud Sync, readable restricted Goals/navigation, disabled mutations and permitted goal creation.
- Browser preview at `http://127.0.0.1:5291/` uses synthetic data with network connections blocked. Its displayed PIN is fake and never used with Supabase.

Exact evidence, original source restore copies and read-only production function preimages are under `/Users/new/Documents/Codex/2026-11-13/implemented-the-safe-recovery-path-for/outputs/goals-office-permission/20261205/`.

Production tests and activation remain pending. No commit, push, production SQL, membership change or deployment was performed. Newer main-project theme/font edits were preserved during integration; other work was not overwritten.
