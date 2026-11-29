# QA report — P26.1 Analytics RPC Grant Hardening

## Decision

**PASS** — production applied and ACL-verified on `knniommcyyhbyiwljisk`.

## Preflight

| Check | Result |
|---|---|
| Branch / HEAD (pre-commit) | `main` @ `7ec8ef1` |
| Unrelated dirty/untracked work preserved | PASS |
| Target project | `knniommcyyhbyiwljisk` |
| P26 foundation remote | Present (`20261129000002`) |
| Dry-run pending | Only `20261129000003_…` |
| Production signatures | PASS (single overload each) |

## Migration application

| Item | Result |
|---|---|
| File | `supabase/migrations/20261129000003_p26_1_analytics_rpc_grant_hardening.sql` |
| Apply | `npx supabase db push --linked --yes` → **PASS** |
| Ledger | `20261129000003` present remote |

## Production ACL matrix (post-apply)

| Function | anon | authenticated | service_role |
|---|---|---|---|
| `record_analytics_event` | false | false | true |
| `assert_analytics_rate_limit` | false | false | true |
| `purge_analytics_events_older_than` | false | false | true |

Comments updated to P26.1 service-role-only text. Function bodies unchanged (ACL + COMMENT only).

## Regression / smoke

| Check | Result |
|---|---|
| Consent RPC: authenticated EXECUTE | true (unchanged) |
| Consent RPC: anon EXECUTE | false |
| Allowlist true/false | PASS |
| Analytics RLS policies (3 consent own-row) | unchanged |
| Events table SELECT anon/auth | false |
| Service-role ingest + idempotent replay | PASS (smoke key cleaned up) |
| Event count after cleanup | 0 |
| `cron.job` | absent — purge unscheduled |
| Purge executed | **No** |
| Historical deletion | **No** (only labeled smoke row removed) |

## Static tests

| Gate | Result |
|---|---|
| `npx vitest run src/features/product-analytics` | **PASS** (13) |

## Live session tests

| Check | Result |
|---|---|
| Authenticated JWT direct RPC denial | **NOT TESTED** (catalog `has_function_privilege` used) |
| Anonymous JWT direct RPC denial | **NOT TESTED** (catalog privilege false) |
| Live consent cookie/UI flow | **NOT TESTED** |
| Live admin Growth aggregation | **NOT TESTED** |

## Retention

Purge helper remains present, service_role-only, **unscheduled**, **unexecuted**. 90-day policy still not finalized.
