# Verification SQL (run after authorized production apply)

Do **not** run purge. Do **not** insert/delete analytics rows unless using a labeled smoke key and cleaning it up.

Replace nothing — these queries are read-only privilege checks.

## 1. Overload inventory (expect exactly one row each)

```sql
select p.proname,
       pg_get_function_identity_arguments(p.oid) as identity_args
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in (
    'record_analytics_event',
    'assert_analytics_rate_limit',
    'purge_analytics_events_older_than'
  )
order by 1, 2;
```

## 2. has_function_privilege matrix (expect after apply)

Expected:

| Function | anon | authenticated | service_role |
|---|---|---|---|
| record / rate / purge | false | false | true |

```sql
select
  p.proname,
  has_function_privilege(
    'anon', p.oid, 'EXECUTE'
  ) as anon_exec,
  has_function_privilege(
    'authenticated', p.oid, 'EXECUTE'
  ) as auth_exec,
  has_function_privilege(
    'service_role', p.oid, 'EXECUTE'
  ) as service_exec
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in (
    'record_analytics_event',
    'assert_analytics_rate_limit',
    'purge_analytics_events_older_than'
  )
order by 1;
```

## 3. ACL explode (no authenticated / PUBLIC ACE)

```sql
select
  p.proname,
  coalesce(acl.grantee::regrole::text, 'PUBLIC') as grantee,
  acl.privilege_type
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
left join lateral aclexplode(
  coalesce(p.proacl, acldefault('f', p.proowner))
) as acl on true
where n.nspname = 'public'
  and p.proname in (
    'record_analytics_event',
    'assert_analytics_rate_limit',
    'purge_analytics_events_older_than'
  )
order by 1, 2;
```

Expect grantees limited to owner (`postgres`) and `service_role` for EXECUTE.

## 4. Consent / allowlist still callable by authenticated

```sql
select
  has_function_privilege(
    'authenticated',
    'public.set_analytics_consent(text)',
    'EXECUTE'
  ) as auth_can_set_consent,
  has_function_privilege(
    'anon',
    'public.set_analytics_consent(text)',
    'EXECUTE'
  ) as anon_can_set_consent,
  has_function_privilege(
    'authenticated',
    'public.analytics_event_name_allowed(text)',
    'EXECUTE'
  ) as auth_can_allowlist;
```

Expected: `auth_can_set_consent = true`, `anon_can_set_consent = false`, `auth_can_allowlist = true`.

## 5. Migration ledger

```sql
select version
from supabase_migrations.schema_migrations
where version in ('20261129000002', '20261129000003')
order by version;
```

## 6. Purge remains unscheduled

```sql
select to_regclass('cron.job')::text as cron_job_table;
-- If cron.job exists:
-- select jobname, schedule, command
-- from cron.job
-- where command ilike '%purge_analytics%' or jobname ilike '%analytics%';
```

Expected: no analytics purge job; do not call `purge_analytics_events_older_than`.
