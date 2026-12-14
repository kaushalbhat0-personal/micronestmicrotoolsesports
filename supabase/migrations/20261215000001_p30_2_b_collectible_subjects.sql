-- P30.2-B — Collectible subject registry + historical player curation
-- Local migration draft. Production apply is NOT authorized in this phase.
--
-- Scope:
--   1. collectibles_runtime — curated-writes kill switch (DB-level)
--   2. historical_players — curated identities without FRAGIX accounts
--   3. collectible_subjects — XOR community|historical subject registry
--   4. likeness_permissions + collectible_permission_evidence — private
--   5. collectible_subject_card_links — secure subject↔ tcg_player_cards
--   6. collectible_duplicate_reviews — admin duplicate review (no auto-merge)
--   7. collectible_curation_audit — append-only
--   8. Super Admin DEFINER RPCs (is_super_admin + empty search_path)
--
-- Reuses: app_users, player_profiles, tcg_editions, tcg_player_cards,
--         private-verification bucket pattern (server-minted signed URLs).
-- Storage: Super Admin policies allow ONLY exact evidence paths
--   collectibles/{subjectUuid}/{permissionUuid}/{safeFile}
--   (no unrestricted collectibles/* management). Owner-path policies are
--   never dropped or rewritten. Bucket privacy is unchanged.
-- Does NOT: widen PUBLIC_PROJECTION_COLUMNS, opt users into TCG, create
-- parallel edition catalog, trading, gallery, stats, claims, B1 import, or E3 PNG.
--
-- Rollback (dev): drop RPCs then tables (footer). Prefer disable runtime
-- flags over DROP in production.

-- =============================================================================
-- 0. Helpers
-- =============================================================================

create or replace function public.collectibles_normalize_display_name(p_name text)
returns text
language sql
immutable
set search_path = ''
as $$
  select nullif(
    lower(trim(both from regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'))),
    ''
  );
$$;

comment on function public.collectibles_normalize_display_name(text) is
  'P30.2-B: deterministic normalized name for duplicate review (not fuzzy merge).';

revoke all on function public.collectibles_normalize_display_name(text) from public;
revoke all on function public.collectibles_normalize_display_name(text) from anon, authenticated;

-- Exact collectibles evidence object path under private-verification.
-- Matches collectible_permission_evidence.storage_path CHECK and register RPC.
create or replace function public.private_verification_is_collectibles_evidence_path(
  object_name text
)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(
    object_name ~ ('^collectibles/'
      || '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/'
      || '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/'
      || '[a-zA-Z0-9._-]+$'),
    false
  )
  and char_length(object_name) between 40 and 240;
$$;

comment on function public.private_verification_is_collectibles_evidence_path(text) is
  'P30.2-B: true only for collectibles/{uuid}/{uuid}/{safeFile} evidence paths.';

revoke all on function public.private_verification_is_collectibles_evidence_path(text)
  from public;
revoke all on function public.private_verification_is_collectibles_evidence_path(text)
  from anon;
grant execute on function public.private_verification_is_collectibles_evidence_path(text)
  to authenticated;

-- =============================================================================
-- 1. Runtime kill switch
-- =============================================================================

create table if not exists public.collectibles_runtime (
  singleton boolean primary key default true check (singleton),
  curated_writes_enabled boolean not null default true,
  updated_at timestamptz not null default now()
);

insert into public.collectibles_runtime (singleton, curated_writes_enabled)
values (true, true)
on conflict (singleton) do nothing;

comment on table public.collectibles_runtime is
  'P30.2-B: DB kill switch for curated collectibles writers. App flags are separate and do not block RPC.';

alter table public.collectibles_runtime enable row level security;
revoke all on table public.collectibles_runtime from public;
revoke all on table public.collectibles_runtime from anon;
revoke all on table public.collectibles_runtime from authenticated;

-- =============================================================================
-- 2. historical_players
-- =============================================================================

create table if not exists public.historical_players (
  id uuid primary key default gen_random_uuid(),
  display_name text not null
    check (char_length(btrim(display_name)) between 1 and 80),
  normalized_display_name text not null,
  known_as text[] not null default '{}',
  short_bio text null
    check (short_bio is null or char_length(short_bio) <= 500),
  primary_game_key text null references public.games (key) on delete set null,
  status text not null default 'draft'
    check (status in ('draft', 'under_review', 'approved', 'published', 'retired')),
  curator_notes text null
    check (curator_notes is null or char_length(curator_notes) <= 2000),
  created_by uuid not null references public.app_users (id) on delete restrict,
  updated_by uuid null references public.app_users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists historical_players_normalized_name_idx
  on public.historical_players (normalized_display_name);

create index if not exists historical_players_status_idx
  on public.historical_players (status);

create trigger trg_historical_players_updated_at
before update on public.historical_players
for each row execute function public.handle_updated_at();

comment on table public.historical_players is
  'P30.2-B: curated esports players without requiring app_users. No public base SELECT.';

alter table public.historical_players enable row level security;

create policy historical_players_admin_select
on public.historical_players
for select
to authenticated
using (public.is_super_admin());

revoke all on table public.historical_players from public;
revoke all on table public.historical_players from anon;
revoke all on table public.historical_players from authenticated;
grant select on table public.historical_players to authenticated;

-- =============================================================================
-- 3. collectible_subjects (XOR)
-- =============================================================================

create table if not exists public.collectible_subjects (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('community', 'historical')),
  slug text not null
    check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 3 and 64),
  user_id uuid null references public.app_users (id) on delete cascade,
  historical_player_id uuid null references public.historical_players (id) on delete cascade,
  status text not null default 'active'
    check (status in ('active', 'retired')),
  created_by uuid null references public.app_users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint collectible_subjects_xor_check check (
    (kind = 'community' and user_id is not null and historical_player_id is null)
    or (kind = 'historical' and historical_player_id is not null and user_id is null)
  )
);

create unique index if not exists collectible_subjects_slug_uidx
  on public.collectible_subjects (slug);

create unique index if not exists collectible_subjects_user_uidx
  on public.collectible_subjects (user_id)
  where user_id is not null;

create unique index if not exists collectible_subjects_historical_uidx
  on public.collectible_subjects (historical_player_id)
  where historical_player_id is not null;

create trigger trg_collectible_subjects_updated_at
before update on public.collectible_subjects
for each row execute function public.handle_updated_at();

comment on table public.collectible_subjects is
  'P30.2-B: unified collectible subject. XOR community user_id vs historical_player_id.';

alter table public.collectible_subjects enable row level security;

create policy collectible_subjects_admin_select
on public.collectible_subjects
for select
to authenticated
using (public.is_super_admin());

revoke all on table public.collectible_subjects from public;
revoke all on table public.collectible_subjects from anon;
revoke all on table public.collectible_subjects from authenticated;
grant select on table public.collectible_subjects to authenticated;

-- =============================================================================
-- 4. likeness_permissions + evidence
-- =============================================================================

create table if not exists public.likeness_permissions (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.collectible_subjects (id) on delete cascade,
  scope text not null
    check (scope in ('name', 'likeness', 'artwork', 'tribute_publication')),
  status text not null default 'draft'
    check (status in ('draft', 'approved', 'expired', 'revoked', 'denied')),
  permitted_channels text[] not null default '{}'
    check (
      permitted_channels <@ array[
        'in_app', 'png_export', 'marketing_gallery', 'public_detail'
      ]::text[]
    ),
  granted_at timestamptz null,
  expires_at timestamptz null,
  revoked_at timestamptz null,
  decision_notes text null
    check (decision_notes is null or char_length(decision_notes) <= 2000),
  reviewed_by uuid null references public.app_users (id) on delete set null,
  created_by uuid not null references public.app_users (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint likeness_permissions_expiry_check check (
    expires_at is null or granted_at is null or expires_at > granted_at
  )
);

create index if not exists likeness_permissions_subject_idx
  on public.likeness_permissions (subject_id);

create index if not exists likeness_permissions_status_idx
  on public.likeness_permissions (status);

create trigger trg_likeness_permissions_updated_at
before update on public.likeness_permissions
for each row execute function public.handle_updated_at();

comment on table public.likeness_permissions is
  'P30.2-B: private permission decisions. Evidence paths never public.';

alter table public.likeness_permissions enable row level security;

create policy likeness_permissions_admin_select
on public.likeness_permissions
for select
to authenticated
using (public.is_super_admin());

revoke all on table public.likeness_permissions from public;
revoke all on table public.likeness_permissions from anon;
revoke all on table public.likeness_permissions from authenticated;
grant select on table public.likeness_permissions to authenticated;

create table if not exists public.collectible_permission_evidence (
  id uuid primary key default gen_random_uuid(),
  permission_id uuid not null references public.likeness_permissions (id) on delete cascade,
  subject_id uuid not null references public.collectible_subjects (id) on delete cascade,
  storage_bucket text not null default 'private-verification'
    check (storage_bucket = 'private-verification'),
  storage_path text not null
    check (
      public.private_verification_is_collectibles_evidence_path(storage_path)
    ),
  content_type text not null
    check (content_type in ('image/png', 'image/jpeg', 'image/webp', 'application/pdf')),
  byte_size int not null check (byte_size > 0 and byte_size <= 5242880),
  created_by uuid not null references public.app_users (id) on delete restrict,
  created_at timestamptz not null default now(),
  unique (storage_bucket, storage_path)
);

create index if not exists collectible_permission_evidence_permission_idx
  on public.collectible_permission_evidence (permission_id);

comment on table public.collectible_permission_evidence is
  'P30.2-B: private evidence metadata. Objects live in private-verification under collectibles/.';

alter table public.collectible_permission_evidence enable row level security;

create policy collectible_permission_evidence_admin_select
on public.collectible_permission_evidence
for select
to authenticated
using (public.is_super_admin());

revoke all on table public.collectible_permission_evidence from public;
revoke all on table public.collectible_permission_evidence from anon;
revoke all on table public.collectible_permission_evidence from authenticated;
grant select on table public.collectible_permission_evidence to authenticated;

-- =============================================================================
-- 5. Subject ↔ TCG card links (community only)
-- =============================================================================

create table if not exists public.collectible_subject_card_links (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.collectible_subjects (id) on delete cascade,
  tcg_card_id uuid not null references public.tcg_player_cards (id) on delete cascade,
  created_by uuid not null references public.app_users (id) on delete restrict,
  created_at timestamptz not null default now(),
  unique (subject_id),
  unique (tcg_card_id)
);

create index if not exists collectible_subject_card_links_card_idx
  on public.collectible_subject_card_links (tcg_card_id);

comment on table public.collectible_subject_card_links is
  'P30.2-B: binds a community subject to one tcg_player_cards row. Historical subjects forbidden.';

alter table public.collectible_subject_card_links enable row level security;

create policy collectible_subject_card_links_admin_select
on public.collectible_subject_card_links
for select
to authenticated
using (public.is_super_admin());

revoke all on table public.collectible_subject_card_links from public;
revoke all on table public.collectible_subject_card_links from anon;
revoke all on table public.collectible_subject_card_links from authenticated;
grant select on table public.collectible_subject_card_links to authenticated;

-- =============================================================================
-- 6. Duplicate reviews (no auto-merge)
-- =============================================================================

create table if not exists public.collectible_duplicate_reviews (
  id uuid primary key default gen_random_uuid(),
  normalized_name text not null,
  existing_historical_player_id uuid not null
    references public.historical_players (id) on delete cascade,
  proposed_display_name text not null
    check (char_length(btrim(proposed_display_name)) between 1 and 80),
  status text not null default 'open'
    check (status in ('open', 'acknowledged_distinct', 'dismissed', 'blocked')),
  reviewer_notes text null
    check (reviewer_notes is null or char_length(reviewer_notes) <= 2000),
  created_by uuid not null references public.app_users (id) on delete restrict,
  reviewed_by uuid null references public.app_users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists collectible_duplicate_reviews_name_idx
  on public.collectible_duplicate_reviews (normalized_name, status);

create trigger trg_collectible_duplicate_reviews_updated_at
before update on public.collectible_duplicate_reviews
for each row execute function public.handle_updated_at();

alter table public.collectible_duplicate_reviews enable row level security;

create policy collectible_duplicate_reviews_admin_select
on public.collectible_duplicate_reviews
for select
to authenticated
using (public.is_super_admin());

revoke all on table public.collectible_duplicate_reviews from public;
revoke all on table public.collectible_duplicate_reviews from anon;
revoke all on table public.collectible_duplicate_reviews from authenticated;
grant select on table public.collectible_duplicate_reviews to authenticated;

-- =============================================================================
-- 7. Curation audit (append-only)
-- =============================================================================

create table if not exists public.collectible_curation_audit (
  id bigint generated always as identity primary key,
  actor_user_id uuid not null references public.app_users (id) on delete restrict,
  action text not null check (char_length(action) between 2 and 64),
  entity_table text not null check (char_length(entity_table) between 2 and 64),
  entity_id uuid null,
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists collectible_curation_audit_created_idx
  on public.collectible_curation_audit (created_at desc);

create or replace function public.collectible_curation_audit_immutable()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  raise exception 'collectible_curation_audit is append-only';
end;
$$;

create trigger trg_collectible_curation_audit_immutable
before update or delete on public.collectible_curation_audit
for each row execute function public.collectible_curation_audit_immutable();

alter table public.collectible_curation_audit enable row level security;

create policy collectible_curation_audit_admin_select
on public.collectible_curation_audit
for select
to authenticated
using (public.is_super_admin());

revoke all on table public.collectible_curation_audit from public;
revoke all on table public.collectible_curation_audit from anon;
revoke all on table public.collectible_curation_audit from authenticated;
grant select on table public.collectible_curation_audit to authenticated;

-- =============================================================================
-- 8. Internal audit helper
-- =============================================================================

create or replace function public.collectibles_write_audit(
  p_actor uuid,
  p_action text,
  p_entity_table text,
  p_entity_id uuid,
  p_detail jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.collectible_curation_audit (
    actor_user_id, action, entity_table, entity_id, detail
  ) values (
    p_actor, p_action, p_entity_table, p_entity_id, coalesce(p_detail, '{}'::jsonb)
  );
end;
$$;

revoke all on function public.collectibles_write_audit(uuid, text, text, uuid, jsonb) from public;
revoke all on function public.collectibles_write_audit(uuid, text, text, uuid, jsonb) from anon, authenticated;

create or replace function public.collectibles_assert_curated_writer()
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
begin
  v_uid := auth.uid();
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if not public.is_super_admin() then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  if not coalesce((
    select r.curated_writes_enabled
    from public.collectibles_runtime as r
    where r.singleton = true
  ), false) then
    raise exception 'collectibles curated writes disabled' using errcode = '42501';
  end if;
  return v_uid;
end;
$$;

revoke all on function public.collectibles_assert_curated_writer() from public;
revoke all on function public.collectibles_assert_curated_writer() from anon, authenticated;

-- =============================================================================
-- 9. Admin RPCs
-- =============================================================================

-- 9a. Search duplicates -------------------------------------------------------
create or replace function public.admin_search_historical_duplicates(p_display_name text)
returns table (
  historical_player_id uuid,
  display_name text,
  normalized_display_name text,
  status text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_norm text;
begin
  perform public.collectibles_assert_curated_writer();
  v_norm := public.collectibles_normalize_display_name(p_display_name);
  if v_norm is null then
    raise exception 'invalid input' using errcode = '22000';
  end if;
  return query
  select h.id, h.display_name, h.normalized_display_name, h.status
  from public.historical_players as h
  where h.normalized_display_name = v_norm
    and h.status <> 'retired'
  order by h.created_at asc;
end;
$$;

revoke all on function public.admin_search_historical_duplicates(text) from public;
revoke all on function public.admin_search_historical_duplicates(text) from anon;
grant execute on function public.admin_search_historical_duplicates(text) to authenticated;

-- 9b. Create / resolve duplicate review --------------------------------------
create or replace function public.admin_create_duplicate_review(
  p_existing_historical_player_id uuid,
  p_proposed_display_name text
)
returns table (
  id uuid,
  normalized_name text,
  status text
)
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_norm text;
begin
  v_uid := public.collectibles_assert_curated_writer();
  v_norm := public.collectibles_normalize_display_name(p_proposed_display_name);
  if v_norm is null or p_existing_historical_player_id is null then
    raise exception 'invalid input' using errcode = '22000';
  end if;
  if not exists (
    select 1 from public.historical_players as h
    where h.id = p_existing_historical_player_id
  ) then
    raise exception 'historical player not found' using errcode = '02000';
  end if;

  insert into public.collectible_duplicate_reviews (
    normalized_name, existing_historical_player_id, proposed_display_name, created_by
  ) values (
    v_norm, p_existing_historical_player_id, btrim(p_proposed_display_name), v_uid
  )
  returning
    collectible_duplicate_reviews.id,
    collectible_duplicate_reviews.normalized_name,
    collectible_duplicate_reviews.status
  into id, normalized_name, status;

  perform public.collectibles_write_audit(
    v_uid, 'duplicate_review_create', 'collectible_duplicate_reviews', id, '{}'::jsonb
  );
  return next;
end;
$$;

revoke all on function public.admin_create_duplicate_review(uuid, text) from public;
revoke all on function public.admin_create_duplicate_review(uuid, text) from anon;
grant execute on function public.admin_create_duplicate_review(uuid, text) to authenticated;

create or replace function public.admin_resolve_duplicate_review(
  p_review_id uuid,
  p_status text,
  p_notes text default null
)
returns table (
  id uuid,
  status text
)
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
begin
  v_uid := public.collectibles_assert_curated_writer();
  if p_status is null or p_status not in ('acknowledged_distinct', 'dismissed', 'blocked') then
    raise exception 'invalid input' using errcode = '22000';
  end if;

  update public.collectible_duplicate_reviews as d
  set
    status = p_status,
    reviewer_notes = nullif(btrim(coalesce(p_notes, '')), ''),
    reviewed_by = v_uid,
    updated_at = now()
  where d.id = p_review_id
  returning d.id, d.status into id, status;

  if id is null then
    raise exception 'duplicate review not found' using errcode = '02000';
  end if;

  perform public.collectibles_write_audit(
    v_uid, 'duplicate_review_resolve', 'collectible_duplicate_reviews', id,
    jsonb_build_object('status', status)
  );
  return next;
end;
$$;

revoke all on function public.admin_resolve_duplicate_review(uuid, text, text) from public;
revoke all on function public.admin_resolve_duplicate_review(uuid, text, text) from anon;
grant execute on function public.admin_resolve_duplicate_review(uuid, text, text) to authenticated;

-- 9c. Create historical player (+ subject) -----------------------------------
create or replace function public.admin_create_historical_player(
  p_display_name text,
  p_slug text,
  p_short_bio text default null,
  p_primary_game_key text default null,
  p_known_as text[] default '{}',
  p_acknowledge_duplicate_review_id uuid default null
)
returns table (
  historical_player_id uuid,
  subject_id uuid,
  slug text,
  status text
)
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_norm text;
  v_slug text;
  v_hp uuid;
  v_sub uuid;
  v_dup_count int;
begin
  v_uid := public.collectibles_assert_curated_writer();
  v_norm := public.collectibles_normalize_display_name(p_display_name);
  v_slug := lower(btrim(coalesce(p_slug, '')));
  if v_norm is null or v_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or char_length(v_slug) not between 3 and 64 then
    raise exception 'invalid input' using errcode = '22000';
  end if;

  select count(*)::int into v_dup_count
  from public.historical_players as h
  where h.normalized_display_name = v_norm
    and h.status <> 'retired';

  if v_dup_count > 0 then
    if p_acknowledge_duplicate_review_id is null then
      raise exception 'duplicate review required' using errcode = 'P0001';
    end if;
    if not exists (
      select 1 from public.collectible_duplicate_reviews as d
      where d.id = p_acknowledge_duplicate_review_id
        and d.normalized_name = v_norm
        and d.status = 'acknowledged_distinct'
    ) then
      raise exception 'duplicate review not acknowledged' using errcode = 'P0001';
    end if;
  end if;

  if p_primary_game_key is not null and not exists (
    select 1 from public.games as g where g.key = p_primary_game_key
  ) then
    raise exception 'invalid game' using errcode = '22000';
  end if;

  insert into public.historical_players (
    display_name, normalized_display_name, known_as, short_bio,
    primary_game_key, status, created_by, updated_by
  ) values (
    btrim(p_display_name), v_norm, coalesce(p_known_as, '{}'),
    nullif(btrim(coalesce(p_short_bio, '')), ''),
    p_primary_game_key, 'draft', v_uid, v_uid
  )
  returning id into v_hp;

  insert into public.collectible_subjects (
    kind, slug, historical_player_id, status, created_by
  ) values (
    'historical', v_slug, v_hp, 'active', v_uid
  )
  returning id into v_sub;

  perform public.collectibles_write_audit(
    v_uid, 'historical_player_create', 'historical_players', v_hp,
    jsonb_build_object('subject_id', v_sub, 'slug', v_slug)
  );

  historical_player_id := v_hp;
  subject_id := v_sub;
  slug := v_slug;
  status := 'draft';
  return next;
end;
$$;

revoke all on function public.admin_create_historical_player(text, text, text, text, text[], uuid) from public;
revoke all on function public.admin_create_historical_player(text, text, text, text, text[], uuid) from anon;
grant execute on function public.admin_create_historical_player(text, text, text, text, text[], uuid) to authenticated;

-- 9d. Update historical player -----------------------------------------------
create or replace function public.admin_update_historical_player(
  p_historical_player_id uuid,
  p_display_name text default null,
  p_short_bio text default null,
  p_primary_game_key text default null,
  p_known_as text[] default null,
  p_curator_notes text default null
)
returns table (
  historical_player_id uuid,
  display_name text,
  status text,
  updated_at timestamptz
)
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_norm text;
begin
  v_uid := public.collectibles_assert_curated_writer();
  if p_historical_player_id is null then
    raise exception 'invalid input' using errcode = '22000';
  end if;

  if p_display_name is not null then
    v_norm := public.collectibles_normalize_display_name(p_display_name);
    if v_norm is null then
      raise exception 'invalid input' using errcode = '22000';
    end if;
  end if;

  update public.historical_players as h
  set
    display_name = coalesce(nullif(btrim(coalesce(p_display_name, '')), ''), h.display_name),
    normalized_display_name = coalesce(v_norm, h.normalized_display_name),
    short_bio = case
      when p_short_bio is null then h.short_bio
      else nullif(btrim(p_short_bio), '')
    end,
    primary_game_key = case
      when p_primary_game_key is null then h.primary_game_key
      when btrim(p_primary_game_key) = '' then null
      else p_primary_game_key
    end,
    known_as = coalesce(p_known_as, h.known_as),
    curator_notes = case
      when p_curator_notes is null then h.curator_notes
      else nullif(btrim(p_curator_notes), '')
    end,
    updated_by = v_uid,
    updated_at = now()
  where h.id = p_historical_player_id
    and h.status in ('draft', 'under_review', 'approved')
  returning h.id, h.display_name, h.status, h.updated_at
  into historical_player_id, display_name, status, updated_at;

  if historical_player_id is null then
    raise exception 'historical player not editable' using errcode = 'P0001';
  end if;

  perform public.collectibles_write_audit(
    v_uid, 'historical_player_update', 'historical_players', historical_player_id, '{}'::jsonb
  );
  return next;
end;
$$;

revoke all on function public.admin_update_historical_player(uuid, text, text, text, text[], text) from public;
revoke all on function public.admin_update_historical_player(uuid, text, text, text, text[], text) from anon;
grant execute on function public.admin_update_historical_player(uuid, text, text, text, text[], text) to authenticated;

-- 9e. Lifecycle transitions --------------------------------------------------
create or replace function public.admin_set_historical_player_status(
  p_historical_player_id uuid,
  p_status text
)
returns table (
  historical_player_id uuid,
  status text
)
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_current text;
  v_subject uuid;
begin
  v_uid := public.collectibles_assert_curated_writer();
  if p_status is null or p_status not in (
    'draft', 'under_review', 'approved', 'published', 'retired'
  ) then
    raise exception 'invalid input' using errcode = '22000';
  end if;

  select h.status into v_current
  from public.historical_players as h
  where h.id = p_historical_player_id;
  if v_current is null then
    raise exception 'historical player not found' using errcode = '02000';
  end if;

  -- Allowed transitions (minimal secure workflow).
  if not (
    (v_current = 'draft' and p_status in ('under_review', 'retired'))
    or (v_current = 'under_review' and p_status in ('approved', 'draft', 'retired'))
    or (v_current = 'approved' and p_status in ('published', 'under_review', 'retired'))
    or (v_current = 'published' and p_status in ('retired'))
    or (v_current = 'retired' and p_status in ('draft'))
  ) then
    raise exception 'invalid status transition' using errcode = 'P0001';
  end if;

  if p_status = 'published' then
    select s.id into v_subject
    from public.collectible_subjects as s
    where s.historical_player_id = p_historical_player_id;

    if v_subject is null then
      raise exception 'subject missing' using errcode = 'P0001';
    end if;

    -- Require approved name + tribute_publication permissions (non-expired/revoked).
    if not exists (
      select 1 from public.likeness_permissions as p
      where p.subject_id = v_subject
        and p.scope = 'name'
        and p.status = 'approved'
        and (p.expires_at is null or p.expires_at > now())
        and p.revoked_at is null
    ) or not exists (
      select 1 from public.likeness_permissions as p
      where p.subject_id = v_subject
        and p.scope = 'tribute_publication'
        and p.status = 'approved'
        and (p.expires_at is null or p.expires_at > now())
        and p.revoked_at is null
    ) then
      raise exception 'permissions required for publish' using errcode = 'P0001';
    end if;
  end if;

  update public.historical_players as h
  set status = p_status, updated_by = v_uid, updated_at = now()
  where h.id = p_historical_player_id
  returning h.id, h.status into historical_player_id, status;

  if p_status = 'retired' then
    update public.collectible_subjects as s
    set status = 'retired', updated_at = now()
    where s.historical_player_id = p_historical_player_id;
  elsif p_status in ('draft', 'under_review', 'approved', 'published') then
    update public.collectible_subjects as s
    set status = 'active', updated_at = now()
    where s.historical_player_id = p_historical_player_id;
  end if;

  perform public.collectibles_write_audit(
    v_uid, 'historical_player_status', 'historical_players', historical_player_id,
    jsonb_build_object('from', v_current, 'to', p_status)
  );
  return next;
end;
$$;

revoke all on function public.admin_set_historical_player_status(uuid, text) from public;
revoke all on function public.admin_set_historical_player_status(uuid, text) from anon;
grant execute on function public.admin_set_historical_player_status(uuid, text) to authenticated;

-- 9f. Ensure community subject (no TCG opt-in) -------------------------------
create or replace function public.admin_ensure_community_subject(
  p_user_id uuid,
  p_slug text default null
)
returns table (
  subject_id uuid,
  user_id uuid,
  slug text,
  created boolean
)
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_handle text;
  v_slug text;
  v_existing uuid;
begin
  v_uid := public.collectibles_assert_curated_writer();
  if p_user_id is null then
    raise exception 'invalid input' using errcode = '22000';
  end if;
  if not exists (
    select 1 from public.app_users as a where a.id = p_user_id
  ) then
    raise exception 'user not found' using errcode = '02000';
  end if;
  if not exists (
    select 1 from public.player_profiles as p where p.user_id = p_user_id
  ) then
    raise exception 'profile not found' using errcode = '02000';
  end if;

  select s.id, s.slug into v_existing, v_slug
  from public.collectible_subjects as s
  where s.user_id = p_user_id;

  if v_existing is not null then
    subject_id := v_existing;
    user_id := p_user_id;
    slug := v_slug;
    created := false;
    return next;
    return;
  end if;

  select p.handle into v_handle
  from public.player_profiles as p
  where p.user_id = p_user_id;

  v_slug := lower(btrim(coalesce(nullif(btrim(coalesce(p_slug, '')), ''), 'c-' || v_handle)));
  if v_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or char_length(v_slug) not between 3 and 64 then
    raise exception 'invalid input' using errcode = '22000';
  end if;

  insert into public.collectible_subjects (
    kind, slug, user_id, status, created_by
  ) values (
    'community', v_slug, p_user_id, 'active', v_uid
  )
  returning id into v_existing;

  perform public.collectibles_write_audit(
    v_uid, 'community_subject_ensure', 'collectible_subjects', v_existing,
    jsonb_build_object('user_id', p_user_id)
  );

  subject_id := v_existing;
  user_id := p_user_id;
  slug := v_slug;
  created := true;
  return next;
end;
$$;

revoke all on function public.admin_ensure_community_subject(uuid, text) from public;
revoke all on function public.admin_ensure_community_subject(uuid, text) from anon;
grant execute on function public.admin_ensure_community_subject(uuid, text) to authenticated;

-- 9g. Permissions ------------------------------------------------------------
create or replace function public.admin_upsert_likeness_permission(
  p_subject_id uuid,
  p_scope text,
  p_permitted_channels text[] default '{}',
  p_expires_at timestamptz default null,
  p_permission_id uuid default null
)
returns table (
  permission_id uuid,
  subject_id uuid,
  scope text,
  status text
)
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
begin
  v_uid := public.collectibles_assert_curated_writer();
  if p_subject_id is null or p_scope is null
    or p_scope not in ('name', 'likeness', 'artwork', 'tribute_publication') then
    raise exception 'invalid input' using errcode = '22000';
  end if;
  if not exists (
    select 1 from public.collectible_subjects as s where s.id = p_subject_id
  ) then
    raise exception 'subject not found' using errcode = '02000';
  end if;

  if p_permission_id is null then
    insert into public.likeness_permissions (
      subject_id, scope, status, permitted_channels, created_by
    ) values (
      p_subject_id, p_scope, 'draft', coalesce(p_permitted_channels, '{}'), v_uid
    )
    returning id into permission_id;
  else
    update public.likeness_permissions as p
    set
      permitted_channels = coalesce(p_permitted_channels, p.permitted_channels),
      expires_at = p_expires_at,
      updated_at = now()
    where p.id = p_permission_id
      and p.subject_id = p_subject_id
      and p.status in ('draft', 'denied')
    returning p.id into permission_id;
    if permission_id is null then
      raise exception 'permission not editable' using errcode = 'P0001';
    end if;
  end if;

  select p.subject_id, p.scope, p.status
  into subject_id, scope, status
  from public.likeness_permissions as p
  where p.id = permission_id;

  perform public.collectibles_write_audit(
    v_uid, 'permission_upsert', 'likeness_permissions', permission_id,
    jsonb_build_object('scope', scope)
  );
  return next;
end;
$$;

revoke all on function public.admin_upsert_likeness_permission(uuid, text, text[], timestamptz, uuid) from public;
revoke all on function public.admin_upsert_likeness_permission(uuid, text, text[], timestamptz, uuid) from anon;
grant execute on function public.admin_upsert_likeness_permission(uuid, text, text[], timestamptz, uuid) to authenticated;

create or replace function public.admin_set_likeness_permission_status(
  p_permission_id uuid,
  p_status text,
  p_decision_notes text default null
)
returns table (
  permission_id uuid,
  status text,
  revoked_at timestamptz,
  granted_at timestamptz
)
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_current text;
begin
  v_uid := public.collectibles_assert_curated_writer();
  if p_status is null or p_status not in ('draft', 'approved', 'expired', 'revoked', 'denied') then
    raise exception 'invalid input' using errcode = '22000';
  end if;

  select p.status into v_current
  from public.likeness_permissions as p
  where p.id = p_permission_id;
  if v_current is null then
    raise exception 'permission not found' using errcode = '02000';
  end if;

  update public.likeness_permissions as p
  set
    status = p_status,
    decision_notes = nullif(btrim(coalesce(p_decision_notes, '')), ''),
    reviewed_by = v_uid,
    granted_at = case
      when p_status = 'approved' then coalesce(p.granted_at, now())
      else p.granted_at
    end,
    revoked_at = case
      when p_status = 'revoked' then now()
      when p_status = 'approved' then null
      else p.revoked_at
    end,
    updated_at = now()
  where p.id = p_permission_id
  returning p.id, p.status, p.revoked_at, p.granted_at
  into permission_id, status, revoked_at, granted_at;

  -- Expiry: if approved but expires_at already past, force expired.
  update public.likeness_permissions as p
  set status = 'expired', updated_at = now()
  where p.id = permission_id
    and p.status = 'approved'
    and p.expires_at is not null
    and p.expires_at <= now()
  returning p.status into status;

  perform public.collectibles_write_audit(
    v_uid, 'permission_status', 'likeness_permissions', permission_id,
    jsonb_build_object('from', v_current, 'to', status)
  );
  return next;
end;
$$;

revoke all on function public.admin_set_likeness_permission_status(uuid, text, text) from public;
revoke all on function public.admin_set_likeness_permission_status(uuid, text, text) from anon;
grant execute on function public.admin_set_likeness_permission_status(uuid, text, text) to authenticated;

create or replace function public.admin_register_permission_evidence(
  p_permission_id uuid,
  p_storage_path text,
  p_content_type text,
  p_byte_size int
)
returns table (
  evidence_id uuid,
  permission_id uuid,
  storage_path text
)
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_subject uuid;
begin
  v_uid := public.collectibles_assert_curated_writer();
  select p.subject_id into v_subject
  from public.likeness_permissions as p
  where p.id = p_permission_id;
  if v_subject is null then
    raise exception 'permission not found' using errcode = '02000';
  end if;

  if p_storage_path is null
    or not public.private_verification_is_collectibles_evidence_path(p_storage_path)
    or p_storage_path !~ (
      '^collectibles/'
      || v_subject::text
      || '/'
      || p_permission_id::text
      || '/[a-zA-Z0-9._-]+$'
    )
  then
    raise exception 'invalid storage path' using errcode = '22000';
  end if;

  insert into public.collectible_permission_evidence (
    permission_id, subject_id, storage_path, content_type, byte_size, created_by
  ) values (
    p_permission_id, v_subject, p_storage_path, p_content_type, p_byte_size, v_uid
  )
  returning id into evidence_id;

  permission_id := p_permission_id;
  storage_path := p_storage_path;

  perform public.collectibles_write_audit(
    v_uid, 'permission_evidence_register', 'collectible_permission_evidence', evidence_id,
    jsonb_build_object('permission_id', p_permission_id)
  );
  return next;
end;
$$;

revoke all on function public.admin_register_permission_evidence(uuid, text, text, int) from public;
revoke all on function public.admin_register_permission_evidence(uuid, text, text, int) from anon;
grant execute on function public.admin_register_permission_evidence(uuid, text, text, int) to authenticated;

-- 9h. Bind community subject to TCG card -------------------------------------
create or replace function public.admin_bind_subject_tcg_card(
  p_subject_id uuid,
  p_tcg_card_id uuid
)
returns table (
  link_id uuid,
  subject_id uuid,
  tcg_card_id uuid
)
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_user uuid;
  v_card_user uuid;
  v_kind text;
begin
  v_uid := public.collectibles_assert_curated_writer();

  select s.kind, s.user_id into v_kind, v_user
  from public.collectible_subjects as s
  where s.id = p_subject_id;
  if v_kind is null then
    raise exception 'subject not found' using errcode = '02000';
  end if;
  if v_kind <> 'community' or v_user is null then
    raise exception 'only community subjects bind cards' using errcode = 'P0001';
  end if;

  select c.user_id into v_card_user
  from public.tcg_player_cards as c
  where c.id = p_tcg_card_id;
  if v_card_user is null then
    raise exception 'card not found' using errcode = '02000';
  end if;
  if v_card_user is distinct from v_user then
    raise exception 'card ownership mismatch' using errcode = '42501';
  end if;

  insert into public.collectible_subject_card_links (
    subject_id, tcg_card_id, created_by
  ) values (
    p_subject_id, p_tcg_card_id, v_uid
  )
  on conflict (subject_id) do update
  set tcg_card_id = excluded.tcg_card_id
  returning id into link_id;

  subject_id := p_subject_id;
  tcg_card_id := p_tcg_card_id;

  perform public.collectibles_write_audit(
    v_uid, 'subject_card_bind', 'collectible_subject_card_links', link_id,
    jsonb_build_object('tcg_card_id', p_tcg_card_id)
  );
  return next;
end;
$$;

revoke all on function public.admin_bind_subject_tcg_card(uuid, uuid) from public;
revoke all on function public.admin_bind_subject_tcg_card(uuid, uuid) from anon;
grant execute on function public.admin_bind_subject_tcg_card(uuid, uuid) to authenticated;

-- 9i. List helpers -----------------------------------------------------------
create or replace function public.admin_list_historical_players(
  p_status text default null,
  p_limit int default 50,
  p_offset int default 0
)
returns table (
  historical_player_id uuid,
  display_name text,
  normalized_display_name text,
  status text,
  subject_id uuid,
  slug text,
  primary_game_key text,
  updated_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.collectibles_assert_curated_writer();
  return query
  select
    h.id,
    h.display_name,
    h.normalized_display_name,
    h.status,
    s.id,
    s.slug,
    h.primary_game_key,
    h.updated_at
  from public.historical_players as h
  join public.collectible_subjects as s on s.historical_player_id = h.id
  where (p_status is null or h.status = p_status)
  order by h.updated_at desc
  limit greatest(1, least(coalesce(p_limit, 50), 100))
  offset greatest(coalesce(p_offset, 0), 0);
end;
$$;

revoke all on function public.admin_list_historical_players(text, int, int) from public;
revoke all on function public.admin_list_historical_players(text, int, int) from anon;
grant execute on function public.admin_list_historical_players(text, int, int) to authenticated;

-- =============================================================================
-- Storage: Super Admin evidence paths only (exact shape; not collectibles/*)
-- Does NOT drop/alter owner INSERT/SELECT/DELETE policies.
-- Does NOT change storage.buckets.public for private-verification.
-- =============================================================================

drop policy if exists "private-verification collectibles admin insert" on storage.objects;
create policy "private-verification collectibles admin insert"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'private-verification'
  and public.private_verification_is_collectibles_evidence_path(name)
  and public.is_super_admin()
);

drop policy if exists "private-verification collectibles admin select" on storage.objects;
create policy "private-verification collectibles admin select"
on storage.objects for select
to authenticated
using (
  bucket_id = 'private-verification'
  and public.private_verification_is_collectibles_evidence_path(name)
  and public.is_super_admin()
);

drop policy if exists "private-verification collectibles admin delete" on storage.objects;
create policy "private-verification collectibles admin delete"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'private-verification'
  and public.private_verification_is_collectibles_evidence_path(name)
  and public.is_super_admin()
);

-- =============================================================================
-- Rollback notes (dev only):
--   drop policy if exists "private-verification collectibles admin insert" on storage.objects;
--   drop policy if exists "private-verification collectibles admin select" on storage.objects;
--   drop policy if exists "private-verification collectibles admin delete" on storage.objects;
--   drop function if exists public.admin_list_historical_players(text, int, int);
--   drop function if exists public.admin_bind_subject_tcg_card(uuid, uuid);
--   drop function if exists public.admin_register_permission_evidence(uuid, text, text, int);
--   drop function if exists public.admin_set_likeness_permission_status(uuid, text, text);
--   drop function if exists public.admin_upsert_likeness_permission(uuid, text, text[], timestamptz, uuid);
--   drop function if exists public.admin_ensure_community_subject(uuid, text);
--   drop function if exists public.admin_set_historical_player_status(uuid, text);
--   drop function if exists public.admin_update_historical_player(uuid, text, text, text, text[], text);
--   drop function if exists public.admin_create_historical_player(text, text, text, text, text[], uuid);
--   drop function if exists public.admin_resolve_duplicate_review(uuid, text, text);
--   drop function if exists public.admin_create_duplicate_review(uuid, text);
--   drop function if exists public.admin_search_historical_duplicates(text);
--   drop function if exists public.collectibles_assert_curated_writer();
--   drop function if exists public.collectibles_write_audit(uuid, text, text, uuid, jsonb);
--   drop function if exists public.collectibles_normalize_display_name(text);
--   drop function if exists public.private_verification_is_collectibles_evidence_path(text);
--   drop table if exists public.collectible_curation_audit;
--   drop table if exists public.collectible_duplicate_reviews;
--   drop table if exists public.collectible_subject_card_links;
--   drop table if exists public.collectible_permission_evidence;
--   drop table if exists public.likeness_permissions;
--   drop table if exists public.collectible_subjects;
--   drop table if exists public.historical_players;
--   drop table if exists public.collectibles_runtime;
-- =============================================================================
