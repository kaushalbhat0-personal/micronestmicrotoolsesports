-- P27.2 moderated tournament publishing RPCs (local migration — apply only with explicit approval).
--
-- Scope:
--   1. Fix tournament_review_approval_valid so return_to_draft/unpublish/archive
--      decisions (NULL submission_version/content_hash) can validate, using the
--      latest matching decision by the current reviewer (no stale replay).
--   2. DEFINER RPCs: create/update draft, submit, decide (publish/return_to_draft/
--      republish/unpublish), withdraw; plus Super Admin queue + decision list.
--   3. Public search/detail: organizer.verified from organizers.trust_state.
--   4. GRANT SELECT on moderation_decisions to authenticated (RLS policies already
--      exist from P13); INSERT/UPDATE/DELETE remain revoked — writes via RPC only.
--
-- Does NOT flip application write flags. Does NOT enable native registration.
-- Requires organizers.trust_state = 'confirmed' for organiser tournament writes.
-- Self-approval blocked (reviewer must not be organizer_members of target).
--
-- Rollback: revoke execute on new RPCs; restore prior search/get_tournament bodies
-- from 20261112000006; restore validator from 20261113000004; revoke select on
-- moderation_decisions from authenticated.

-- =============================================================================
-- 1. Fix approval validator (P13 gap: NULL version never equals p_version)
-- =============================================================================

create or replace function public.tournament_review_approval_valid(
  p_tournament_id uuid,
  p_decision text,
  p_version int,
  p_hash text,
  p_organizer_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from (
      select d.*
      from public.moderation_decisions d
      where d.tournament_id = p_tournament_id
        and d.decision = p_decision
        and d.reviewer_id is not null
        and d.reviewer_id = (select auth.uid())
      order by d.created_at desc
      limit 1
    ) latest
    where (
        (
          p_decision in ('publish', 'republish')
          and latest.submission_version is not distinct from p_version
          and latest.content_hash is not distinct from p_hash
        )
        or (
          p_decision not in ('publish', 'republish')
          and latest.submission_version is null
          and latest.content_hash is null
        )
      )
      and exists (
        select 1
        from public.platform_admins pa
        join public.app_users au on au.id = pa.user_id
        where pa.user_id = latest.reviewer_id
          and au.status = 'active'
      )
      and not exists (
        select 1
        from public.organizer_members m
        where m.organizer_id = p_organizer_id
          and m.user_id = latest.reviewer_id
      )
  );
$$;

comment on function public.tournament_review_approval_valid(uuid, text, int, text, uuid) is
  'P27.2: latest decision by current auth.uid() must match type; publish/republish version+hash bound; reason-only decisions use NULL binding; active super-admin; no self-review. Trigger-only (revoked from API roles).';

revoke all on function public.tournament_review_approval_valid(uuid, text, int, text, uuid) from public;
revoke all on function public.tournament_review_approval_valid(uuid, text, int, text, uuid) from anon;
revoke all on function public.tournament_review_approval_valid(uuid, text, int, text, uuid) from authenticated;

-- =============================================================================
-- 2. Decision visibility: SELECT grant so existing P13 RLS policies apply
-- =============================================================================

grant select on table public.moderation_decisions to authenticated;

-- =============================================================================
-- 3. Helpers (internal — revoked from API roles)
-- =============================================================================

create or replace function public.resolve_tournament_actor_id()
returns uuid
language plpgsql
stable
security invoker
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  actor uuid;
begin
  if uid is null then
    raise exception 'not authenticated';
  end if;

  select au.id into actor
  from public.app_users au
  where au.id = uid
    and au.status = 'active';

  if actor is null then
    raise exception 'app user required';
  end if;

  return actor;
end;
$$;

revoke all on function public.resolve_tournament_actor_id() from public;
revoke all on function public.resolve_tournament_actor_id() from anon;
revoke all on function public.resolve_tournament_actor_id() from authenticated;

create or replace function public.require_confirmed_organizer_writer(
  p_organizer_id uuid,
  p_actor uuid
)
returns text
language plpgsql
stable
security invoker
set search_path = ''
as $$
declare
  member_role text;
  trust text;
begin
  if p_organizer_id is null or p_actor is null then
    raise exception 'forbidden';
  end if;

  select m.role into member_role
  from public.organizer_members m
  where m.organizer_id = p_organizer_id
    and m.user_id = p_actor;

  if member_role is null or member_role not in ('owner', 'admin', 'editor') then
    raise exception 'forbidden';
  end if;

  select o.trust_state into trust
  from public.organizers o
  where o.id = p_organizer_id;

  if trust is null then
    raise exception 'organizer not found';
  end if;

  if trust is distinct from 'confirmed' then
    raise exception 'organiser verification required';
  end if;

  return member_role;
end;
$$;

revoke all on function public.require_confirmed_organizer_writer(uuid, uuid) from public;
revoke all on function public.require_confirmed_organizer_writer(uuid, uuid) from anon;
revoke all on function public.require_confirmed_organizer_writer(uuid, uuid) from authenticated;

-- =============================================================================
-- 4. create_tournament_draft
-- =============================================================================

create or replace function public.create_tournament_draft(
  p_organizer_id uuid,
  p_slug text,
  p_title text,
  p_game_key text,
  p_region_code text,
  p_format text,
  p_starts_at timestamptz,
  p_ends_at timestamptz,
  p_timezone text,
  p_registration_url text,
  p_description text default null,
  p_entry_fee_minor int default null,
  p_prize_pool_minor int default null,
  p_currency text default null,
  p_contact_instructions text default null,
  p_registration_closes_at timestamptz default null,
  p_eligibility jsonb default null
)
returns public.tournaments
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid;
  org public.organizers;
  kind text;
  slug_clean text;
  reg_url text;
  row_out public.tournaments;
begin
  actor := public.resolve_tournament_actor_id();
  perform public.require_confirmed_organizer_writer(p_organizer_id, actor);

  select * into org
  from public.organizers o
  where o.id = p_organizer_id
  for update;

  if org.id is null then
    raise exception 'organizer not found';
  end if;

  if org.trust_state is distinct from 'confirmed' then
    raise exception 'organiser verification required';
  end if;

  slug_clean := lower(btrim(coalesce(p_slug, '')));
  if slug_clean !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
     or char_length(slug_clean) < 2
     or char_length(slug_clean) > 80 then
    raise exception 'invalid slug';
  end if;

  if p_title is null or char_length(btrim(p_title)) < 2 or char_length(btrim(p_title)) > 120 then
    raise exception 'invalid title';
  end if;

  if p_game_key is distinct from 'bgmi' then
    raise exception 'invalid game';
  end if;

  if p_format is null or p_format not in ('team', 'individual', 'both') then
    raise exception 'invalid format';
  end if;

  if p_starts_at is null or p_ends_at is null or p_ends_at <= p_starts_at then
    raise exception 'invalid schedule';
  end if;

  if p_timezone is null or char_length(btrim(p_timezone)) < 1 or char_length(p_timezone) > 64 then
    raise exception 'invalid timezone';
  end if;

  reg_url := nullif(btrim(coalesce(p_registration_url, '')), '');
  if reg_url is null
     or reg_url !~ '^https://[^[:space:]@]+$'
     or char_length(reg_url) > 2000 then
    raise exception 'registration url required';
  end if;

  if (p_entry_fee_minor is not null or p_prize_pool_minor is not null)
     and (p_currency is null or p_currency !~ '^[A-Z]{3}$') then
    raise exception 'currency required';
  end if;

  kind := case
    when org.organizer_type = 'independent' then 'independent'
    else 'organization'
  end;

  insert into public.tournaments (
    slug,
    title,
    game_key,
    region_code,
    format,
    starts_at,
    ends_at,
    timezone,
    entry_fee_minor,
    prize_pool_minor,
    currency,
    description,
    organizer_kind,
    organizer_name,
    organizer_slug,
    organizer_id,
    lifecycle,
    registration_url,
    contact_instructions,
    registration_closes_at,
    eligibility,
    created_by,
    updated_by
  ) values (
    slug_clean,
    btrim(p_title),
    p_game_key,
    p_region_code,
    p_format,
    p_starts_at,
    p_ends_at,
    btrim(p_timezone),
    p_entry_fee_minor,
    p_prize_pool_minor,
    nullif(btrim(coalesce(p_currency, '')), ''),
    nullif(btrim(coalesce(p_description, '')), ''),
    kind,
    org.name,
    org.slug,
    org.id,
    'draft',
    reg_url,
    nullif(btrim(coalesce(p_contact_instructions, '')), ''),
    p_registration_closes_at,
    p_eligibility,
    actor,
    actor
  )
  returning * into row_out;

  insert into public.admin_audit_logs (
    actor_user_id, action, target_type, target_id, after_state
  ) values (
    actor,
    'tournament.create_draft',
    'tournament',
    row_out.id,
    jsonb_build_object('slug', row_out.slug, 'organizer_id', org.id, 'lifecycle', 'draft')
  );

  return row_out;
exception
  when unique_violation then
    raise exception 'slug already exists';
end;
$$;

revoke all on function public.create_tournament_draft(
  uuid, text, text, text, text, text, timestamptz, timestamptz, text, text,
  text, int, int, text, text, timestamptz, jsonb
) from public;
revoke all on function public.create_tournament_draft(
  uuid, text, text, text, text, text, timestamptz, timestamptz, text, text,
  text, int, int, text, text, timestamptz, jsonb
) from anon;
grant execute on function public.create_tournament_draft(
  uuid, text, text, text, text, text, timestamptz, timestamptz, text, text,
  text, int, int, text, text, timestamptz, jsonb
) to authenticated;

comment on function public.create_tournament_draft(
  uuid, text, text, text, text, text, timestamptz, timestamptz, text, text,
  text, int, int, text, text, timestamptz, jsonb
) is
  'P27.2: confirmed organiser member creates a draft. Membership+trust resolved server-side. External https registration URL required.';

-- =============================================================================
-- 5. update_tournament_draft (draft or unpublished only)
-- =============================================================================

create or replace function public.update_tournament_draft(
  p_tournament_id uuid,
  p_title text,
  p_region_code text,
  p_format text,
  p_starts_at timestamptz,
  p_ends_at timestamptz,
  p_timezone text,
  p_registration_url text,
  p_description text default null,
  p_entry_fee_minor int default null,
  p_prize_pool_minor int default null,
  p_currency text default null,
  p_contact_instructions text default null,
  p_registration_closes_at timestamptz default null,
  p_eligibility jsonb default null
)
returns public.tournaments
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid;
  existing public.tournaments;
  reg_url text;
  updated_rows integer;
  row_out public.tournaments;
begin
  actor := public.resolve_tournament_actor_id();

  select * into existing
  from public.tournaments t
  where t.id = p_tournament_id
  for update;

  if existing.id is null then
    raise exception 'tournament not found';
  end if;

  if existing.organizer_id is null then
    raise exception 'forbidden';
  end if;

  perform public.require_confirmed_organizer_writer(existing.organizer_id, actor);

  if existing.lifecycle not in ('draft', 'unpublished') then
    raise exception 'tournament not editable in current lifecycle';
  end if;

  if p_title is null or char_length(btrim(p_title)) < 2 or char_length(btrim(p_title)) > 120 then
    raise exception 'invalid title';
  end if;

  if p_format is null or p_format not in ('team', 'individual', 'both') then
    raise exception 'invalid format';
  end if;

  if p_starts_at is null or p_ends_at is null or p_ends_at <= p_starts_at then
    raise exception 'invalid schedule';
  end if;

  if p_timezone is null or char_length(btrim(p_timezone)) < 1 or char_length(p_timezone) > 64 then
    raise exception 'invalid timezone';
  end if;

  reg_url := nullif(btrim(coalesce(p_registration_url, '')), '');
  if reg_url is null
     or reg_url !~ '^https://[^[:space:]@]+$'
     or char_length(reg_url) > 2000 then
    raise exception 'registration url required';
  end if;

  if (p_entry_fee_minor is not null or p_prize_pool_minor is not null)
     and (p_currency is null or p_currency !~ '^[A-Z]{3}$') then
    raise exception 'currency required';
  end if;

  update public.tournaments t
  set
    title = btrim(p_title),
    region_code = p_region_code,
    format = p_format,
    starts_at = p_starts_at,
    ends_at = p_ends_at,
    timezone = btrim(p_timezone),
    entry_fee_minor = p_entry_fee_minor,
    prize_pool_minor = p_prize_pool_minor,
    currency = nullif(btrim(coalesce(p_currency, '')), ''),
    description = nullif(btrim(coalesce(p_description, '')), ''),
    registration_url = reg_url,
    contact_instructions = nullif(btrim(coalesce(p_contact_instructions, '')), ''),
    registration_closes_at = p_registration_closes_at,
    eligibility = p_eligibility,
    updated_by = actor,
    updated_at = now()
  where t.id = p_tournament_id
    and t.lifecycle in ('draft', 'unpublished')
  returning * into row_out;

  get diagnostics updated_rows = row_count;
  if updated_rows = 0 or row_out.id is null then
    raise exception 'concurrent edit conflict';
  end if;

  return row_out;
end;
$$;

revoke all on function public.update_tournament_draft(
  uuid, text, text, text, timestamptz, timestamptz, text, text,
  text, int, int, text, text, timestamptz, jsonb
) from public;
revoke all on function public.update_tournament_draft(
  uuid, text, text, text, timestamptz, timestamptz, text, text,
  text, int, int, text, text, timestamptz, jsonb
) from anon;
grant execute on function public.update_tournament_draft(
  uuid, text, text, text, timestamptz, timestamptz, text, text,
  text, int, int, text, text, timestamptz, jsonb
) to authenticated;

comment on function public.update_tournament_draft(
  uuid, text, text, text, timestamptz, timestamptz, text, text,
  text, int, int, text, text, timestamptz, jsonb
) is
  'P27.2: confirmed member updates draft or unpublished tournament content. Slug/game/organizer immutable. Submitted/published locked.';

-- =============================================================================
-- 6. submit_tournament_for_review
-- =============================================================================

create or replace function public.submit_tournament_for_review(p_tournament_id uuid)
returns public.tournaments
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid;
  existing public.tournaments;
  updated_rows integer;
  row_out public.tournaments;
begin
  actor := public.resolve_tournament_actor_id();

  select * into existing
  from public.tournaments t
  where t.id = p_tournament_id
  for update;

  if existing.id is null then
    raise exception 'tournament not found';
  end if;

  if existing.organizer_id is null then
    raise exception 'forbidden';
  end if;

  perform public.require_confirmed_organizer_writer(existing.organizer_id, actor);

  if existing.lifecycle is distinct from 'draft' then
    raise exception 'duplicate submission blocked';
  end if;

  if existing.registration_url is null
     or existing.registration_url !~ '^https://[^[:space:]@]+$' then
    raise exception 'registration url required';
  end if;

  update public.tournaments t
  set
    lifecycle = 'submitted',
    updated_by = actor,
    updated_at = now()
  where t.id = p_tournament_id
    and t.lifecycle = 'draft'
  returning * into row_out;

  get diagnostics updated_rows = row_count;
  if updated_rows = 0 or row_out.id is null then
    raise exception 'concurrent submission conflict';
  end if;

  insert into public.admin_audit_logs (
    actor_user_id, action, target_type, target_id, after_state
  ) values (
    actor,
    'tournament.submit',
    'tournament',
    row_out.id,
    jsonb_build_object(
      'lifecycle', 'submitted',
      'submission_version', row_out.submission_version
    )
  );

  return row_out;
end;
$$;

revoke all on function public.submit_tournament_for_review(uuid) from public;
revoke all on function public.submit_tournament_for_review(uuid) from anon;
grant execute on function public.submit_tournament_for_review(uuid) to authenticated;

comment on function public.submit_tournament_for_review(uuid) is
  'P27.2: confirmed member submits draft → submitted. Bumps submission_version via lifecycle trigger. Duplicate submit blocked.';

-- =============================================================================
-- 7. decide_tournament_moderation (Super Admin)
-- =============================================================================

create or replace function public.decide_tournament_moderation(
  p_tournament_id uuid,
  p_decision text,
  p_reason text
)
returns public.tournaments
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid;
  existing public.tournaments;
  reason_clean text;
  content_hash text;
  from_life text;
  to_life text;
  bind_version int;
  bind_hash text;
  updated_rows integer;
  row_out public.tournaments;
  audit_action text;
begin
  actor := public.resolve_tournament_actor_id();

  if not public.is_super_admin() then
    raise exception 'forbidden';
  end if;

  if p_decision is null
     or p_decision not in ('publish', 'return_to_draft', 'republish', 'unpublish') then
    raise exception 'invalid decision';
  end if;

  reason_clean := nullif(btrim(coalesce(p_reason, '')), '');
  if reason_clean is null
     or char_length(reason_clean) < 5
     or char_length(reason_clean) > 500 then
    raise exception 'reason required';
  end if;

  select * into existing
  from public.tournaments t
  where t.id = p_tournament_id
  for update;

  if existing.id is null then
    raise exception 'tournament not found';
  end if;

  if existing.organizer_id is null then
    raise exception 'organizer required';
  end if;

  -- Self-approval: Super Admin who is also a member of the organiser cannot decide.
  if exists (
    select 1
    from public.organizer_members m
    where m.organizer_id = existing.organizer_id
      and m.user_id = actor
  ) then
    raise exception 'cannot review own tournament';
  end if;

  from_life := existing.lifecycle;

  if p_decision = 'publish' then
    if from_life is distinct from 'submitted' then
      raise exception 'invalid transition';
    end if;
    to_life := 'published';
    content_hash := public.tournament_content_hash(
      existing.title, existing.game_key, existing.region_code, existing.format,
      existing.starts_at, existing.ends_at, existing.timezone,
      existing.entry_fee_minor, existing.prize_pool_minor, existing.currency,
      existing.description, existing.organizer_kind, existing.organizer_name,
      existing.organizer_slug, existing.organizer_id, existing.registration_url,
      existing.contact_instructions, existing.registration_closes_at, existing.eligibility
    );
    bind_version := existing.submission_version;
    bind_hash := content_hash;
    audit_action := 'tournament.publish';

  elsif p_decision = 'return_to_draft' then
    if from_life is distinct from 'submitted' then
      raise exception 'invalid transition';
    end if;
    to_life := 'draft';
    bind_version := null;
    bind_hash := null;
    audit_action := 'tournament.return_draft';

  elsif p_decision = 'republish' then
    if from_life is distinct from 'unpublished' then
      raise exception 'invalid transition';
    end if;
    to_life := 'published';
    content_hash := public.tournament_content_hash(
      existing.title, existing.game_key, existing.region_code, existing.format,
      existing.starts_at, existing.ends_at, existing.timezone,
      existing.entry_fee_minor, existing.prize_pool_minor, existing.currency,
      existing.description, existing.organizer_kind, existing.organizer_name,
      existing.organizer_slug, existing.organizer_id, existing.registration_url,
      existing.contact_instructions, existing.registration_closes_at, existing.eligibility
    );
    bind_version := existing.submission_version;
    bind_hash := content_hash;
    audit_action := 'tournament.republish';

  else
    -- unpublish
    if from_life is distinct from 'published' then
      raise exception 'invalid transition';
    end if;
    to_life := 'unpublished';
    bind_version := null;
    bind_hash := null;
    audit_action := 'tournament.unpublish';
  end if;

  insert into public.moderation_decisions (
    tournament_id,
    decision,
    from_lifecycle,
    to_lifecycle,
    reason,
    reviewer_id,
    content_hash,
    submission_version
  ) values (
    existing.id,
    p_decision,
    from_life,
    to_life,
    reason_clean,
    actor,
    bind_hash,
    bind_version
  );

  if p_decision in ('publish', 'republish') then
    update public.tournaments t
    set
      lifecycle = to_life,
      published_at = coalesce(t.published_at, now()),
      updated_by = actor,
      updated_at = now()
    where t.id = p_tournament_id
      and t.lifecycle = from_life
    returning * into row_out;
  else
    update public.tournaments t
    set
      lifecycle = to_life,
      updated_by = actor,
      updated_at = now()
    where t.id = p_tournament_id
      and t.lifecycle = from_life
    returning * into row_out;
  end if;

  get diagnostics updated_rows = row_count;
  if updated_rows = 0 or row_out.id is null then
    raise exception 'concurrent decision conflict';
  end if;

  insert into public.admin_audit_logs (
    actor_user_id, action, target_type, target_id, reason, after_state
  ) values (
    actor,
    audit_action,
    'tournament',
    row_out.id,
    reason_clean,
    jsonb_build_object(
      'decision', p_decision,
      'from_lifecycle', from_life,
      'to_lifecycle', to_life,
      'submission_version', row_out.submission_version
    )
  );

  return row_out;
end;
$$;

revoke all on function public.decide_tournament_moderation(uuid, text, text) from public;
revoke all on function public.decide_tournament_moderation(uuid, text, text) from anon;
grant execute on function public.decide_tournament_moderation(uuid, text, text) to authenticated;

comment on function public.decide_tournament_moderation(uuid, text, text) is
  'P27.2 Super Admin tournament decide. Reason required. Self-approval banned. Inserts moderation_decisions then status-gated lifecycle update. Sets published_at on publish/republish.';

-- =============================================================================
-- 8. withdraw_tournament (organiser owner/admin — not editor)
-- =============================================================================

create or replace function public.withdraw_tournament(
  p_tournament_id uuid,
  p_reason text
)
returns public.tournaments
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid;
  member_role text;
  existing public.tournaments;
  reason_clean text;
  updated_rows integer;
  row_out public.tournaments;
begin
  actor := public.resolve_tournament_actor_id();

  reason_clean := nullif(btrim(coalesce(p_reason, '')), '');
  if reason_clean is null
     or char_length(reason_clean) < 5
     or char_length(reason_clean) > 500 then
    raise exception 'reason required';
  end if;

  select * into existing
  from public.tournaments t
  where t.id = p_tournament_id
  for update;

  if existing.id is null then
    raise exception 'tournament not found';
  end if;

  if existing.organizer_id is null then
    raise exception 'forbidden';
  end if;

  member_role := public.require_confirmed_organizer_writer(existing.organizer_id, actor);
  if member_role not in ('owner', 'admin') then
    raise exception 'forbidden';
  end if;

  if existing.lifecycle is distinct from 'published' then
    raise exception 'tournament is not published';
  end if;

  update public.tournaments t
  set
    lifecycle = 'unpublished',
    updated_by = actor,
    updated_at = now()
  where t.id = p_tournament_id
    and t.lifecycle = 'published'
  returning * into row_out;

  get diagnostics updated_rows = row_count;
  if updated_rows = 0 or row_out.id is null then
    raise exception 'concurrent withdraw conflict';
  end if;

  insert into public.admin_audit_logs (
    actor_user_id, action, target_type, target_id, reason, after_state
  ) values (
    actor,
    'tournament.withdraw',
    'tournament',
    row_out.id,
    reason_clean,
    jsonb_build_object('lifecycle', 'unpublished')
  );

  return row_out;
end;
$$;

revoke all on function public.withdraw_tournament(uuid, text) from public;
revoke all on function public.withdraw_tournament(uuid, text) from anon;
grant execute on function public.withdraw_tournament(uuid, text) to authenticated;

comment on function public.withdraw_tournament(uuid, text) is
  'P27.2: confirmed owner/admin withdraws published → unpublished with required reason. Editors cannot withdraw.';

-- =============================================================================
-- 9. list_submitted_tournaments_for_moderation (Super Admin queue)
-- =============================================================================

create or replace function public.list_submitted_tournaments_for_moderation(
  p_limit integer default 50
)
returns setof public.tournaments
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  lim integer := least(greatest(coalesce(p_limit, 50), 1), 100);
begin
  perform public.resolve_tournament_actor_id();
  if not public.is_super_admin() then
    raise exception 'forbidden';
  end if;

  return query
  select t.*
  from public.tournaments t
  where t.lifecycle = 'submitted'
  order by t.updated_at asc
  limit lim;
end;
$$;

revoke all on function public.list_submitted_tournaments_for_moderation(integer) from public;
revoke all on function public.list_submitted_tournaments_for_moderation(integer) from anon;
grant execute on function public.list_submitted_tournaments_for_moderation(integer) to authenticated;

-- =============================================================================
-- 10. list_tournament_moderation_decisions
-- =============================================================================

create or replace function public.list_tournament_moderation_decisions(
  p_tournament_id uuid,
  p_limit integer default 50
)
returns setof public.moderation_decisions
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  actor uuid;
  lim integer := least(greatest(coalesce(p_limit, 50), 1), 100);
  org_id uuid;
  allowed boolean := false;
begin
  actor := public.resolve_tournament_actor_id();

  select t.organizer_id into org_id
  from public.tournaments t
  where t.id = p_tournament_id;

  if org_id is null and not exists (
    select 1 from public.tournaments t where t.id = p_tournament_id
  ) then
    raise exception 'tournament not found';
  end if;

  if public.is_super_admin() then
    allowed := true;
  elsif org_id is not null and exists (
    select 1
    from public.organizer_members m
    where m.organizer_id = org_id
      and m.user_id = actor
  ) then
    allowed := true;
  end if;

  if not allowed then
    raise exception 'forbidden';
  end if;

  return query
  select d.*
  from public.moderation_decisions d
  where d.tournament_id = p_tournament_id
  order by d.created_at desc
  limit lim;
end;
$$;

revoke all on function public.list_tournament_moderation_decisions(uuid, integer) from public;
revoke all on function public.list_tournament_moderation_decisions(uuid, integer) from anon;
grant execute on function public.list_tournament_moderation_decisions(uuid, integer) to authenticated;

comment on function public.list_tournament_moderation_decisions(uuid, integer) is
  'P27.2: Super Admin or organiser member may list decisions for a tournament. Append-only history.';

-- =============================================================================
-- 11. Public RPCs — verified badge from trust_state
-- =============================================================================

create or replace function public.search_tournaments(
  p_game text default null,
  p_region text default null,
  p_status text default null,
  p_query text default null,
  p_limit int default 24,
  p_offset int default 0
)
returns table (
  slug text,
  title text,
  game_key text,
  region_code text,
  format text,
  starts_at timestamptz,
  ends_at timestamptz,
  timezone text,
  entry_fee jsonb,
  prize_pool jsonb,
  organizer jsonb,
  lifecycle text,
  registration_url text,
  registration_closes_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_now timestamptz := now();
begin
  return query
  select
    t.slug,
    t.title,
    t.game_key,
    t.region_code,
    t.format,
    t.starts_at,
    t.ends_at,
    t.timezone,
    case
      when t.entry_fee_minor is null then null
      else jsonb_build_object('amountMinor', t.entry_fee_minor, 'currency', t.currency)
    end as entry_fee,
    case
      when t.prize_pool_minor is null then null
      else jsonb_build_object('amountMinor', t.prize_pool_minor, 'currency', t.currency)
    end as prize_pool,
    case
      when t.organizer_id is not null then jsonb_build_object(
        'kind', case when t.organizer_kind = 'organization' then 'organization' else 'independent' end,
        'name', coalesce((select o.name from public.organizers o where o.id = t.organizer_id), t.organizer_name),
        'slug', (select o.slug from public.organizers o where o.id = t.organizer_id),
        'verified', coalesce(
          (select o.trust_state = 'confirmed' from public.organizers o where o.id = t.organizer_id),
          false
        )
      )
      else jsonb_build_object(
        'kind', case when t.organizer_kind = 'organization' then 'organization' else 'independent' end,
        'name', t.organizer_name,
        'slug', t.organizer_slug,
        'verified', false
      )
    end as organizer,
    t.lifecycle,
    t.registration_url,
    t.registration_closes_at
  from public.tournaments t
  where t.lifecycle = 'published'
    and (p_game is null or t.game_key = p_game)
    and (p_region is null or t.region_code = p_region)
    and (
      p_status is null
      or (
        case
          when v_now < t.starts_at then 'upcoming'
          when v_now < t.ends_at then 'ongoing'
          else 'completed'
        end
      ) = p_status
    )
    and (
      p_query is null
      or t.title ilike '%' || replace(replace(replace(trim(both from p_query), '\', '\\'), '%', '\%'), '_', '\_') || '%' escape '\'
    )
  order by t.starts_at asc
  limit least(greatest(p_limit, 1), 60)
  offset least(greatest(p_offset, 0), 1000);
end;
$$;

comment on function public.search_tournaments(text, text, text, text, int, int) is
  'P27.2 masked tournament directory: published only. organizer.verified derived from organizers.trust_state = confirmed.';

create or replace function public.get_tournament_by_slug(p_slug text)
returns table (
  slug text,
  title text,
  game_key text,
  region_code text,
  format text,
  starts_at timestamptz,
  ends_at timestamptz,
  timezone text,
  entry_fee jsonb,
  prize_pool jsonb,
  organizer jsonb,
  lifecycle text,
  registration_url text,
  registration_closes_at timestamptz,
  description text,
  contact_instructions text,
  eligibility jsonb
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  return query
  select
    t.slug,
    t.title,
    t.game_key,
    t.region_code,
    t.format,
    t.starts_at,
    t.ends_at,
    t.timezone,
    case
      when t.entry_fee_minor is null then null
      else jsonb_build_object('amountMinor', t.entry_fee_minor, 'currency', t.currency)
    end,
    case
      when t.prize_pool_minor is null then null
      else jsonb_build_object('amountMinor', t.prize_pool_minor, 'currency', t.currency)
    end,
    case
      when t.organizer_id is not null then jsonb_build_object(
        'kind', case when t.organizer_kind = 'organization' then 'organization' else 'independent' end,
        'name', coalesce((select o.name from public.organizers o where o.id = t.organizer_id), t.organizer_name),
        'slug', (select o.slug from public.organizers o where o.id = t.organizer_id),
        'verified', coalesce(
          (select o.trust_state = 'confirmed' from public.organizers o where o.id = t.organizer_id),
          false
        )
      )
      else jsonb_build_object(
        'kind', case when t.organizer_kind = 'organization' then 'organization' else 'independent' end,
        'name', t.organizer_name,
        'slug', t.organizer_slug,
        'verified', false
      )
    end,
    t.lifecycle,
    t.registration_url,
    t.registration_closes_at,
    t.description,
    t.contact_instructions,
    t.eligibility
  from public.tournaments t
  where t.slug = lower(trim(both from p_slug)) and t.lifecycle = 'published'
  limit 1;
end;
$$;

comment on function public.get_tournament_by_slug(text) is
  'P27.2 masked tournament detail: published only. organizer.verified from trust_state. Missing/unpublished → zero rows.';

revoke all on function public.search_tournaments(text, text, text, text, int, int) from public;
grant execute on function public.search_tournaments(text, text, text, text, int, int) to anon, authenticated;

revoke all on function public.get_tournament_by_slug(text) from public;
grant execute on function public.get_tournament_by_slug(text) to anon, authenticated;
