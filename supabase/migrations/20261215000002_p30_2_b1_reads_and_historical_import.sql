-- P30.2-B1 — Admin read/write kill-switch separation + historical dataset import
-- Local migration draft. Production apply is NOT authorized in this phase.
--
-- Depends on: 20261215000001_p30_2_b_collectible_subjects.sql (local draft)
--             and prerequisite identity/admin tables (app_users, platform_admins,
--             is_super_admin, tcg_* from E2).
--
-- Scope:
--   A3. collectibles_assert_curated_reader — Super Admin reads without write kill switch
--   A3. admin_list_historical_players uses reader assert (writes still use writer assert)
--   B.  Import batches, raw row archive, stat snapshots, achievement claims
--   B.  Historical player private curation attributes (DOB never public)
--   B.  Admin import RPCs (preview/apply idempotent by source checksum)
--
-- Does NOT: publish players, approve likeness, create gallery, auto-merge,
--           expose subjective ratings publicly, or apply to production.

-- =============================================================================
-- A3. Reader assert (Super Admin only; ignore curated_writes_enabled)
-- =============================================================================

create or replace function public.collectibles_assert_curated_reader()
returns uuid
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
  if not public.is_super_admin() then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  return v_uid;
end;
$$;

comment on function public.collectibles_assert_curated_reader() is
  'P30.2-B1: Super Admin read gate. Does NOT check collectibles_runtime.curated_writes_enabled.';

revoke all on function public.collectibles_assert_curated_reader() from public;
revoke all on function public.collectibles_assert_curated_reader() from anon, authenticated;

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
  perform public.collectibles_assert_curated_reader();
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
-- B. Extend historical_players with private curation attributes
-- =============================================================================

alter table public.historical_players
  add column if not exists source_player_id text null
    check (source_player_id is null or char_length(btrim(source_player_id)) between 1 and 64),
  add column if not exists real_name text null
    check (real_name is null or char_length(real_name) <= 120),
  add column if not exists date_of_birth date null,
  add column if not exists era_label text null
    check (era_label is null or char_length(era_label) <= 80),
  add column if not exists competitive_status text null
    check (competitive_status is null or char_length(competitive_status) <= 80),
  add column if not exists primary_role text null
    check (primary_role is null or char_length(primary_role) <= 80),
  add column if not exists secondary_role text null
    check (secondary_role is null or char_length(secondary_role) <= 80),
  add column if not exists current_or_last_team text null
    check (current_or_last_team is null or char_length(current_or_last_team) <= 120),
  add column if not exists notable_teams text[] not null default '{}',
  add column if not exists signature_card_title text null
    check (signature_card_title is null or char_length(signature_card_title) <= 120),
  add column if not exists proposed_rarity_tier text null
    check (proposed_rarity_tier is null or char_length(proposed_rarity_tier) <= 40),
  add column if not exists verification_state text not null default 'imported_unverified'
    check (verification_state in (
      'imported_unverified', 'under_review', 'verified', 'disputed', 'rejected'
    ));

create unique index if not exists historical_players_source_player_uidx
  on public.historical_players (source_player_id)
  where source_player_id is not null;

comment on column public.historical_players.date_of_birth is
  'P30.2-B1: private. Never project publicly.';
comment on column public.historical_players.verification_state is
  'P30.2-B1: dataset/claim verification — independent of publication lifecycle status.';

-- =============================================================================
-- B. Import batches + raw archive + claims
-- =============================================================================

create table if not exists public.collectible_import_batches (
  id uuid primary key default gen_random_uuid(),
  source_filename text not null
    check (char_length(btrim(source_filename)) between 1 and 240),
  source_sha256 text not null
    check (source_sha256 ~ '^[A-F0-9]{64}$'),
  import_version int not null default 1 check (import_version >= 1),
  row_count int not null check (row_count >= 0),
  valid_row_count int not null default 0 check (valid_row_count >= 0),
  invalid_row_count int not null default 0 check (invalid_row_count >= 0),
  status text not null default 'previewed'
    check (status in ('previewed', 'applied', 'superseded', 'failed')),
  dry_run boolean not null default true,
  dataset_provenance text not null
    check (char_length(dataset_provenance) between 10 and 4000),
  validation_summary jsonb not null default '{}'::jsonb,
  imported_by uuid not null references public.app_users (id) on delete restrict,
  created_at timestamptz not null default now(),
  applied_at timestamptz null,
  unique (source_sha256, import_version)
);

create index if not exists collectible_import_batches_sha_idx
  on public.collectible_import_batches (source_sha256);

comment on table public.collectible_import_batches is
  'P30.2-B1: controlled historical CSV import batches. Idempotent on (sha256, version).';

alter table public.collectible_import_batches enable row level security;

create policy collectible_import_batches_admin_select
on public.collectible_import_batches
for select to authenticated
using (public.is_super_admin());

revoke all on table public.collectible_import_batches from public;
revoke all on table public.collectible_import_batches from anon;
revoke all on table public.collectible_import_batches from authenticated;
grant select on table public.collectible_import_batches to authenticated;

create table if not exists public.collectible_import_raw_rows (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.collectible_import_batches (id) on delete cascade,
  source_row_number int not null check (source_row_number >= 1),
  source_player_id text not null
    check (char_length(btrim(source_player_id)) between 1 and 64),
  raw_payload jsonb not null,
  validation_ok boolean not null,
  validation_errors text[] not null default '{}',
  historical_player_id uuid null references public.historical_players (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (batch_id, source_row_number),
  unique (batch_id, source_player_id)
);

create index if not exists collectible_import_raw_rows_player_idx
  on public.collectible_import_raw_rows (source_player_id);

comment on table public.collectible_import_raw_rows is
  'P30.2-B1: immutable raw CSV row archive including private/subjective fields. Never public.';

alter table public.collectible_import_raw_rows enable row level security;

create policy collectible_import_raw_rows_admin_select
on public.collectible_import_raw_rows
for select to authenticated
using (public.is_super_admin());

revoke all on table public.collectible_import_raw_rows from public;
revoke all on table public.collectible_import_raw_rows from anon;
revoke all on table public.collectible_import_raw_rows from authenticated;
grant select on table public.collectible_import_raw_rows to authenticated;

create table if not exists public.historical_player_stat_snapshots (
  id uuid primary key default gen_random_uuid(),
  historical_player_id uuid not null references public.historical_players (id) on delete cascade,
  batch_id uuid null references public.collectible_import_batches (id) on delete set null,
  metric_key text not null
    check (metric_key in (
      'combined_kills', 'combined_damage', 'avg_survival_time', 'total_survival_minutes'
    )),
  original_value text not null,
  normalized_value numeric null,
  unit text not null
    check (unit in ('count', 'damage', 'mm:ss', 'minutes')),
  is_approximate boolean not null default true,
  coverage_description text not null default
    'Tier-1/A-Tier and major-finals estimate (dataset-level provenance)',
  source_label text not null default 'indian_pubg_bgmi_legends_2018_2026.csv',
  verification_state text not null default 'imported_unverified'
    check (verification_state in (
      'imported_unverified', 'under_review', 'verified', 'disputed', 'rejected'
    )),
  methodology_note text null
    check (methodology_note is null or char_length(methodology_note) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint historical_player_stat_snapshots_uniq
    unique (historical_player_id, metric_key, batch_id)
);

create index if not exists historical_player_stat_snapshots_player_idx
  on public.historical_player_stat_snapshots (historical_player_id);

create trigger trg_historical_player_stat_snapshots_updated_at
before update on public.historical_player_stat_snapshots
for each row execute function public.handle_updated_at();

comment on table public.historical_player_stat_snapshots is
  'P30.2-B1: approximate career aggregates. Not official unified totals.';

alter table public.historical_player_stat_snapshots enable row level security;

create policy historical_player_stat_snapshots_admin_select
on public.historical_player_stat_snapshots
for select to authenticated
using (public.is_super_admin());

revoke all on table public.historical_player_stat_snapshots from public;
revoke all on table public.historical_player_stat_snapshots from anon;
revoke all on table public.historical_player_stat_snapshots from authenticated;
grant select on table public.historical_player_stat_snapshots to authenticated;

create table if not exists public.historical_player_achievement_claims (
  id uuid primary key default gen_random_uuid(),
  historical_player_id uuid not null references public.historical_players (id) on delete cascade,
  batch_id uuid null references public.collectible_import_batches (id) on delete set null,
  claim_kind text not null
    check (claim_kind in ('major_tournaments_won', 'individual_awards', 'career_highlights')),
  claim_text text not null
    check (char_length(btrim(claim_text)) between 1 and 4000),
  verification_state text not null default 'imported_unverified'
    check (verification_state in (
      'imported_unverified', 'under_review', 'verified', 'disputed', 'rejected'
    )),
  source_label text not null default 'indian_pubg_bgmi_legends_2018_2026.csv',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists historical_player_achievement_claims_player_idx
  on public.historical_player_achievement_claims (historical_player_id);

create trigger trg_historical_player_achievement_claims_updated_at
before update on public.historical_player_achievement_claims
for each row execute function public.handle_updated_at();

comment on table public.historical_player_achievement_claims is
  'P30.2-B1: imported text claims pending individual verification. Not auto-approved.';

alter table public.historical_player_achievement_claims enable row level security;

create policy historical_player_achievement_claims_admin_select
on public.historical_player_achievement_claims
for select to authenticated
using (public.is_super_admin());

revoke all on table public.historical_player_achievement_claims from public;
revoke all on table public.historical_player_achievement_claims from anon;
revoke all on table public.historical_player_achievement_claims from authenticated;
grant select on table public.historical_player_achievement_claims to authenticated;

-- =============================================================================
-- B. Import apply RPC (session Super Admin + write kill switch)
-- =============================================================================

create or replace function public.admin_apply_historical_csv_import(
  p_source_filename text,
  p_source_sha256 text,
  p_dataset_provenance text,
  p_rows jsonb,
  p_dry_run boolean default true,
  p_force_new_version boolean default false
)
returns table (
  batch_id uuid,
  status text,
  dry_run boolean,
  import_version int,
  created_players int,
  reused_players int,
  duplicate_warnings int,
  raw_rows_written int,
  stats_written int,
  claims_written int,
  skipped_existing_batch boolean
)
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_existing uuid;
  v_existing_status text;
  v_version int := 1;
  v_batch uuid;
  v_row jsonb;
  v_idx int := 0;
  v_source_id text;
  v_ign text;
  v_norm text;
  v_slug text;
  v_hp uuid;
  v_subject uuid;
  v_created int := 0;
  v_reused int := 0;
  v_dup_warn int := 0;
  v_raw int := 0;
  v_stats int := 0;
  v_claims int := 0;
  v_valid int := 0;
  v_invalid int := 0;
  v_row_count int;
  v_errors text[];
  v_metric text;
  v_orig text;
  v_norm_num numeric;
  v_unit text;
  v_claim_kind text;
  v_claim_text text;
  v_mm int;
  v_ss int;
begin
  v_uid := public.collectibles_assert_curated_writer();

  if p_source_filename is null or btrim(p_source_filename) = ''
     or p_source_sha256 is null or p_source_sha256 !~ '^[A-F0-9]{64}$'
     or p_dataset_provenance is null or char_length(btrim(p_dataset_provenance)) < 10
     or p_rows is null or jsonb_typeof(p_rows) <> 'array' then
    raise exception 'invalid input' using errcode = '22000';
  end if;

  v_row_count := jsonb_array_length(p_rows);

  select b.id, b.status into v_existing, v_existing_status
  from public.collectible_import_batches as b
  where b.source_sha256 = p_source_sha256
    and b.status = 'applied'
  order by b.import_version desc
  limit 1;

  if v_existing is not null and not coalesce(p_force_new_version, false) and not coalesce(p_dry_run, true) then
    batch_id := v_existing;
    status := v_existing_status;
    dry_run := false;
    import_version := (
      select b.import_version from public.collectible_import_batches as b where b.id = v_existing
    );
    created_players := 0;
    reused_players := 0;
    duplicate_warnings := 0;
    raw_rows_written := 0;
    stats_written := 0;
    claims_written := 0;
    skipped_existing_batch := true;
    return next;
    return;
  end if;

  if coalesce(p_force_new_version, false) then
    select coalesce(max(b.import_version), 0) + 1 into v_version
    from public.collectible_import_batches as b
    where b.source_sha256 = p_source_sha256;
  elsif exists (
    select 1 from public.collectible_import_batches as b
    where b.source_sha256 = p_source_sha256
  ) then
    select coalesce(max(b.import_version), 0) + 1 into v_version
    from public.collectible_import_batches as b
    where b.source_sha256 = p_source_sha256;
  end if;

  -- Dry-run computes summary only (no durable writes). Apply persists a batch.
  if not coalesce(p_dry_run, true) then
    insert into public.collectible_import_batches (
      source_filename, source_sha256, import_version, row_count,
      status, dry_run, dataset_provenance, imported_by, validation_summary
    ) values (
      btrim(p_source_filename),
      p_source_sha256,
      v_version,
      v_row_count,
      'applied',
      false,
      btrim(p_dataset_provenance),
      v_uid,
      jsonb_build_object('phase', 'p30.2-b1')
    )
    returning id into v_batch;
  end if;

  for v_row in select * from jsonb_array_elements(p_rows)
  loop
    v_idx := v_idx + 1;
    v_errors := '{}';
    v_source_id := nullif(btrim(coalesce(v_row->>'player_id', '')), '');
    v_ign := nullif(btrim(coalesce(v_row->>'ign', '')), '');

    if v_source_id is null then
      v_errors := array_append(v_errors, 'missing_player_id');
    end if;
    if v_ign is null then
      v_errors := array_append(v_errors, 'missing_ign');
    end if;

    if coalesce(cardinality(v_errors), 0) > 0 then
      v_invalid := v_invalid + 1;
      if not coalesce(p_dry_run, true) then
        insert into public.collectible_import_raw_rows (
          batch_id, source_row_number, source_player_id, raw_payload, validation_ok, validation_errors
        ) values (
          v_batch, v_idx, coalesce(v_source_id, 'invalid-' || v_idx::text), v_row, false, v_errors
        );
        v_raw := v_raw + 1;
      end if;
      continue;
    end if;

    v_valid := v_valid + 1;
    v_norm := public.collectibles_normalize_display_name(v_ign);

    -- Duplicate warning: another active historical with same normalized IGN, different source id
    if exists (
      select 1 from public.historical_players as h
      where h.normalized_display_name = v_norm
        and h.status <> 'retired'
        and (h.source_player_id is distinct from v_source_id)
    ) then
      v_dup_warn := v_dup_warn + 1;
    end if;

    -- Also warn on in-file normalized IGN collisions vs earlier rows
    if exists (
      select 1
      from jsonb_array_elements(p_rows) with ordinality as prior(row, ord)
      where prior.ord < v_idx
        and public.collectibles_normalize_display_name(prior.row->>'ign') = v_norm
        and nullif(btrim(coalesce(prior.row->>'player_id', '')), '') is distinct from v_source_id
    ) then
      v_dup_warn := v_dup_warn + 1;
    end if;

    select h.id into v_hp
    from public.historical_players as h
    where h.source_player_id = v_source_id;

    if coalesce(p_dry_run, true) then
      if v_hp is null then
        v_created := v_created + 1;
      else
        v_reused := v_reused + 1;
      end if;
      continue;
    end if;

    if v_hp is null then
      v_slug := lower(regexp_replace(v_ign, '[^a-zA-Z0-9]+', '-', 'g'));
      v_slug := trim(both '-' from v_slug);
      if char_length(v_slug) < 3 then
        v_slug := 'hp-' || v_source_id;
      end if;
      if char_length(v_slug) > 64 then
        v_slug := left(v_slug, 64);
      end if;
      -- ensure slug uniqueness
      while exists (select 1 from public.collectible_subjects as s where s.slug = v_slug) loop
        v_slug := left(v_slug, 50) || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 6);
      end loop;

      insert into public.historical_players (
        display_name, normalized_display_name, short_bio, primary_game_key, status,
        created_by, source_player_id, real_name, date_of_birth, era_label,
        competitive_status, primary_role, secondary_role, current_or_last_team,
        notable_teams, signature_card_title, proposed_rarity_tier, verification_state
      ) values (
        v_ign,
        v_norm,
        nullif(btrim(coalesce(v_row->>'career_highlights', '')), ''),
        'bgmi',
        'draft',
        v_uid,
        v_source_id,
        nullif(btrim(coalesce(v_row->>'real_name', '')), ''),
        case
          when coalesce(v_row->>'dob', '') ~ '^\d{4}-\d{2}-\d{2}$'
            then (v_row->>'dob')::date
          else null
        end,
        nullif(btrim(coalesce(v_row->>'era', '')), ''),
        nullif(btrim(coalesce(v_row->>'status', '')), ''),
        nullif(btrim(coalesce(v_row->>'primary_role', '')), ''),
        nullif(btrim(coalesce(v_row->>'secondary_role', '')), ''),
        nullif(btrim(coalesce(v_row->>'current_or_last_team', '')), ''),
        case
          when nullif(btrim(coalesce(v_row->>'notable_teams', '')), '') is null then '{}'::text[]
          else string_to_array(v_row->>'notable_teams', ',')
        end,
        nullif(btrim(coalesce(v_row->>'signature_card_title', '')), ''),
        nullif(btrim(coalesce(v_row->>'rarity_tier', '')), ''),
        'imported_unverified'
      )
      returning id into v_hp;

      insert into public.collectible_subjects (
        kind, slug, historical_player_id, user_id, status, created_by
      ) values (
        'historical', v_slug, v_hp, null, 'active', v_uid
      )
      returning id into v_subject;

      v_created := v_created + 1;
      perform public.collectibles_write_audit(
        v_uid, 'historical_import_create', 'historical_players', v_hp,
        jsonb_build_object('source_player_id', v_source_id, 'batch_id', v_batch)
      );
    else
      v_reused := v_reused + 1;
      update public.historical_players as h
      set
        real_name = coalesce(nullif(btrim(coalesce(v_row->>'real_name', '')), ''), h.real_name),
        era_label = coalesce(nullif(btrim(coalesce(v_row->>'era', '')), ''), h.era_label),
        competitive_status = coalesce(nullif(btrim(coalesce(v_row->>'status', '')), ''), h.competitive_status),
        primary_role = coalesce(nullif(btrim(coalesce(v_row->>'primary_role', '')), ''), h.primary_role),
        secondary_role = coalesce(nullif(btrim(coalesce(v_row->>'secondary_role', '')), ''), h.secondary_role),
        current_or_last_team = coalesce(nullif(btrim(coalesce(v_row->>'current_or_last_team', '')), ''), h.current_or_last_team),
        signature_card_title = coalesce(nullif(btrim(coalesce(v_row->>'signature_card_title', '')), ''), h.signature_card_title),
        proposed_rarity_tier = coalesce(nullif(btrim(coalesce(v_row->>'rarity_tier', '')), ''), h.proposed_rarity_tier),
        updated_by = v_uid,
        updated_at = now()
      where h.id = v_hp
        and h.status in ('draft', 'under_review', 'approved');
    end if;

    insert into public.collectible_import_raw_rows (
      batch_id, source_row_number, source_player_id, raw_payload,
      validation_ok, validation_errors, historical_player_id
    ) values (
      v_batch, v_idx, v_source_id, v_row, true, '{}', v_hp
    );
    v_raw := v_raw + 1;

    -- Stats (subjective ratings stay only in raw_payload)
    foreach v_metric in array array[
      'combined_kills', 'combined_damage', 'avg_survival_time', 'total_survival_minutes'
    ]
    loop
      v_orig := nullif(btrim(coalesce(v_row->>v_metric, '')), '');
      if v_orig is null then
        continue;
      end if;
      v_norm_num := null;
      if v_metric = 'avg_survival_time' then
        v_unit := 'mm:ss';
        if v_orig ~ '^\d{1,2}:\d{2}$' then
          v_mm := split_part(v_orig, ':', 1)::int;
          v_ss := split_part(v_orig, ':', 2)::int;
          v_norm_num := (v_mm * 60 + v_ss)::numeric;
        end if;
      elsif v_metric = 'total_survival_minutes' then
        v_unit := 'minutes';
        if v_orig ~ '^\d+(\.\d+)?$' then
          v_norm_num := v_orig::numeric;
        end if;
      elsif v_metric = 'combined_damage' then
        v_unit := 'damage';
        if v_orig ~ '^\d+(\.\d+)?$' then
          v_norm_num := v_orig::numeric;
        end if;
      else
        v_unit := 'count';
        if v_orig ~ '^\d+(\.\d+)?$' then
          v_norm_num := v_orig::numeric;
        end if;
      end if;

      insert into public.historical_player_stat_snapshots (
        historical_player_id, batch_id, metric_key, original_value, normalized_value,
        unit, is_approximate, verification_state, methodology_note
      ) values (
        v_hp, v_batch, v_metric, v_orig, v_norm_num, v_unit, true, 'imported_unverified',
        'Dataset-level Liquipedia/eSportStats Tier-1/A-Tier major-finals estimate; not per-match verified.'
      )
      on conflict on constraint historical_player_stat_snapshots_uniq do nothing;
      v_stats := v_stats + 1;
    end loop;

    foreach v_claim_kind in array array[
      'major_tournaments_won', 'individual_awards', 'career_highlights'
    ]
    loop
      v_claim_text := nullif(btrim(coalesce(v_row->>v_claim_kind, '')), '');
      if v_claim_text is null then
        continue;
      end if;
      insert into public.historical_player_achievement_claims (
        historical_player_id, batch_id, claim_kind, claim_text, verification_state
      ) values (
        v_hp, v_batch, v_claim_kind, v_claim_text, 'imported_unverified'
      );
      v_claims := v_claims + 1;
    end loop;
  end loop;

  if not coalesce(p_dry_run, true) then
    update public.collectible_import_batches as b
    set
      valid_row_count = v_valid,
      invalid_row_count = v_invalid,
      applied_at = now(),
      validation_summary = jsonb_build_object(
        'valid', v_valid,
        'invalid', v_invalid,
        'duplicate_warnings', v_dup_warn,
        'created_players', v_created,
        'reused_players', v_reused
      )
    where b.id = v_batch;
  end if;

  batch_id := v_batch; -- null on dry-run
  status := case when coalesce(p_dry_run, true) then 'previewed' else 'applied' end;
  dry_run := coalesce(p_dry_run, true);
  import_version := v_version;
  created_players := v_created;
  reused_players := v_reused;
  duplicate_warnings := v_dup_warn;
  raw_rows_written := v_raw;
  stats_written := v_stats;
  claims_written := v_claims;
  skipped_existing_batch := false;
  return next;
end;
$$;

revoke all on function public.admin_apply_historical_csv_import(text, text, text, jsonb, boolean, boolean) from public;
revoke all on function public.admin_apply_historical_csv_import(text, text, text, jsonb, boolean, boolean) from anon;
grant execute on function public.admin_apply_historical_csv_import(text, text, text, jsonb, boolean, boolean) to authenticated;

create or replace function public.admin_list_import_batches(
  p_limit int default 20
)
returns table (
  batch_id uuid,
  source_filename text,
  source_sha256 text,
  import_version int,
  status text,
  dry_run boolean,
  row_count int,
  valid_row_count int,
  invalid_row_count int,
  validation_summary jsonb,
  created_at timestamptz,
  applied_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.collectibles_assert_curated_reader();
  return query
  select
    b.id,
    b.source_filename,
    b.source_sha256,
    b.import_version,
    b.status,
    b.dry_run,
    b.row_count,
    b.valid_row_count,
    b.invalid_row_count,
    b.validation_summary,
    b.created_at,
    b.applied_at
  from public.collectible_import_batches as b
  order by b.created_at desc
  limit greatest(1, least(coalesce(p_limit, 20), 100));
end;
$$;

revoke all on function public.admin_list_import_batches(int) from public;
revoke all on function public.admin_list_import_batches(int) from anon;
grant execute on function public.admin_list_import_batches(int) to authenticated;

create or replace function public.admin_set_claim_verification_state(
  p_claim_id uuid,
  p_verification_state text
)
returns table (
  claim_id uuid,
  verification_state text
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
  if p_verification_state is null or p_verification_state not in (
    'imported_unverified', 'under_review', 'verified', 'disputed', 'rejected'
  ) then
    raise exception 'invalid input' using errcode = '22000';
  end if;

  update public.historical_player_achievement_claims as c
  set verification_state = p_verification_state, updated_at = now()
  where c.id = p_claim_id
  returning c.id, c.verification_state into claim_id, verification_state;

  if claim_id is null then
    raise exception 'claim not found' using errcode = '02000';
  end if;

  perform public.collectibles_write_audit(
    v_uid, 'achievement_claim_verify', 'historical_player_achievement_claims', claim_id,
    jsonb_build_object('verification_state', verification_state)
  );
  return next;
end;
$$;

revoke all on function public.admin_set_claim_verification_state(uuid, text) from public;
revoke all on function public.admin_set_claim_verification_state(uuid, text) from anon;
grant execute on function public.admin_set_claim_verification_state(uuid, text) to authenticated;

create or replace function public.admin_set_stat_verification_state(
  p_snapshot_id uuid,
  p_verification_state text
)
returns table (
  snapshot_id uuid,
  verification_state text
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
  if p_verification_state is null or p_verification_state not in (
    'imported_unverified', 'under_review', 'verified', 'disputed', 'rejected'
  ) then
    raise exception 'invalid input' using errcode = '22000';
  end if;

  update public.historical_player_stat_snapshots as s
  set verification_state = p_verification_state, updated_at = now()
  where s.id = p_snapshot_id
  returning s.id, s.verification_state into snapshot_id, verification_state;

  if snapshot_id is null then
    raise exception 'snapshot not found' using errcode = '02000';
  end if;

  perform public.collectibles_write_audit(
    v_uid, 'stat_snapshot_verify', 'historical_player_stat_snapshots', snapshot_id,
    jsonb_build_object('verification_state', verification_state)
  );
  return next;
end;
$$;

revoke all on function public.admin_set_stat_verification_state(uuid, text) from public;
revoke all on function public.admin_set_stat_verification_state(uuid, text) from anon;
grant execute on function public.admin_set_stat_verification_state(uuid, text) to authenticated;

-- Rollback notes (dev only):
--   drop function if exists public.admin_set_stat_verification_state(uuid, text);
--   drop function if exists public.admin_set_claim_verification_state(uuid, text);
--   drop function if exists public.admin_list_import_batches(int);
--   drop function if exists public.admin_apply_historical_csv_import(text, text, text, jsonb, boolean, boolean);
--   drop function if exists public.collectibles_assert_curated_reader();
--   drop table if exists public.historical_player_achievement_claims;
--   drop table if exists public.historical_player_stat_snapshots;
--   drop table if exists public.collectible_import_raw_rows;
--   drop table if exists public.collectible_import_batches;
