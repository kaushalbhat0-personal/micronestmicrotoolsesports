-- P26.1 Analytics RPC grant hardening
-- Root cause (same class as P14-D5): ALTER DEFAULT PRIVILEGES for postgres /
-- supabase_admin grants EXECUTE on new functions to authenticated, so
-- REVOKE FROM PUBLIC alone in 20261129000002 left authenticated EXECUTE intact.
-- Scope: privilege ACLs only. No function body, table, policy, index, or data changes.
-- Target functions (exact production identity args verified 2026-11-29):
--   record_analytics_event(text, smallint, timestamp with time zone, uuid, uuid, uuid, jsonb, text)
--   assert_analytics_rate_limit(text, integer, integer)
--   purge_analytics_events_older_than(integer)
-- Intentionally untouched: set_analytics_consent(text), analytics_event_name_allowed(text).

-- ---------------------------------------------------------------------------
-- record_analytics_event — service_role only (server ingest via admin client)
-- ---------------------------------------------------------------------------
revoke all on function public.record_analytics_event(
  text, smallint, timestamp with time zone, uuid, uuid, uuid, jsonb, text
) from public;
revoke all on function public.record_analytics_event(
  text, smallint, timestamp with time zone, uuid, uuid, uuid, jsonb, text
) from anon;
revoke all on function public.record_analytics_event(
  text, smallint, timestamp with time zone, uuid, uuid, uuid, jsonb, text
) from authenticated;
grant execute on function public.record_analytics_event(
  text, smallint, timestamp with time zone, uuid, uuid, uuid, jsonb, text
) to service_role;

-- ---------------------------------------------------------------------------
-- assert_analytics_rate_limit — service_role only
-- ---------------------------------------------------------------------------
revoke all on function public.assert_analytics_rate_limit(text, integer, integer)
  from public;
revoke all on function public.assert_analytics_rate_limit(text, integer, integer)
  from anon;
revoke all on function public.assert_analytics_rate_limit(text, integer, integer)
  from authenticated;
grant execute on function public.assert_analytics_rate_limit(text, integer, integer)
  to service_role;

-- ---------------------------------------------------------------------------
-- purge_analytics_events_older_than — service_role only (unscheduled; not run)
-- ---------------------------------------------------------------------------
revoke all on function public.purge_analytics_events_older_than(integer) from public;
revoke all on function public.purge_analytics_events_older_than(integer) from anon;
revoke all on function public.purge_analytics_events_older_than(integer)
  from authenticated;
grant execute on function public.purge_analytics_events_older_than(integer)
  to service_role;

comment on function public.record_analytics_event(
  text, smallint, timestamp with time zone, uuid, uuid, uuid, jsonb, text
) is
  'P26 ingest RPC. EXECUTE: service_role only (P26.1 grant hardening). Consent enforced in app before call.';

comment on function public.assert_analytics_rate_limit(text, integer, integer) is
  'P26 ingest rate brake. EXECUTE: service_role only (P26.1 grant hardening).';

comment on function public.purge_analytics_events_older_than(integer) is
  'P26 retention helper. EXECUTE: service_role only (P26.1). Unscheduled; do not run without explicit authorization.';
