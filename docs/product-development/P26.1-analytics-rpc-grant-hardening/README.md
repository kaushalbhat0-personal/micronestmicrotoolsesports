# P26.1 — Analytics RPC Grant Hardening

## Status

**APPLIED** to production (`knniommcyyhbyiwljisk`) — ledger `20261129000003`.

See `QA_REPORT.md` for ACL matrix and smoke results.

## Problem

After P26 (`20261129000002`), production verification found `authenticated` still had `EXECUTE` on:

- `record_analytics_event`
- `assert_analytics_rate_limit`
- `purge_analytics_events_older_than`

Root cause matches P14-D5: schema default privileges grant `EXECUTE` on new functions to `authenticated`, so `REVOKE FROM PUBLIC` alone is insufficient.

## Corrective migration

File: `supabase/migrations/20261129000003_p26_1_analytics_rpc_grant_hardening.sql`

Scope: ACL only — revoke from `PUBLIC` / `anon` / `authenticated`, grant `EXECUTE` to `service_role`.

Does **not** change function bodies, tables, RLS, indexes, data, consent RPC, or allowlist RPC.

## Related

- Original: `docs/product-development/P26-product-analytics-foundation/`
- Pattern: `docs/product-development/P14-D5-teams/02-anon-grant-hardening.md`
