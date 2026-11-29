# Data dictionary — P26

Migration: `supabase/migrations/20261129000002_p26_product_analytics_foundation.sql`

## Tables

### `analytics_consent`

| Column | Type | Notes |
|---|---|---|
| user_id | uuid PK | FK app_users ON DELETE CASCADE |
| status | text | `accepted` \| `declined` |
| updated_at / created_at | timestamptz | |

RLS: owner select/insert/update only.

### `analytics_events`

| Column | Type | Notes |
|---|---|---|
| id | uuid | |
| event_name | text | allowlisted |
| event_version | smallint | |
| occurred_at / recorded_at | timestamptz | |
| actor_user_id | uuid null | session-derived |
| anon_id / session_id | uuid null | post-consent random |
| properties | jsonb | allowlisted keys only (app-enforced) |
| idempotency_key | text null | unique |

RLS: deny all for anon/authenticated. Append-only (delete only via purge flag).

### `analytics_rate_events`

Abuse brake buckets for ingest rate limiting.

## RPCs

| RPC | Grant | Role |
|---|---|---|
| `set_analytics_consent` | authenticated | upsert own preference |
| `assert_analytics_rate_limit` | service_role | ingest brake |
| `record_analytics_event` | service_role | validated insert |
| `purge_analytics_events_older_than` | service_role | retention purge |
| `analytics_event_name_allowed` | authenticated + service_role | allowlist check |

## P25 compatibility

P25 DB-derived metrics remain unchanged. P26 adds a separate “Consented event activation” section on the Growth page with explicit measurement notes.
