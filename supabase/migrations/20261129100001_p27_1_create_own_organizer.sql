-- P27.1: self-service organiser creation with atomic owner membership.
--
-- Additive only. Does not modify provision_organizer (admin path stays intact).
-- Does not enable tournament writes. Does not grant client INSERT on
-- organizer_members (membership seed happens only inside this SECURITY DEFINER).
--
-- Also extends analytics_event_name_allowed with organiser_creation_completed.

-- §1 Self-service create -------------------------------------------------------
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

  -- Atomic: organiser row + founding owner membership. Role is hard-coded.
  -- created_by is session-derived. trust_state defaults to not_submitted via table.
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
  'P27.1: session-derived self-service organiser create + atomic owner membership. No caller-selected owner/role. Distinct from admin provision_organizer.';

revoke all on function public.create_own_organizer(text, text, text, text, text[], text, text, jsonb) from public;
revoke all on function public.create_own_organizer(text, text, text, text, text[], text, text, jsonb) from anon;
grant execute on function public.create_own_organizer(text, text, text, text, text[], text, text, jsonb) to authenticated;

-- §2 Analytics allowlist extension (P27.1 creation completed) -----------------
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
    'organiser_creation_completed',
    'tournament_directory_viewed',
    'tournament_detail_viewed',
    'tool_opened',
    'tool_completed',
    'analytics_consent_accepted',
    'analytics_consent_declined'
  );
$$;

comment on function public.analytics_event_name_allowed(text) is
  'P26 allowlist (+ P27.1 organiser_creation_completed). Keep in sync with src/features/product-analytics/domain/taxonomy.ts.';
