# Privilege matrix — before / after P26.1

Project inspected: `knniommcyyhbyiwljisk` (read-only, 2026-11-29).  
Signatures verified via `pg_get_function_identity_arguments`.

## Exact signatures (single overload each)

| Function | Identity arguments |
|---|---|
| `record_analytics_event` | `text, smallint, timestamp with time zone, uuid, uuid, uuid, jsonb, text` |
| `assert_analytics_rate_limit` | `text, integer, integer` |
| `purge_analytics_events_older_than` | `integer` |
| `set_analytics_consent` *(untouched)* | `text` |
| `analytics_event_name_allowed` *(untouched)* | `text` |

## Service-role ingest / purge RPCs

| Function | Role | Before (prod) | After (verified) |
|---|---|---|---|
| `record_analytics_event` | PUBLIC | no ACE | no ACE |
| | anon | **false** | **false** |
| | authenticated | **true** (gap) | **false** |
| | service_role | **true** | **true** |
| `assert_analytics_rate_limit` | PUBLIC | no ACE | no ACE |
| | anon | **false** | **false** |
| | authenticated | **true** (gap) | **false** |
| | service_role | **true** | **true** |
| `purge_analytics_events_older_than` | PUBLIC | no ACE | no ACE |
| | anon | **false** | **false** |
| | authenticated | **true** (gap) | **false** |
| | service_role | **true** | **true** |

## Intentionally unchanged

| Function | anon | authenticated | service_role | Notes |
|---|---|---|---|---|
| `set_analytics_consent` | false | true | true* | Session consent upsert; app uses user client |
| `analytics_event_name_allowed` | false* | true | true | Allowlist helper; non-mutating |

\*Owner/`postgres` retain EXECUTE as catalog owner; not client-callable as a product role.

## Table grants (unchanged by P26.1)

| Table | anon | authenticated | service_role |
|---|---|---|---|
| `analytics_consent` | none | SELECT, INSERT, UPDATE (+ own-row RLS) | full (bypass RLS) |
| `analytics_events` | none | none | full (bypass RLS; append-only trigger) |
| `analytics_rate_events` | none | none | full |

## App call paths (must remain valid)

| Flow | Client | RPC / table |
|---|---|---|
| Event ingest | `createAdminClient()` → service_role | `assert_analytics_rate_limit`, `record_analytics_event` |
| Consent accept/decline | session `authenticated` | `set_analytics_consent` |
| Admin aggregation | `requireSuperAdmin` → admin client | direct `analytics_events` select (not these RPCs) |
| Purge | **none scheduled** | `purge_analytics_events_older_than` (service_role only; do not run) |
