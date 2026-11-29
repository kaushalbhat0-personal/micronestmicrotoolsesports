-- P26 Product Analytics Foundation
-- First-party, opt-in event store. Deny-by-default RLS. No client table access.
-- Writes only via SECURITY DEFINER RPCs that enforce consent + allowlists.
-- Retention: purge helper provided; scheduling/legal finalization is a product decision.

create table public.analytics_consent (
  user_id uuid primary key references public.app_users (id) on delete cascade,
  status text not null check (status in ('accepted', 'declined')),
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

comment on table public.analytics_consent is
  'P26 authenticated analytics preference. Opt-in only; declined blocks subsequent collection.';

create table public.analytics_events (
  id uuid primary key default extensions.gen_random_uuid(),
  event_name text not null check (char_length(event_name) between 3 and 80),
  event_version smallint not null default 1 check (event_version >= 1 and event_version <= 100),
  occurred_at timestamptz not null,
  recorded_at timestamptz not null default now(),
  actor_user_id uuid null references public.app_users (id) on delete set null,
  anon_id uuid null,
  session_id uuid null,
  properties jsonb not null default '{}'::jsonb,
  idempotency_key text null,
  constraint analytics_events_idempotency_unique unique (idempotency_key),
  constraint analytics_events_actor_or_anon check (
    actor_user_id is not null or anon_id is not null
  )
);

comment on table public.analytics_events is
  'P26 first-party product events. No PII/payload secrets. Append-only for clients.';

create index analytics_events_name_occurred_idx
  on public.analytics_events (event_name, occurred_at desc);

create index analytics_events_actor_occurred_idx
  on public.analytics_events (actor_user_id, occurred_at desc)
  where actor_user_id is not null;

create index analytics_events_recorded_idx
  on public.analytics_events (recorded_at);

create table public.analytics_rate_events (
  id bigserial primary key,
  bucket_key text not null,
  created_at timestamptz not null default now()
);

comment on table public.analytics_rate_events is
  'P26 ingest abuse brake buckets (anon_id or user_id). Not an analytics product table.';

create index analytics_rate_events_bucket_created_idx
  on public.analytics_rate_events (bucket_key, created_at desc);

-- Append-only guards
create or replace function public.prevent_analytics_events_mutation()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  -- Retention purge sets a transaction-local flag; all other mutations fail closed.
  if tg_op = 'DELETE'
     and current_setting('app.allow_analytics_purge', true) = 'on' then
    return old;
  end if;
  raise exception 'analytics_events is append-only';
  return null;
end;
$$;

revoke all on function public.prevent_analytics_events_mutation() from public;
revoke all on function public.prevent_analytics_events_mutation() from anon;
revoke all on function public.prevent_analytics_events_mutation() from authenticated;

create trigger trg_analytics_events_no_update_delete
before update or delete on public.analytics_events
for each row execute function public.prevent_analytics_events_mutation();

alter table public.analytics_consent enable row level security;
alter table public.analytics_events enable row level security;
alter table public.analytics_rate_events enable row level security;

revoke all on table public.analytics_consent from public;
revoke all on table public.analytics_consent from anon;
revoke all on table public.analytics_consent from authenticated;
revoke all on table public.analytics_events from public;
revoke all on table public.analytics_events from anon;
revoke all on table public.analytics_events from authenticated;
revoke all on table public.analytics_rate_events from public;
revoke all on table public.analytics_rate_events from anon;
revoke all on table public.analytics_rate_events from authenticated;

-- Owner may read/update own consent row only.
create policy analytics_consent_select_own
  on public.analytics_consent
  for select
  to authenticated
  using (user_id = auth.uid());

create policy analytics_consent_insert_own
  on public.analytics_consent
  for insert
  to authenticated
  with check (user_id = auth.uid());

create policy analytics_consent_update_own
  on public.analytics_consent
  for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

grant select, insert, update on table public.analytics_consent to authenticated;

-- Allowlisted event names (mirror application taxonomy; keep in sync).
create or replace function public.analytics_event_name_allowed(p_name text)
returns boolean
language sql
immutable
set search_path = public
as $$
  select p_name in (
    'registration_started',
    'registration_completed',
    'player_onboarding_started',
    'player_onboarding_completed',
    'player_profile_completed',
    'profile_share_link_copied',
    'profile_card_png_exported',
    'discovery_consent_enabled',
    'discovery_consent_disabled',
    'organiser_onboarding_started',
    'organiser_workspace_viewed',
    'tournament_directory_viewed',
    'tournament_detail_viewed',
    'tool_opened',
    'tool_completed',
    'analytics_consent_accepted',
    'analytics_consent_declined'
  );
$$;

revoke all on function public.analytics_event_name_allowed(text) from public;
grant execute on function public.analytics_event_name_allowed(text) to authenticated;
grant execute on function public.analytics_event_name_allowed(text) to service_role;

create or replace function public.assert_analytics_rate_limit(
  p_bucket_key text,
  p_limit integer,
  p_window_seconds integer
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
begin
  if p_bucket_key is null or char_length(p_bucket_key) < 8 then
    raise exception 'rate limit bucket invalid' using errcode = 'P0001';
  end if;
  if p_limit < 1 or p_window_seconds < 1 then
    raise exception 'rate limit config invalid' using errcode = 'P0001';
  end if;

  select count(*)::integer into v_count
  from public.analytics_rate_events
  where bucket_key = p_bucket_key
    and created_at > now() - make_interval(secs => p_window_seconds);

  if v_count >= p_limit then
    raise exception 'analytics rate limit exceeded' using errcode = 'P0001';
  end if;

  insert into public.analytics_rate_events (bucket_key) values (p_bucket_key);
end;
$$;

revoke all on function public.assert_analytics_rate_limit(text, integer, integer) from public;
grant execute on function public.assert_analytics_rate_limit(text, integer, integer) to service_role;

-- Authenticated consent upsert (session-bound).
create or replace function public.set_analytics_consent(p_status text)
returns public.analytics_consent
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.analytics_consent;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  if p_status not in ('accepted', 'declined') then
    raise exception 'invalid consent status' using errcode = '22023';
  end if;
  if not exists (
    select 1 from public.app_users au where au.id = v_uid and au.status = 'active'
  ) then
    raise exception 'app user required' using errcode = '42501';
  end if;

  insert into public.analytics_consent (user_id, status, updated_at)
  values (v_uid, p_status, now())
  on conflict (user_id) do update
    set status = excluded.status,
        updated_at = now()
  returning * into v_row;

  return v_row;
end;
$$;

revoke all on function public.set_analytics_consent(text) from public;
grant execute on function public.set_analytics_consent(text) to authenticated;

-- Service-role ingest only (API / server helper). Consent must be enforced in app code
-- before calling; RPC still validates allowlist + shape.
create or replace function public.record_analytics_event(
  p_event_name text,
  p_event_version smallint,
  p_occurred_at timestamptz,
  p_actor_user_id uuid,
  p_anon_id uuid,
  p_session_id uuid,
  p_properties jsonb,
  p_idempotency_key text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  if not public.analytics_event_name_allowed(p_event_name) then
    raise exception 'event name not allowed' using errcode = '22023';
  end if;
  if p_event_version is null or p_event_version < 1 then
    raise exception 'invalid event version' using errcode = '22023';
  end if;
  if p_occurred_at is null then
    raise exception 'occurred_at required' using errcode = '22023';
  end if;
  -- Reject far-future clocks (>5 minutes).
  if p_occurred_at > now() + interval '5 minutes' then
    raise exception 'occurred_at out of range' using errcode = '22023';
  end if;
  -- Reject stale client clocks (>24 hours old) — server may override upstream.
  if p_occurred_at < now() - interval '24 hours' then
    raise exception 'occurred_at too old' using errcode = '22023';
  end if;
  if p_actor_user_id is null and p_anon_id is null then
    raise exception 'actor or anon required' using errcode = '22023';
  end if;
  if p_properties is null or jsonb_typeof(p_properties) <> 'object' then
    raise exception 'properties must be object' using errcode = '22023';
  end if;
  if pg_column_size(p_properties) > 2048 then
    raise exception 'properties too large' using errcode = '22023';
  end if;

  begin
    insert into public.analytics_events (
      event_name,
      event_version,
      occurred_at,
      actor_user_id,
      anon_id,
      session_id,
      properties,
      idempotency_key
    ) values (
      p_event_name,
      p_event_version,
      p_occurred_at,
      p_actor_user_id,
      p_anon_id,
      p_session_id,
      coalesce(p_properties, '{}'::jsonb),
      nullif(p_idempotency_key, '')
    )
    returning id into v_id;
  exception
    when unique_violation then
      -- Idempotent replay: return existing id.
      select id into v_id
      from public.analytics_events
      where idempotency_key = p_idempotency_key
      limit 1;
  end;

  return v_id;
end;
$$;

revoke all on function public.record_analytics_event(
  text, smallint, timestamptz, uuid, uuid, uuid, jsonb, text
) from public;
grant execute on function public.record_analytics_event(
  text, smallint, timestamptz, uuid, uuid, uuid, jsonb, text
) to service_role;

-- Retention purge (callable by authorized server/cron only via service_role).
create or replace function public.purge_analytics_events_older_than(p_days integer)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_deleted integer;
begin
  if p_days is null or p_days < 1 then
    raise exception 'retention days invalid' using errcode = '22023';
  end if;

  perform set_config('app.allow_analytics_purge', 'on', true);

  delete from public.analytics_events
  where recorded_at < now() - make_interval(days => p_days);

  get diagnostics v_deleted = row_count;

  delete from public.analytics_rate_events
  where created_at < now() - make_interval(days => greatest(p_days, 7));

  return v_deleted;
end;
$$;

revoke all on function public.purge_analytics_events_older_than(integer) from public;
grant execute on function public.purge_analytics_events_older_than(integer) to service_role;
