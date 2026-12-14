-- P30.1-E2 — FRAGIX TCG Player Identity Card registry + participation consent
-- Local migration draft. Production apply is NOT authorized in this phase.
-- Repair pass: R1 consent timestamps, R2 concurrent mint, R3 public eligibility,
-- R4 DB write gate, R5 explicit least-privilege grants.
--
-- Pre-repair draft SHA-256 (historical):
--   A70DBCF33CF364D4131F8D06D151F6C5B71D984D3836B810AE40E4605FF1E4F8
-- Post-repair SHA-256 is recorded in P30_1_E2_SECURITY_REPAIR_REPORT.md
-- (not embedded here — embedding would invalidate the checksum).
--
-- Scope:
--   1. tcg_card_participation — explicit TCG consent (≠ directory discoverability)
--   2. tcg_editions — catalog; seed standard-identity-v1 only
--   3. tcg_player_cards — one active standard identity card per player
--   4. tcg_identity_runtime — DB-level writes_enabled kill switch (DEFINER-read)
--   5. DEFINER RPCs: set participation, mint/activate, owner state, public reader
--
-- Explicitly NOT included: tcg_card_artwork, XP, legacy/special editions,
-- transferable holdings, gameplay cards, Share Kit / projection changes.
--
-- Rollback (dev): drop RPCs then tables (see footer). Production rollback =
-- disable RPCs + edition is_active=false / writes_enabled=false — do not DROP
-- without approval.

-- =============================================================================
-- 1. Tables
-- =============================================================================

create table if not exists public.tcg_card_participation (
  user_id uuid primary key references public.app_users (id) on delete cascade,
  participates boolean not null default false,
  consented_at timestamptz null,
  withdrawn_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tcg_card_participation_consent_audit_check check (
    (participates = false)
    or (participates = true and consented_at is not null)
  )
);

comment on table public.tcg_card_participation is
  'P30.1-E2: explicit TCG identity-card participation consent. Separate from player_profiles.is_discoverable.';

comment on column public.tcg_card_participation.participates is
  'True when the player opts into FRAGIX TCG identity cards. Not directory discoverability.';

comment on column public.tcg_card_participation.consented_at is
  'Set on first opt-in and refreshed on re-consent after withdrawal. Unchanged on repeated affirmative calls while already opted in.';

comment on column public.tcg_card_participation.withdrawn_at is
  'Set on transition to withdrawn. Cleared on re-consent. Unchanged on repeated withdraw while already withdrawn.';

create trigger trg_tcg_card_participation_updated_at
before update on public.tcg_card_participation
for each row execute function public.handle_updated_at();

create table if not exists public.tcg_editions (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  kind text not null,
  family text not null,
  transferable boolean not null default false,
  rarity_tier text not null,
  display_name text not null,
  season_label text null,
  artwork_policy text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tcg_editions_slug_check check (
    slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 3 and 64
  ),
  constraint tcg_editions_kind_check check (
    kind in ('standard_identity', 'special', 'legacy')
  ),
  constraint tcg_editions_family_check check (family in ('identity')),
  constraint tcg_editions_rarity_check check (
    rarity_tier in ('common', 'uncommon', 'rare', 'epic', 'legendary', 'exclusive')
  ),
  constraint tcg_editions_artwork_policy_check check (
    artwork_policy in ('player_avatar', 'curated_licensed')
  ),
  constraint tcg_editions_standard_not_transferable check (
    kind <> 'standard_identity' or transferable = false
  )
);

create unique index if not exists tcg_editions_slug_uidx
  on public.tcg_editions (slug);

create index if not exists tcg_editions_active_idx
  on public.tcg_editions (is_active)
  where is_active = true;

comment on table public.tcg_editions is
  'P30.1-E2: TCG edition catalog. MVP seeds standard-identity-v1 only; writes are service/admin only.';

create trigger trg_tcg_editions_updated_at
before update on public.tcg_editions
for each row execute function public.handle_updated_at();

create table if not exists public.tcg_player_cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.app_users (id) on delete cascade,
  edition_id uuid not null references public.tcg_editions (id),
  status text not null default 'active',
  level integer not null default 1,
  serial_label text not null,
  content_hash text null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tcg_player_cards_status_check check (
    status in ('draft', 'active', 'suspended', 'retired')
  ),
  constraint tcg_player_cards_level_check check (level >= 1 and level <= 99),
  constraint tcg_player_cards_serial_label_check check (
    serial_label ~ '^FX-SI-[A-Z0-9]{8}$'
  )
);

create unique index if not exists tcg_player_cards_active_user_edition_uidx
  on public.tcg_player_cards (user_id, edition_id)
  where status = 'active';

create unique index if not exists tcg_player_cards_serial_label_uidx
  on public.tcg_player_cards (serial_label);

create index if not exists tcg_player_cards_user_id_idx
  on public.tcg_player_cards (user_id);

create index if not exists tcg_player_cards_status_idx
  on public.tcg_player_cards (status)
  where status = 'active';

comment on table public.tcg_player_cards is
  'P30.1-E2: account-bound identity card instances. No combat stats, XP, or transfer fields.';

comment on column public.tcg_player_cards.level is
  'Cosmetic activity level only. Not skill, rank, or verification.';

comment on column public.tcg_player_cards.serial_label is
  'Display serial (FX-SI-********). Not a chain token id; not the internal UUID.';

create trigger trg_tcg_player_cards_updated_at
before update on public.tcg_player_cards
for each row execute function public.handle_updated_at();

-- R4: DB-level write gate (single-row). Clients have no SELECT/UPDATE grants.
-- App flag TCG_IDENTITY_WRITES_ENABLED is a separate UX/early gate only.
create table if not exists public.tcg_identity_runtime (
  singleton boolean primary key default true check (singleton),
  writes_enabled boolean not null default true,
  updated_at timestamptz not null default now()
);

comment on table public.tcg_identity_runtime is
  'P30.1-E2 R4: DB kill switch for TCG identity writers. DEFINER RPCs read this; clients have no privileges.';

insert into public.tcg_identity_runtime (singleton, writes_enabled)
values (true, true)
on conflict (singleton) do nothing;

-- Seed standard identity edition (idempotent).
insert into public.tcg_editions (
  slug, kind, family, transferable, rarity_tier, display_name, season_label, artwork_policy, is_active
)
values (
  'standard-identity-v1',
  'standard_identity',
  'identity',
  false,
  'common',
  'Identity v1',
  'Series 01',
  'player_avatar',
  true
)
on conflict (slug) do nothing;

-- =============================================================================
-- 2. RLS + explicit least-privilege grants (R5)
-- =============================================================================

alter table public.tcg_card_participation enable row level security;
alter table public.tcg_editions enable row level security;
alter table public.tcg_player_cards enable row level security;
alter table public.tcg_identity_runtime enable row level security;

drop policy if exists "tcg_card_participation owner select" on public.tcg_card_participation;
create policy "tcg_card_participation owner select"
on public.tcg_card_participation
for select
to authenticated
using (user_id = (select auth.uid()));

drop policy if exists "tcg_editions public select active" on public.tcg_editions;
create policy "tcg_editions public select active"
on public.tcg_editions
for select
to anon, authenticated
using (is_active = true);

drop policy if exists "tcg_player_cards owner select" on public.tcg_player_cards;
create policy "tcg_player_cards owner select"
on public.tcg_player_cards
for select
to authenticated
using (user_id = (select auth.uid()));

-- No policies on tcg_identity_runtime → no client row access under RLS.

-- R5: revoke everything, then grant only required SELECT. Do not assume defaults.
revoke all on table public.tcg_card_participation from public;
revoke all on table public.tcg_card_participation from anon;
revoke all on table public.tcg_card_participation from authenticated;
grant select on table public.tcg_card_participation to authenticated;

revoke all on table public.tcg_editions from public;
revoke all on table public.tcg_editions from anon;
revoke all on table public.tcg_editions from authenticated;
grant select on table public.tcg_editions to anon, authenticated;

revoke all on table public.tcg_player_cards from public;
revoke all on table public.tcg_player_cards from anon;
revoke all on table public.tcg_player_cards from authenticated;
grant select on table public.tcg_player_cards to authenticated;

revoke all on table public.tcg_identity_runtime from public;
revoke all on table public.tcg_identity_runtime from anon;
revoke all on table public.tcg_identity_runtime from authenticated;

-- =============================================================================
-- 3. RPCs
-- =============================================================================

-- 3a. set_tcg_card_participation (R1 + R4) -------------------------------------
create or replace function public.set_tcg_card_participation(p_value boolean)
returns table (
  user_id uuid,
  participates boolean,
  consented_at timestamptz,
  withdrawn_at timestamptz,
  updated_at timestamptz
)
language plpgsql
volatile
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
  if p_value is null then
    raise exception 'invalid input' using errcode = '22000';
  end if;
  if not coalesce((
    select r.writes_enabled from public.tcg_identity_runtime as r where r.singleton = true
  ), false) then
    raise exception 'tcg identity writes disabled' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.app_users as a
    where a.id = v_uid and a.status = 'active'
  ) then
    raise exception 'account not active' using errcode = '28000';
  end if;
  if not exists (
    select 1 from public.player_profiles as p
    where p.user_id = v_uid
  ) then
    raise exception 'profile not found' using errcode = '02000';
  end if;

  insert into public.tcg_card_participation (
    user_id, participates, consented_at, withdrawn_at
  )
  values (
    v_uid,
    p_value,
    case when p_value then now() else null end,
    case when p_value then null else now() end
  )
  -- Conflict target must name the PK constraint: RETURNS TABLE(user_id ...)
  -- makes bare ON CONFLICT (user_id) ambiguous under plpgsql.variable_conflict=error
  -- (same class of defect as P29.2.2 roster repair; surfaces on PG19+).
  on conflict on constraint tcg_card_participation_pkey do update
  set
    participates = excluded.participates,
    -- R1: refresh consented_at on first opt-in and on re-consent after withdrawal.
    -- Repeated affirmative while already opted in keeps consented_at unchanged.
    consented_at = case
      when excluded.participates = false
        then public.tcg_card_participation.consented_at
      when public.tcg_card_participation.participates is distinct from true
        then now()
      when public.tcg_card_participation.withdrawn_at is not null
        then now()
      else public.tcg_card_participation.consented_at
    end,
    -- R1: clear withdrawn_at on re-consent; set on transition to withdraw;
    -- repeated withdraw keeps the existing withdrawn_at.
    withdrawn_at = case
      when excluded.participates = true then null
      when public.tcg_card_participation.participates is distinct from false
        then now()
      else coalesce(public.tcg_card_participation.withdrawn_at, now())
    end,
    updated_at = now();

  if p_value is false then
    update public.tcg_player_cards as c
    set content_hash = null, updated_at = now()
    where c.user_id = v_uid;
  end if;

  return query
  select
    t.user_id,
    t.participates,
    t.consented_at,
    t.withdrawn_at,
    t.updated_at
  from public.tcg_card_participation as t
  where t.user_id = v_uid;
end;
$$;

comment on function public.set_tcg_card_participation(boolean) is
  'P30.1-E2 R1/R4: session-bound TCG participation. Fresh consented_at on new/re-consent; withdrawn_at on withdraw; DB writes_enabled gate; auth.uid() only.';

revoke all on function public.set_tcg_card_participation(boolean) from public;
revoke all on function public.set_tcg_card_participation(boolean) from anon;
grant execute on function public.set_tcg_card_participation(boolean) to authenticated;

-- 3b. mint_or_activate_standard_identity_card (R2 + R4) ------------------------
create or replace function public.mint_or_activate_standard_identity_card()
returns table (
  card_id uuid,
  user_id uuid,
  edition_slug text,
  status text,
  level integer,
  serial_label text,
  created_at timestamptz,
  updated_at timestamptz
)
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_edition_id uuid;
  v_serial text;
  v_attempts int := 0;
  v_reactivate_id uuid;
  v_lock_key bigint;
begin
  v_uid := auth.uid();
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if not coalesce((
    select r.writes_enabled from public.tcg_identity_runtime as r where r.singleton = true
  ), false) then
    raise exception 'tcg identity writes disabled' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.app_users as a
    where a.id = v_uid and a.status = 'active'
  ) then
    raise exception 'account not active' using errcode = '28000';
  end if;
  if not exists (
    select 1 from public.player_profiles as p
    where p.user_id = v_uid
  ) then
    raise exception 'profile not found' using errcode = '02000';
  end if;
  if not exists (
    select 1 from public.tcg_card_participation as t
    where t.user_id = v_uid and t.participates = true
  ) then
    raise exception 'tcg participation required' using errcode = '42501';
  end if;

  select e.id into v_edition_id
  from public.tcg_editions as e
  where e.slug = 'standard-identity-v1'
    and e.kind = 'standard_identity'
    and e.family = 'identity'
    and e.is_active = true
  limit 1;

  if v_edition_id is null then
    raise exception 'edition unavailable' using errcode = '02000';
  end if;

  -- R2: serialize concurrent mints for the same user+edition in this transaction.
  v_lock_key := ('x' || substr(md5(v_uid::text || ':' || v_edition_id::text), 1, 16))::bit(64)::bigint;
  perform pg_advisory_xact_lock(v_lock_key);

  -- Fast path: already active.
  if exists (
    select 1 from public.tcg_player_cards as c
    where c.user_id = v_uid
      and c.edition_id = v_edition_id
      and c.status = 'active'
  ) then
    return query
    select
      c.id,
      c.user_id,
      e.slug,
      c.status,
      c.level,
      c.serial_label,
      c.created_at,
      c.updated_at
    from public.tcg_player_cards as c
    join public.tcg_editions as e on e.id = c.edition_id
    where c.user_id = v_uid
      and c.edition_id = v_edition_id
      and c.status = 'active'
    order by c.created_at asc, c.id asc
    limit 1;
    return;
  end if;

  -- R2: reactivate exactly one deterministic eligible row (oldest, then id).
  select c.id into v_reactivate_id
  from public.tcg_player_cards as c
  where c.user_id = v_uid
    and c.edition_id = v_edition_id
    and c.status <> 'active'
  order by c.created_at asc, c.id asc
  limit 1
  for update;

  if v_reactivate_id is not null then
    update public.tcg_player_cards as c
    set status = 'active', content_hash = null, updated_at = now()
    where c.id = v_reactivate_id;

    return query
    select
      c.id,
      c.user_id,
      e.slug,
      c.status,
      c.level,
      c.serial_label,
      c.created_at,
      c.updated_at
    from public.tcg_player_cards as c
    join public.tcg_editions as e on e.id = c.edition_id
    where c.id = v_reactivate_id;
    return;
  end if;

  -- Insert new active card; uniqueness conflicts converge on the active row.
  loop
    v_attempts := v_attempts + 1;
    if v_attempts > 8 then
      raise exception 'serial allocation failed' using errcode = '53000';
    end if;
    v_serial := 'FX-SI-' || upper(substr(md5(random()::text || clock_timestamp()::text || v_uid::text), 1, 8));
    begin
      insert into public.tcg_player_cards (
        user_id, edition_id, status, level, serial_label
      ) values (
        v_uid, v_edition_id, 'active', 1, v_serial
      );
      exit;
    exception
      when unique_violation then
        -- Active (user, edition) won elsewhere, or serial collided — converge.
        if exists (
          select 1 from public.tcg_player_cards as c
          where c.user_id = v_uid
            and c.edition_id = v_edition_id
            and c.status = 'active'
        ) then
          exit;
        end if;
        -- Serial collision only: retry.
        null;
    end;
  end loop;

  return query
  select
    c.id,
    c.user_id,
    e.slug,
    c.status,
    c.level,
    c.serial_label,
    c.created_at,
    c.updated_at
  from public.tcg_player_cards as c
  join public.tcg_editions as e on e.id = c.edition_id
  where c.user_id = v_uid
    and c.edition_id = v_edition_id
    and c.status = 'active'
  order by c.created_at asc, c.id asc
  limit 1;
end;
$$;

comment on function public.mint_or_activate_standard_identity_card() is
  'P30.1-E2 R2/R4: idempotent mint/activate with advisory lock, single-row reactivate, unique-violation converge. Requires participates=true and writes_enabled.';

revoke all on function public.mint_or_activate_standard_identity_card() from public;
revoke all on function public.mint_or_activate_standard_identity_card() from anon;
grant execute on function public.mint_or_activate_standard_identity_card() to authenticated;

-- 3c. get_own_tcg_card_state ----------------------------------------------------
create or replace function public.get_own_tcg_card_state()
returns table (
  participates boolean,
  consented_at timestamptz,
  withdrawn_at timestamptz,
  is_discoverable boolean,
  card_id uuid,
  card_status text,
  cosmetic_level integer,
  serial_label text,
  edition_slug text,
  edition_display_name text,
  rarity_tier text,
  edition_active boolean,
  display_name text,
  handle text,
  game_name text,
  primary_role text,
  region_code text,
  avatar_path text
)
language plpgsql
stable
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

  return query
  select
    coalesce(part.participates, false) as participates,
    part.consented_at,
    part.withdrawn_at,
    coalesce(pp.is_discoverable, false) as is_discoverable,
    c.id as card_id,
    c.status as card_status,
    c.level as cosmetic_level,
    c.serial_label,
    e.slug as edition_slug,
    e.display_name as edition_display_name,
    e.rarity_tier,
    coalesce(e.is_active, false) as edition_active,
    pp.display_name,
    pp.handle,
    g.name as game_name,
    pgp.primary_role,
    pgp.region_code,
    pp.avatar_path
  from public.player_profiles as pp
  left join public.tcg_card_participation as part on part.user_id = pp.user_id
  left join lateral (
    select c0.*
    from public.tcg_player_cards as c0
    join public.tcg_editions as e0 on e0.id = c0.edition_id
    where c0.user_id = pp.user_id
      and e0.slug = 'standard-identity-v1'
    order by case when c0.status = 'active' then 0 else 1 end, c0.created_at asc, c0.id asc
    limit 1
  ) as c on true
  left join public.tcg_editions as e on e.id = c.edition_id
  left join lateral (
    select pgp0.*
    from public.player_game_profiles as pgp0
    where pgp0.player_user_id = pp.user_id
    order by pgp0.game_key asc
    limit 1
  ) as pgp on true
  left join public.games as g on g.key = pgp.game_key
  where pp.user_id = v_uid;
end;
$$;

comment on function public.get_own_tcg_card_state() is
  'P30.1-E2: owner-only TCG identity card + participation snapshot. auth.uid() only.';

revoke all on function public.get_own_tcg_card_state() from public;
revoke all on function public.get_own_tcg_card_state() from anon;
grant execute on function public.get_own_tcg_card_state() to authenticated;

-- 3d. get_public_tcg_identity_card (R3) ----------------------------------------
-- Aligns with get_player_by_handle eligibility (discoverable + complete + active
-- user + visible game + active game), PLUS TCG participates + active card/edition.
-- Intentional difference vs search_player_directory: does NOT require BGMI
-- ownership registry eligibility (search-only gate from FRAGIX-C1A).
create or replace function public.get_public_tcg_identity_card(p_handle text)
returns table (
  handle text,
  display_name text,
  avatar_url text,
  game_name text,
  primary_role text,
  region_code text,
  edition_slug text,
  edition_display_name text,
  rarity_tier text,
  cosmetic_level integer,
  serial_label text
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    pp.handle,
    pp.display_name,
    pp.avatar_path as avatar_url,
    g.name as game_name,
    pgp.primary_role,
    pgp.region_code,
    e.slug as edition_slug,
    e.display_name as edition_display_name,
    e.rarity_tier,
    c.level as cosmetic_level,
    c.serial_label
  from public.player_profiles as pp
  join public.app_users as au on au.id = pp.user_id
  join public.tcg_card_participation as part
    on part.user_id = pp.user_id and part.participates = true
  join public.tcg_player_cards as c
    on c.user_id = pp.user_id and c.status = 'active'
  join public.tcg_editions as e
    on e.id = c.edition_id
   and e.is_active = true
   and e.kind = 'standard_identity'
   and e.family = 'identity'
  join public.player_game_profiles as pgp
    on pgp.player_user_id = pp.user_id
   and pgp.is_visible = true
  join public.games as g
    on g.key = pgp.game_key
   and g.is_active = true
  where pg_catalog.lower(pp.handle) = pg_catalog.lower(pg_catalog.btrim(coalesce(p_handle, '')))
    and pg_catalog.lower(pg_catalog.btrim(coalesce(p_handle, ''))) ~ '^[a-z0-9_]{3,20}$'
    and pp.is_discoverable = true
    and public.player_profile_is_complete(pp.user_id)
    and au.status = 'active'
  order by pgp.game_key asc
  limit 1;
$$;

comment on function public.get_public_tcg_identity_card(text) is
  'P30.1-E2 R3: public identity card allowlist. Gates: participates + discoverable + complete + active user + visible/active game + active card/edition. No ownership search gate. No projection widening.';

revoke all on function public.get_public_tcg_identity_card(text) from public;
revoke all on function public.get_public_tcg_identity_card(text) from anon, authenticated;
grant execute on function public.get_public_tcg_identity_card(text) to anon, authenticated;

-- =============================================================================
-- Rollback notes (dev only — do not run against production without approval):
--   drop function if exists public.get_public_tcg_identity_card(text);
--   drop function if exists public.get_own_tcg_card_state();
--   drop function if exists public.mint_or_activate_standard_identity_card();
--   drop function if exists public.set_tcg_card_participation(boolean);
--   drop table if exists public.tcg_player_cards;
--   drop table if exists public.tcg_editions;
--   drop table if exists public.tcg_card_participation;
--   drop table if exists public.tcg_identity_runtime;
-- =============================================================================
