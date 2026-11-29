# Production execution instructions — P26.1

**Status:** Applied 2026-11-29 to `knniommcyyhbyiwljisk` (ledger `20261129000003`).

## Preconditions

1. Linked project is `knniommcyyhbyiwljisk` only (`npx supabase projects list`).
2. P26 foundation already applied (`20261129000002` in remote history).
3. Dry-run shows **only** `20261129000003_p26_1_analytics_rpc_grant_hardening.sql`.
4. No other pending local migrations that would ride along with `db push`.

## Dry-run (mandatory)

```bash
npx supabase projects list
npx supabase migration list --linked
npx supabase db push --linked --dry-run
```

Abort if dry-run lists any file other than  
`20261129000003_p26_1_analytics_rpc_grant_hardening.sql`.

## Apply (only after explicit user authorization)

```bash
npx supabase db push --linked --yes
```

Do **not** use blanket repair / mark-applied without running SQL.  
Do **not** edit the migration to force it through.  
Do **not** call `purge_analytics_events_older_than`.  
Do **not** schedule cron.

## Post-apply

1. Run verification queries in `02-verification-sql.md`.
2. Confirm privilege matrix matches “After” column in `01-privilege-matrix.md`.
3. Optional app smoke: consented event ingest still works (service_role path); declined consent still blocks; Growth admin still gates via `requireSuperAdmin`.
4. Record results in `QA_REPORT.md`.

## Rollback posture

This migration is ACL-only. If a mistaken revoke blocked ingest, restore `GRANT EXECUTE … TO service_role` (already present) and investigate; do not re-grant to `authenticated` without a new authorized decision.
