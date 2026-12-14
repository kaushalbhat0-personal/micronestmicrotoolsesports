-- P29.2: player privacy and authorization hardening.
-- Additive replacements only. No table drops, no RLS widening, no public
-- projection change. Production apply is a later authorized step.
--
-- A. Roster search returns only active, complete, discoverable players.
-- B. Ownership rate limits are enforced inside DEFINER RPCs/triggers using
--    the existing thresholds. Caller-supplied limit/window values are ignored.
-- C. Player-only accounts cannot create organisers through create_own_organizer.

-- =============================================================================
-- A. Roster search privacy
-- =============================================================================

create or replace function public.search_fragix_players_for_roster(p_query text)
returns table (
  user_id uuid,
  handle text,
  display_name text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_q text := pg_catalog.lower(pg_catalog.btrim(coalesce(p_query, '')));
  v_like text;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.app_users as au
    where au.id = v_uid
      and au.status = 'active'
  ) then
    raise exception 'not authorized' using errcode = '42501';
  end if;

  if pg_catalog.char_length(v_q) < 2 or pg_catalog.char_length(v_q) > 32 then
    return;
  end if;

  -- Escape LIKE wildcards so '%' / '_' cannot enumerate the directory.
  v_like := pg_catalog.replace(
    pg_catalog.replace(
      pg_catalog.replace(v_q, '\', '\\'),
      '%',
      '\%'
    ),
    '_',
    '\_'
  );

  return query
  select
    p.user_id,
    p.handle,
    p.display_name
  from public.player_profiles as p
  inner join public.app_users as au
    on au.id = p.user_id
   and au.status = 'active'
  where p.is_discoverable = true
    and public.player_profile_is_complete(p.user_id)
    and (
      pg_catalog.lower(p.handle) like v_like || '%' escape '\'
      or pg_catalog.lower(p.display_name) like '%' || v_like || '%' escape '\'
    )
  order by p.handle asc
  limit 20;
end;
$$;

comment on function public.search_fragix_players_for_roster(text) is
  'P29.2: authenticated roster search for active, complete, discoverable players. Returns handle/display_name only. LIKE wildcards are escaped.';

revoke all on function public.search_fragix_players_for_roster(text) from public;
revoke all on function public.search_fragix_players_for_roster(text) from anon;
grant execute on function public.search_fragix_players_for_roster(text) to authenticated;

-- Existing team members remain visible through the member-gated roster RPC.
-- list_team_roster_public is intentionally unchanged.

-- =============================================================================
-- B. Ownership rate limits at the database boundary
-- Existing thresholds (do not invent new policy):
--   create_case  5 / 3600s
--   upload      10 / 900s
--   submit       5 / 3600s
--   withdraw    20 / 3600s
--   signed_url  30 / 900s
-- =============================================================================

create or replace function public.assert_bgmi_ownership_rate_limit(
  p_event_type text,
  p_limit integer,
  p_window_seconds integer
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  cnt integer;
  v_limit integer;
  v_window integer;
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  -- Caller-supplied p_limit / p_window_seconds are ignored. Thresholds are
  -- fixed here so PostgREST cannot inflate or disable the limit.
  if p_event_type = 'create_case' then
    v_limit := 5;
    v_window := 3600;
  elsif p_event_type = 'upload' then
    v_limit := 10;
    v_window := 900;
  elsif p_event_type = 'submit' then
    v_limit := 5;
    v_window := 3600;
  elsif p_event_type = 'withdraw' then
    v_limit := 20;
    v_window := 3600;
  elsif p_event_type = 'signed_url' then
    v_limit := 30;
    v_window := 900;
  else
    raise exception 'invalid event type' using errcode = '22023';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(uid::text || ':' || p_event_type, 0)
  );

  select pg_catalog.count(*)::integer into cnt
  from public.player_bgmi_ownership_rate_events as e
  where e.player_id = uid
    and e.event_type = p_event_type
    and e.created_at > pg_catalog.now() - pg_catalog.make_interval(secs => v_window);

  if cnt >= v_limit then
    raise exception 'rate limit exceeded' using errcode = 'P0001';
  end if;

  insert into public.player_bgmi_ownership_rate_events (player_id, event_type)
  values (uid, p_event_type);
end;
$$;

comment on function public.assert_bgmi_ownership_rate_limit(text, integer, integer) is
  'P29.2: session-bound ownership rate limit. Ignores caller limit/window. Uses advisory lock for concurrent requests. Rate-event rows stay unreadable to clients.';

revoke all on function public.assert_bgmi_ownership_rate_limit(text, integer, integer) from public;
revoke all on function public.assert_bgmi_ownership_rate_limit(text, integer, integer) from anon;
grant execute on function public.assert_bgmi_ownership_rate_limit(text, integer, integer) to authenticated;

create or replace function public.tg_bgmi_ownership_rate_limit_create_case()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.assert_bgmi_ownership_rate_limit('create_case', 5, 3600);
  return new;
end;
$$;

create or replace function public.tg_bgmi_ownership_rate_limit_upload()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.assert_bgmi_ownership_rate_limit('upload', 10, 900);
  return new;
end;
$$;

drop trigger if exists trg_bgmi_ownership_rate_limit_create_case
  on public.player_bgmi_ownership_cases;
create trigger trg_bgmi_ownership_rate_limit_create_case
before insert on public.player_bgmi_ownership_cases
for each row execute function public.tg_bgmi_ownership_rate_limit_create_case();

drop trigger if exists trg_bgmi_ownership_rate_limit_upload
  on public.player_bgmi_ownership_evidence;
create trigger trg_bgmi_ownership_rate_limit_upload
before insert on public.player_bgmi_ownership_evidence
for each row execute function public.tg_bgmi_ownership_rate_limit_upload();

revoke all on function public.tg_bgmi_ownership_rate_limit_create_case() from public, anon, authenticated;
revoke all on function public.tg_bgmi_ownership_rate_limit_upload() from public, anon, authenticated;

create or replace function public.submit_player_bgmi_ownership_case(p_case_id uuid)
returns public.player_bgmi_ownership_cases
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  live_id text;
  row_out public.player_bgmi_ownership_cases;
  ev_count integer;
begin
  if uid is null then
    raise exception 'not authenticated';
  end if;

  if not exists (
    select 1 from public.app_users au where au.id = uid and au.status = 'active'
  ) then
    raise exception 'account not active';
  end if;

  select pgp.game_user_id into live_id
  from public.player_game_profiles pgp
  where pgp.player_user_id = uid and pgp.game_key = 'bgmi';

  if live_id is null or char_length(btrim(live_id)) < 4 then
    raise exception 'bgmi player id required';
  end if;

  select count(*)::integer into ev_count
  from public.player_bgmi_ownership_evidence e
  where e.case_id = p_case_id and e.player_id = uid;

  if ev_count < 1 or ev_count > 2 then
    raise exception 'evidence count invalid';
  end if;

  if not exists (
    select 1
    from public.player_bgmi_ownership_cases c
    where c.id = p_case_id
      and c.player_id = uid
      and c.status = 'draft'
  ) then
    raise exception 'case not submittable';
  end if;

  perform public.assert_bgmi_ownership_rate_limit('submit', 5, 3600);

  perform set_config('micronest.bgmi_ownership_allow_submit', '1', true);

  update public.player_bgmi_ownership_cases c
    set status = 'pending_review',
        claimed_game_user_id = live_id,
        identity_mismatch = false,
        submitted_at = now(),
        evidence_count = ev_count
    where c.id = p_case_id
      and c.player_id = uid
      and c.status = 'draft'
    returning * into row_out;

  if row_out.id is null then
    raise exception 'case not submittable';
  end if;

  return row_out;
end;
$$;

revoke all on function public.submit_player_bgmi_ownership_case(uuid) from public;
grant execute on function public.submit_player_bgmi_ownership_case(uuid) to authenticated;

create or replace function public.withdraw_player_bgmi_ownership_case(p_case_id uuid)
returns table (
  case_id uuid,
  storage_path text,
  already_withdrawn boolean
)
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  cur_status text;
  paths text[];
begin
  if uid is null then
    raise exception 'not authenticated';
  end if;

  select c.status into cur_status
  from public.player_bgmi_ownership_cases c
  where c.id = p_case_id and c.player_id = uid
  for update;

  if cur_status is null then
    raise exception 'case not found';
  end if;

  if cur_status = 'withdrawn' then
    return;
  end if;

  if cur_status not in ('draft', 'pending_review', 'id_mismatch') then
    raise exception 'case not withdrawable';
  end if;

  perform public.assert_bgmi_ownership_rate_limit('withdraw', 20, 3600);

  select coalesce(array_agg(e.storage_path), '{}') into paths
  from public.player_bgmi_ownership_evidence e
  where e.case_id = p_case_id and e.player_id = uid;

  perform set_config('micronest.bgmi_ownership_allow_withdraw', '1', true);
  perform set_config('micronest.bgmi_ownership_allow_claim_clear', '1', true);

  update public.player_bgmi_ownership_cases c
    set status = 'withdrawn',
        withdrawn_at = coalesce(c.withdrawn_at, now()),
        claimed_game_user_id = null,
        identity_mismatch = false,
        evidence_count = 0
    where c.id = p_case_id and c.player_id = uid;

  delete from public.player_bgmi_ownership_evidence e
  where e.case_id = p_case_id and e.player_id = uid;

  return query
    select p_case_id, p.path, false
    from unnest(paths) as p(path);
end;
$$;

revoke all on function public.withdraw_player_bgmi_ownership_case(uuid) from public;
grant execute on function public.withdraw_player_bgmi_ownership_case(uuid) to authenticated;

-- Rate-event table remains without client grants.
revoke all on table public.player_bgmi_ownership_rate_events from public, anon, authenticated;

-- =============================================================================
-- C. Player-only accounts cannot self-create organisers
-- =============================================================================

create or replace function public.create_own_organizer(
  p_slug text,
  p_name text,
  p_region_code text,
  p_organizer_type text,
  p_game_keys text[],
  p_description text default null,
  p_website_url text default null,
  p_social_links jsonb default null
)
returns table (id uuid, slug text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
  v_slug text;
  v_name text;
  v_description text;
  v_website text;
  v_social jsonb;
  v_key text;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.app_users au
    where au.id = v_uid and au.status = 'active'
  ) then
    raise exception 'account not active' using errcode = '42501';
  end if;

  if not exists (
    select 1 from auth.users u
    where u.id = v_uid and u.email_confirmed_at is not null
  ) then
    raise exception 'email not verified' using errcode = '42501';
  end if;

  -- Player-only accounts stay in the player portal. Existing organiser
  -- memberships continue to create additional organiser profiles.
  if exists (
    select 1 from public.player_profiles pp where pp.user_id = v_uid
  ) and not exists (
    select 1 from public.organizer_members om where om.user_id = v_uid
  ) then
    raise exception 'not authorized' using errcode = '42501';
  end if;

  v_slug := lower(trim(both from coalesce(p_slug, '')));
  if v_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
     or char_length(v_slug) < 2
     or char_length(v_slug) > 80 then
    raise exception 'invalid organizer slug' using errcode = '22023';
  end if;

  v_name := trim(both from coalesce(p_name, ''));
  if char_length(v_name) < 2 or char_length(v_name) > 80 then
    raise exception 'invalid organizer name' using errcode = '22023';
  end if;

  if p_region_code is null or char_length(trim(both from p_region_code)) = 0 then
    raise exception 'invalid region' using errcode = '22023';
  end if;

  if p_organizer_type is null
     or p_organizer_type not in ('independent', 'organization', 'professional') then
    raise exception 'invalid organizer type' using errcode = '22023';
  end if;

  if p_game_keys is null
     or coalesce(array_length(p_game_keys, 1), 0) < 1
     or coalesce(array_length(p_game_keys, 1), 0) > 8 then
    raise exception 'invalid game keys' using errcode = '22023';
  end if;

  foreach v_key in array p_game_keys loop
    if not exists (select 1 from public.games g where g.key = v_key) then
      raise exception 'unknown game key' using errcode = '22023';
    end if;
  end loop;

  v_description := nullif(btrim(coalesce(p_description, '')), '');
  if v_description is not null and char_length(v_description) > 1000 then
    raise exception 'invalid description' using errcode = '22023';
  end if;

  v_website := nullif(btrim(coalesce(p_website_url, '')), '');
  if v_website is not null then
    if v_website !~ '^https://[^[:space:]@]+$' or char_length(v_website) > 2000 then
      raise exception 'invalid website url' using errcode = '22023';
    end if;
  end if;

  if p_social_links is null or p_social_links = 'null'::jsonb then
    v_social := null;
  elsif jsonb_typeof(p_social_links) <> 'array' then
    raise exception 'invalid social links' using errcode = '22023';
  elsif jsonb_array_length(p_social_links) > 8 then
    raise exception 'invalid social links' using errcode = '22023';
  else
    v_social := p_social_links;
  end if;

  insert into public.organizers (
    slug,
    name,
    description,
    region_code,
    organizer_type,
    game_keys,
    website_url,
    social_links,
    created_by
  ) values (
    v_slug,
    v_name,
    v_description,
    trim(both from p_region_code),
    p_organizer_type,
    p_game_keys,
    v_website,
    v_social,
    v_uid
  )
  returning public.organizers.id, public.organizers.slug into v_id, v_slug;

  insert into public.organizer_members (organizer_id, user_id, role)
  values (v_id, v_uid, 'owner');

  return query select v_id, v_slug;
exception
  when unique_violation then
    raise exception 'slug conflict' using errcode = '23505';
end;
$$;

comment on function public.create_own_organizer(text, text, text, text, text[], text, text, jsonb) is
  'P29.2: session-derived organiser create. Player-only accounts without organiser membership are denied. Existing organiser members continue.';

revoke all on function public.create_own_organizer(text, text, text, text, text[], text, text, jsonb) from public;
revoke all on function public.create_own_organizer(text, text, text, text, text[], text, text, jsonb) from anon;
grant execute on function public.create_own_organizer(text, text, text, text, text[], text, text, jsonb) to authenticated;
