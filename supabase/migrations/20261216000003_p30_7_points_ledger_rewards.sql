-- P30.7 / P30.7.1 / P30.7.3 — Collectibles points ledger + initial reward engine
-- Project: Esports knniommcyyhbyiwljisk. Never LMS.
--
-- Scope:
--   - Append-only earned_points ledger + balance projection
--   - Immutable versioned reward rules + idempotent claims
--   - Daily login (Asia/Kolkata), profile completion, BGMI ownership approved
--   - Fail-closed economy kill switch (default OFF; migration does not enable)
--   - Scoped idempotency + request fingerprints (P30.7.1)
--   - Admin adjust + immutable reversals (P30.7.1)
--   - Entry-type allowlist, reversal-aware caps, rule lifecycle, replay-first (P30.7.3)
--
-- Cap policy (locked documentation — P30.7.3):
--   - Rules with bypass_earn_caps = true (one-time milestones) do NOT count
--     toward daily/weekly soft caps and may grant even when caps are exhausted.
--   - Cap consumption for a FRAGIX day/week = sum(original reward credits in that
--     period with counts_toward_earn_cap) minus sum(reversal amounts linked via
--     reverses_ledger_id to those originals). Attribution uses the ORIGINAL
--     entry's created_at period — not the reversal's timestamp.
--   - Per-original contribution is floored at 0 (never negative).
--   - Admin adjustments and non-cap rewards do not affect earn caps.
--
-- Ledger apply allowlist (P30.7.3): reward | admin_adjust | reversal only.
--   pack_spend / purchase_grant remain table-check values for P30.8 extension
--   but are rejected by collectibles_apply_balance_delta until that milestone
--   explicitly widens the helper allowlist with pack-safe validation.
--
-- Out of scope:
--   - Packs, inventory, payments, tournament/scrim rewards
--   - Face publication / Storage policy changes
--   - Enabling economy_writes_enabled (remains false after apply)
--
-- Production apply is NOT authorized by this file alone.
-- Requires separate explicit approval before db push / migration apply.
-- This file replaces the unapplied local 000003 draft (prod head 000002).

-- =============================================================================
-- 1. Runtime economy controls (extend collectibles_runtime) — FAIL CLOSED
-- =============================================================================

alter table public.collectibles_runtime
  add column if not exists economy_writes_enabled boolean not null default false;

alter table public.collectibles_runtime
  add column if not exists fragix_timezone text not null default 'Asia/Kolkata';

alter table public.collectibles_runtime
  add column if not exists daily_earn_cap bigint not null default 100;

alter table public.collectibles_runtime
  add column if not exists weekly_earn_cap bigint not null default 500;

-- Migration must never leave writes enabled (idempotent re-apply stays fail-closed).
update public.collectibles_runtime
set
  economy_writes_enabled = false,
  updated_at = now()
where singleton = true;

do $$
begin
  if not exists (
    select 1
    from pg_catalog.pg_constraint
    where conname = 'collectibles_runtime_daily_earn_cap_check'
      and conrelid = 'public.collectibles_runtime'::regclass
  ) then
    alter table public.collectibles_runtime
      add constraint collectibles_runtime_daily_earn_cap_check
      check (daily_earn_cap >= 0);
  end if;
  if not exists (
    select 1
    from pg_catalog.pg_constraint
    where conname = 'collectibles_runtime_weekly_earn_cap_check'
      and conrelid = 'public.collectibles_runtime'::regclass
  ) then
    alter table public.collectibles_runtime
      add constraint collectibles_runtime_weekly_earn_cap_check
      check (weekly_earn_cap >= 0);
  end if;
  if not exists (
    select 1
    from pg_catalog.pg_constraint
    where conname = 'collectibles_runtime_fragix_timezone_check'
      and conrelid = 'public.collectibles_runtime'::regclass
  ) then
    alter table public.collectibles_runtime
      add constraint collectibles_runtime_fragix_timezone_check
      check (fragix_timezone = 'Asia/Kolkata');
  end if;
end
$$;

comment on column public.collectibles_runtime.economy_writes_enabled is
  'P30.7.1 fail-closed kill switch. Default false. Migration forces false. Manual enable only with explicit approval.';
comment on column public.collectibles_runtime.fragix_timezone is
  'FRAGIX calendar timezone for daily reward period_key. Locked to Asia/Kolkata.';

-- =============================================================================
-- 1b. Schema preconditions (P30.7.3) — fail closed on incompatible leftovers
-- =============================================================================

do $$
declare
  v_missing text;
begin
  if to_regclass('public.collectibles_runtime') is null then
    raise exception 'P30.7 precondition failed: public.collectibles_runtime missing'
      using errcode = 'P0001';
  end if;
  if to_regclass('public.app_users') is null then
    raise exception 'P30.7 precondition failed: public.app_users missing'
      using errcode = 'P0001';
  end if;

  -- If a prior draft created economy tables, require P30.7.1+ columns.
  if to_regclass('public.collectibles_points_ledger') is not null then
    select string_agg(c.col, ', ')
    into v_missing
    from (
      values
        ('operation_code'),
        ('request_fingerprint'),
        ('counts_toward_earn_cap'),
        ('reverses_ledger_id'),
        ('rule_slug')
    ) as c(col)
    where not exists (
      select 1
      from information_schema.columns as ic
      where ic.table_schema = 'public'
        and ic.table_name = 'collectibles_points_ledger'
        and ic.column_name = c.col
    );
    if v_missing is not null then
      raise exception
        'P30.7 incompatible pre-existing collectibles_points_ledger (missing: %)',
        v_missing
        using errcode = 'P0001';
    end if;
  end if;

  if to_regclass('public.collectibles_reward_claims') is not null then
    select string_agg(c.col, ', ')
    into v_missing
    from (
      values
        ('rule_slug'),
        ('amount_awarded'),
        ('operation_code'),
        ('request_fingerprint')
    ) as c(col)
    where not exists (
      select 1
      from information_schema.columns as ic
      where ic.table_schema = 'public'
        and ic.table_name = 'collectibles_reward_claims'
        and ic.column_name = c.col
    );
    if v_missing is not null then
      raise exception
        'P30.7 incompatible pre-existing collectibles_reward_claims (missing: %)',
        v_missing
        using errcode = 'P0001';
    end if;
  end if;

  if to_regclass('public.collectibles_reward_rules') is not null then
    if not exists (
      select 1
      from information_schema.columns as ic
      where ic.table_schema = 'public'
        and ic.table_name = 'collectibles_reward_rules'
        and ic.column_name = 'superseded_at'
    ) then
      raise exception
        'P30.7 incompatible pre-existing collectibles_reward_rules (missing superseded_at)'
        using errcode = 'P0001';
    end if;
  end if;
end
$$;

-- =============================================================================
-- 2. Balances + ledger
-- =============================================================================

create table if not exists public.collectibles_currency_balances (
  user_id uuid not null references public.app_users (id) on delete cascade,
  currency_code text not null
    check (currency_code in ('earned_points', 'purchased_credits')),
  balance bigint not null default 0 check (balance >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, currency_code)
);

comment on table public.collectibles_currency_balances is
  'P30.7 transactional balance projection per user × currency. Mutated only via DEFINER RPCs.';

create table if not exists public.collectibles_points_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.app_users (id) on delete cascade,
  currency_code text not null
    check (currency_code in ('earned_points', 'purchased_credits')),
  direction text not null check (direction in ('credit', 'debit')),
  amount bigint not null check (amount > 0),
  balance_after bigint not null check (balance_after >= 0),
  entry_type text not null
    check (entry_type in (
      'reward',
      'pack_spend',
      'admin_adjust',
      'reversal',
      'purchase_grant'
    )),
  operation_code text not null,
  rule_id uuid null,
  rule_version integer null,
  rule_slug text null,
  source_type text not null,
  source_ref text null,
  idempotency_key text not null,
  request_fingerprint text not null,
  counts_toward_earn_cap boolean not null default false,
  reverses_ledger_id uuid null,
  metadata jsonb not null default '{}'::jsonb,
  created_by uuid null references public.app_users (id) on delete set null,
  reason text null,
  created_at timestamptz not null default now(),
  constraint collectibles_points_ledger_idempotency_uidx
    unique (user_id, operation_code, idempotency_key),
  constraint collectibles_points_ledger_admin_reason_check check (
    (entry_type not in ('admin_adjust', 'reversal'))
    or (reason is not null and char_length(btrim(reason)) >= 8)
  ),
  constraint collectibles_points_ledger_reversal_shape_check check (
    (entry_type <> 'reversal' and reverses_ledger_id is null)
    or (entry_type = 'reversal' and reverses_ledger_id is not null)
  )
);

create unique index if not exists collectibles_points_ledger_reversal_once_uidx
  on public.collectibles_points_ledger (reverses_ledger_id)
  where reverses_ledger_id is not null;

create index if not exists collectibles_points_ledger_user_created_idx
  on public.collectibles_points_ledger (user_id, currency_code, created_at desc);

create index if not exists collectibles_points_ledger_source_idx
  on public.collectibles_points_ledger (source_type, source_ref);

create index if not exists collectibles_points_ledger_cap_idx
  on public.collectibles_points_ledger (user_id, created_at)
  where counts_toward_earn_cap = true and entry_type = 'reward' and direction = 'credit';

comment on table public.collectibles_points_ledger is
  'P30.7.1 append-only points ledger. Idempotency scoped to (user_id, operation_code, key)+fingerprint. UPDATE/DELETE rejected.';

create or replace function public.collectibles_reject_ledger_mutation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  raise exception 'collectibles points ledger is immutable'
    using errcode = '42501';
end;
$$;

drop trigger if exists collectibles_points_ledger_no_update
  on public.collectibles_points_ledger;
create trigger collectibles_points_ledger_no_update
  before update on public.collectibles_points_ledger
  for each row
  execute function public.collectibles_reject_ledger_mutation();

drop trigger if exists collectibles_points_ledger_no_delete
  on public.collectibles_points_ledger;
create trigger collectibles_points_ledger_no_delete
  before delete on public.collectibles_points_ledger
  for each row
  execute function public.collectibles_reject_ledger_mutation();

revoke all on function public.collectibles_reject_ledger_mutation() from public;
revoke all on function public.collectibles_reject_ledger_mutation() from anon, authenticated;

-- =============================================================================
-- 3. Reward rules (immutable versions) + claims
-- =============================================================================

create table if not exists public.collectibles_reward_rules (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  activity_type text not null,
  currency_code text not null default 'earned_points'
    check (currency_code in ('earned_points', 'purchased_credits')),
  amount bigint not null check (amount > 0),
  frequency text not null
    check (frequency in ('once', 'daily', 'per_source_ref')),
  cooldown_seconds integer null check (
    cooldown_seconds is null or cooldown_seconds >= 0
  ),
  daily_cap_contribution boolean not null default true,
  bypass_earn_caps boolean not null default false,
  eligibility_key text not null,
  active boolean not null default false,
  version integer not null check (version >= 1),
  superseded_at timestamptz null,
  valid_from timestamptz null,
  valid_to timestamptz null,
  created_at timestamptz not null default now(),
  constraint collectibles_reward_rules_slug_version_uidx unique (slug, version),
  constraint collectibles_reward_rules_currency_v1_check check (
    currency_code = 'earned_points'
  ),
  constraint collectibles_reward_rules_current_active_check check (
    superseded_at is null or active = false or active = true
  )
);

-- At most one current (non-superseded) row per slug.
create unique index if not exists collectibles_reward_rules_current_uidx
  on public.collectibles_reward_rules (slug)
  where superseded_at is null;

comment on table public.collectibles_reward_rules is
  'P30.7.1 immutable reward rule versions. Config changes insert a new (slug, version); never rewrite historical rows.';

-- Reject UPDATE of economic fields on rules (allow only superseded_at / active flip via controlled RPC later).
create or replace function public.collectibles_reject_reward_rule_rewrite()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    raise exception 'collectibles reward rules cannot be deleted'
      using errcode = '42501';
  end if;
  if old.slug is distinct from new.slug
     or old.version is distinct from new.version
     or old.amount is distinct from new.amount
     or old.activity_type is distinct from new.activity_type
     or old.currency_code is distinct from new.currency_code
     or old.frequency is distinct from new.frequency
     or old.eligibility_key is distinct from new.eligibility_key
     or old.daily_cap_contribution is distinct from new.daily_cap_contribution
     or old.bypass_earn_caps is distinct from new.bypass_earn_caps
     or old.cooldown_seconds is distinct from new.cooldown_seconds
     or old.valid_from is distinct from new.valid_from
     or old.valid_to is distinct from new.valid_to
  then
    raise exception 'collectibles reward rule economic fields are immutable; insert a new version'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists collectibles_reward_rules_no_rewrite
  on public.collectibles_reward_rules;
create trigger collectibles_reward_rules_no_rewrite
  before update or delete on public.collectibles_reward_rules
  for each row
  execute function public.collectibles_reject_reward_rule_rewrite();

revoke all on function public.collectibles_reject_reward_rule_rewrite() from public;
revoke all on function public.collectibles_reject_reward_rule_rewrite() from anon, authenticated;

create table if not exists public.collectibles_reward_claims (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.app_users (id) on delete cascade,
  rule_id uuid not null,
  rule_slug text not null,
  rule_version integer not null check (rule_version >= 1),
  amount_awarded bigint not null check (amount_awarded > 0),
  period_key text not null default '',
  source_ref text null,
  operation_code text not null,
  idempotency_key text not null,
  request_fingerprint text not null,
  ledger_entry_id uuid not null,
  status text not null default 'granted'
    check (status in ('granted', 'rejected', 'reversed')),
  created_at timestamptz not null default now(),
  constraint collectibles_reward_claims_idempotency_uidx
    unique (user_id, operation_code, idempotency_key),
  constraint collectibles_reward_claims_period_uidx
    unique (user_id, rule_slug, period_key)
);

create index if not exists collectibles_reward_claims_user_created_idx
  on public.collectibles_reward_claims (user_id, created_at desc);

comment on table public.collectibles_reward_claims is
  'P30.7.1 claims retain exact amount_awarded + rule_version. Period uniqueness is by rule_slug (stable across versions).';

-- FKs added after both tables exist (idempotent)
do $$
begin
  if not exists (
    select 1 from pg_catalog.pg_constraint
    where conname = 'collectibles_points_ledger_rule_id_fkey'
  ) then
    alter table public.collectibles_points_ledger
      add constraint collectibles_points_ledger_rule_id_fkey
      foreign key (rule_id) references public.collectibles_reward_rules (id);
  end if;
  if not exists (
    select 1 from pg_catalog.pg_constraint
    where conname = 'collectibles_points_ledger_reverses_ledger_id_fkey'
  ) then
    alter table public.collectibles_points_ledger
      add constraint collectibles_points_ledger_reverses_ledger_id_fkey
      foreign key (reverses_ledger_id) references public.collectibles_points_ledger (id);
  end if;
  if not exists (
    select 1 from pg_catalog.pg_constraint
    where conname = 'collectibles_reward_claims_rule_id_fkey'
  ) then
    alter table public.collectibles_reward_claims
      add constraint collectibles_reward_claims_rule_id_fkey
      foreign key (rule_id) references public.collectibles_reward_rules (id);
  end if;
  if not exists (
    select 1 from pg_catalog.pg_constraint
    where conname = 'collectibles_reward_claims_ledger_entry_id_fkey'
  ) then
    alter table public.collectibles_reward_claims
      add constraint collectibles_reward_claims_ledger_entry_id_fkey
      foreign key (ledger_entry_id) references public.collectibles_points_ledger (id);
  end if;
end
$$;

create or replace function public.collectibles_reject_claim_mutation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  raise exception 'collectibles reward claims are immutable'
    using errcode = '42501';
end;
$$;

drop trigger if exists collectibles_reward_claims_no_update
  on public.collectibles_reward_claims;
create trigger collectibles_reward_claims_no_update
  before update on public.collectibles_reward_claims
  for each row
  execute function public.collectibles_reject_claim_mutation();

drop trigger if exists collectibles_reward_claims_no_delete
  on public.collectibles_reward_claims;
create trigger collectibles_reward_claims_no_delete
  before delete on public.collectibles_reward_claims
  for each row
  execute function public.collectibles_reject_claim_mutation();

revoke all on function public.collectibles_reject_claim_mutation() from public;
revoke all on function public.collectibles_reject_claim_mutation() from anon, authenticated;

-- Seed v1 rules only when missing — never rewrite historical amounts/config.
insert into public.collectibles_reward_rules (
  slug,
  activity_type,
  currency_code,
  amount,
  frequency,
  daily_cap_contribution,
  bypass_earn_caps,
  eligibility_key,
  active,
  version,
  superseded_at
)
values
  (
    'daily_login',
    'daily_login',
    'earned_points',
    25,
    'daily',
    true,
    false,
    'daily_login_session',
    true,
    1,
    null
  ),
  (
    'profile_completion',
    'profile_complete',
    'earned_points',
    150,
    'once',
    false,
    true,
    'player_profile_is_complete',
    true,
    1,
    null
  ),
  (
    'bgmi_ownership_approved',
    'bgmi_ownership_approved',
    'earned_points',
    200,
    'once',
    false,
    true,
    'player_bgmi_ownership_registry_eligible',
    true,
    1,
    null
  )
on conflict (slug, version) do nothing;

-- =============================================================================
-- 4. RLS
-- =============================================================================

alter table public.collectibles_currency_balances enable row level security;
alter table public.collectibles_points_ledger enable row level security;
alter table public.collectibles_reward_rules enable row level security;
alter table public.collectibles_reward_claims enable row level security;

revoke all on table public.collectibles_currency_balances from public;
revoke all on table public.collectibles_currency_balances from anon;
revoke all on table public.collectibles_currency_balances from authenticated;
revoke all on table public.collectibles_points_ledger from public;
revoke all on table public.collectibles_points_ledger from anon;
revoke all on table public.collectibles_points_ledger from authenticated;
revoke all on table public.collectibles_reward_rules from public;
revoke all on table public.collectibles_reward_rules from anon;
revoke all on table public.collectibles_reward_rules from authenticated;
revoke all on table public.collectibles_reward_claims from public;
revoke all on table public.collectibles_reward_claims from anon;
revoke all on table public.collectibles_reward_claims from authenticated;

grant select on table public.collectibles_currency_balances to authenticated;
grant select on table public.collectibles_points_ledger to authenticated;
grant select on table public.collectibles_reward_rules to authenticated;
grant select on table public.collectibles_reward_claims to authenticated;

drop policy if exists collectibles_currency_balances_select_own
  on public.collectibles_currency_balances;
create policy collectibles_currency_balances_select_own
  on public.collectibles_currency_balances
  for select
  to authenticated
  using (
    user_id = auth.uid()
    or public.is_super_admin()
  );

drop policy if exists collectibles_points_ledger_select_own
  on public.collectibles_points_ledger;
create policy collectibles_points_ledger_select_own
  on public.collectibles_points_ledger
  for select
  to authenticated
  using (
    user_id = auth.uid()
    or public.is_super_admin()
  );

drop policy if exists collectibles_reward_rules_select_active
  on public.collectibles_reward_rules;
create policy collectibles_reward_rules_select_active
  on public.collectibles_reward_rules
  for select
  to authenticated
  using (
    (active = true and superseded_at is null)
    or public.is_super_admin()
  );

drop policy if exists collectibles_reward_claims_select_own
  on public.collectibles_reward_claims;
create policy collectibles_reward_claims_select_own
  on public.collectibles_reward_claims
  for select
  to authenticated
  using (
    user_id = auth.uid()
    or public.is_super_admin()
  );

-- =============================================================================
-- 5. Internal helpers
-- =============================================================================

create or replace function public.collectibles_economy_writes_allowed()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select r.economy_writes_enabled
    from public.collectibles_runtime as r
    where r.singleton = true
  ), false);
$$;

revoke all on function public.collectibles_economy_writes_allowed() from public;
revoke all on function public.collectibles_economy_writes_allowed() from anon, authenticated;

create or replace function public.collectibles_assert_economy_actor()
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_status text;
begin
  v_uid := auth.uid();
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  -- Do NOT insert app_users here. Require an already-provisioned active account.
  select au.status into v_status
  from public.app_users as au
  where au.id = v_uid;

  if not found then
    raise exception 'account not provisioned' using errcode = '42501';
  end if;

  if v_status is distinct from 'active' then
    raise exception 'account not active' using errcode = '42501';
  end if;

  if not public.collectibles_economy_writes_allowed() then
    raise exception 'collectibles economy writes disabled' using errcode = '42501';
  end if;

  return v_uid;
end;
$$;

revoke all on function public.collectibles_assert_economy_actor() from public;
revoke all on function public.collectibles_assert_economy_actor() from anon, authenticated;

create or replace function public.collectibles_assert_economy_admin()
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
begin
  v_uid := public.collectibles_assert_economy_actor();
  if not public.is_super_admin() then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  return v_uid;
end;
$$;

revoke all on function public.collectibles_assert_economy_admin() from public;
revoke all on function public.collectibles_assert_economy_admin() from anon, authenticated;

create or replace function public.collectibles_fragix_period_key(p_at timestamptz default now())
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_tz text;
begin
  select coalesce(r.fragix_timezone, 'Asia/Kolkata')
  into v_tz
  from public.collectibles_runtime as r
  where r.singleton = true;

  v_tz := coalesce(v_tz, 'Asia/Kolkata');
  return to_char((p_at at time zone v_tz), 'YYYY-MM-DD');
end;
$$;

revoke all on function public.collectibles_fragix_period_key(timestamptz) from public;
revoke all on function public.collectibles_fragix_period_key(timestamptz) from anon, authenticated;

create or replace function public.collectibles_reward_eligible(
  p_user_id uuid,
  p_eligibility_key text
)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_user_id is null or p_eligibility_key is null then
    return false;
  end if;

  if p_eligibility_key = 'daily_login_session' then
    return p_user_id = auth.uid();
  end if;

  if p_eligibility_key = 'player_profile_is_complete' then
    return coalesce(public.player_profile_is_complete(p_user_id), false);
  end if;

  if p_eligibility_key = 'player_bgmi_ownership_registry_eligible' then
    return coalesce(public.player_bgmi_ownership_registry_eligible(p_user_id), false);
  end if;

  return false;
end;
$$;

revoke all on function public.collectibles_reward_eligible(uuid, text) from public;
revoke all on function public.collectibles_reward_eligible(uuid, text) from anon, authenticated;

create or replace function public.collectibles_request_fingerprint(p_parts text[])
returns text
language plpgsql
immutable
security definer
set search_path = ''
as $$
declare
  v_payload text;
begin
  v_payload := array_to_string(p_parts, chr(31));
  -- pgcrypto lives in extensions schema (foundation baseline).
  return encode(extensions.digest(v_payload, 'sha256'), 'hex');
end;
$$;

revoke all on function public.collectibles_request_fingerprint(text[]) from public;
revoke all on function public.collectibles_request_fingerprint(text[]) from anon, authenticated;

create or replace function public.collectibles_earn_cap_consumed(
  p_user_id uuid,
  p_period_start timestamptz,
  p_period_end timestamptz
)
returns bigint
language sql
stable
security definer
set search_path = ''
as $$
  -- Cap consumption attributed to ORIGINAL reward credit periods only.
  -- Reversal amounts linked via reverses_ledger_id restore capacity in that
  -- same original period (not the reversal's created_at period).
  select coalesce(sum(greatest(net.contrib, 0)), 0)
  from (
    select
      o.amount - coalesce((
        select sum(r.amount)
        from public.collectibles_points_ledger as r
        where r.reverses_ledger_id = o.id
          and r.entry_type = 'reversal'
      ), 0) as contrib
    from public.collectibles_points_ledger as o
    where o.user_id = p_user_id
      and o.currency_code = 'earned_points'
      and o.entry_type = 'reward'
      and o.direction = 'credit'
      and o.counts_toward_earn_cap = true
      and o.created_at >= p_period_start
      and o.created_at < p_period_end
  ) as net;
$$;

revoke all on function public.collectibles_earn_cap_consumed(uuid, timestamptz, timestamptz) from public;
revoke all on function public.collectibles_earn_cap_consumed(uuid, timestamptz, timestamptz) from anon, authenticated;

create or replace function public.collectibles_apply_balance_delta(
  p_user_id uuid,
  p_currency_code text,
  p_direction text,
  p_amount bigint,
  p_entry_type text,
  p_operation_code text,
  p_rule_id uuid,
  p_rule_version integer,
  p_rule_slug text,
  p_source_type text,
  p_source_ref text,
  p_idempotency_key text,
  p_request_fingerprint text,
  p_counts_toward_earn_cap boolean,
  p_reverses_ledger_id uuid,
  p_metadata jsonb,
  p_created_by uuid,
  p_reason text
)
returns public.collectibles_points_ledger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_balance bigint;
  v_next bigint;
  v_row public.collectibles_points_ledger;
  v_counts boolean;
begin
  if not public.collectibles_economy_writes_allowed() then
    raise exception 'collectibles economy writes disabled' using errcode = '42501';
  end if;
  if p_amount is null or p_amount <= 0 then
    raise exception 'invalid amount' using errcode = '22023';
  end if;
  if p_direction not in ('credit', 'debit') then
    raise exception 'invalid direction' using errcode = '22023';
  end if;
  -- P30.7.3 allowlist: pack_spend/purchase_grant rejected until P30.8 widens this.
  if p_entry_type is distinct from 'reward'
     and p_entry_type is distinct from 'admin_adjust'
     and p_entry_type is distinct from 'reversal' then
    raise exception 'unsupported ledger entry type' using errcode = '22023';
  end if;
  if p_currency_code is distinct from 'earned_points' then
    raise exception 'currency not enabled' using errcode = 'P0001';
  end if;
  if p_operation_code is null or char_length(btrim(p_operation_code)) = 0 then
    raise exception 'invalid operation' using errcode = '22023';
  end if;
  if p_idempotency_key is null or char_length(btrim(p_idempotency_key)) < 8 then
    raise exception 'invalid idempotency key' using errcode = '22023';
  end if;
  if p_request_fingerprint is null or char_length(p_request_fingerprint) < 32 then
    raise exception 'invalid request fingerprint' using errcode = '22023';
  end if;

  v_counts := coalesce(p_counts_toward_earn_cap, false);

  if p_entry_type = 'reward' then
    if p_direction is distinct from 'credit' then
      raise exception 'reward entries must be credit' using errcode = '22023';
    end if;
    if p_reverses_ledger_id is not null then
      raise exception 'reward entries cannot reverse another entry' using errcode = '22023';
    end if;
    if p_rule_id is null or p_rule_slug is null or p_rule_version is null then
      raise exception 'reward entries require rule identity' using errcode = '22023';
    end if;
  elsif p_entry_type = 'admin_adjust' then
    if p_reverses_ledger_id is not null then
      raise exception 'admin_adjust cannot set reverses_ledger_id' using errcode = '22023';
    end if;
    if v_counts then
      raise exception 'admin_adjust cannot count toward earn caps' using errcode = '22023';
    end if;
    if p_reason is null or char_length(btrim(p_reason)) < 8 then
      raise exception 'reason required' using errcode = '22023';
    end if;
  elsif p_entry_type = 'reversal' then
    -- Reversals must be created only via admin_reverse_collectibles_ledger_entry.
    if p_reverses_ledger_id is null then
      raise exception 'reversal requires reverses_ledger_id' using errcode = '22023';
    end if;
    if v_counts then
      raise exception 'reversal entries cannot count toward earn caps' using errcode = '22023';
    end if;
    if p_reason is null or char_length(btrim(p_reason)) < 8 then
      raise exception 'reason required' using errcode = '22023';
    end if;
    if p_operation_code is distinct from 'reversal' then
      raise exception 'reversal operation_code mismatch' using errcode = '22023';
    end if;
  end if;

  select l.*
  into v_row
  from public.collectibles_points_ledger as l
  where l.user_id = p_user_id
    and l.operation_code = p_operation_code
    and l.idempotency_key = p_idempotency_key;

  if found then
    if v_row.request_fingerprint is distinct from p_request_fingerprint then
      raise exception 'idempotency key conflict' using errcode = '23505';
    end if;
    return v_row;
  end if;

  insert into public.collectibles_currency_balances (user_id, currency_code, balance)
  values (p_user_id, p_currency_code, 0)
  on conflict (user_id, currency_code) do nothing;

  select b.balance
  into v_balance
  from public.collectibles_currency_balances as b
  where b.user_id = p_user_id
    and b.currency_code = p_currency_code
  for update;

  if p_direction = 'credit' then
    v_next := v_balance + p_amount;
  else
    v_next := v_balance - p_amount;
    if v_next < 0 then
      raise exception 'insufficient balance' using errcode = '22023';
    end if;
  end if;

  insert into public.collectibles_points_ledger (
    user_id,
    currency_code,
    direction,
    amount,
    balance_after,
    entry_type,
    operation_code,
    rule_id,
    rule_version,
    rule_slug,
    source_type,
    source_ref,
    idempotency_key,
    request_fingerprint,
    counts_toward_earn_cap,
    reverses_ledger_id,
    metadata,
    created_by,
    reason
  )
  values (
    p_user_id,
    p_currency_code,
    p_direction,
    p_amount,
    v_next,
    p_entry_type,
    p_operation_code,
    p_rule_id,
    p_rule_version,
    p_rule_slug,
    p_source_type,
    p_source_ref,
    p_idempotency_key,
    p_request_fingerprint,
    v_counts,
    p_reverses_ledger_id,
    coalesce(p_metadata, '{}'::jsonb),
    p_created_by,
    p_reason
  )
  returning * into v_row;

  update public.collectibles_currency_balances as b
  set
    balance = v_next,
    updated_at = now()
  where b.user_id = p_user_id
    and b.currency_code = p_currency_code;

  return v_row;
exception
  when unique_violation then
    select l.*
    into v_row
    from public.collectibles_points_ledger as l
    where l.user_id = p_user_id
      and l.operation_code = p_operation_code
      and l.idempotency_key = p_idempotency_key;
    if not found then
      -- Likely concurrent reversal unique on reverses_ledger_id
      if p_reverses_ledger_id is not null then
        select l.*
        into v_row
        from public.collectibles_points_ledger as l
        where l.reverses_ledger_id = p_reverses_ledger_id;
        if found then
          return v_row;
        end if;
      end if;
      raise;
    end if;
    if v_row.request_fingerprint is distinct from p_request_fingerprint then
      raise exception 'idempotency key conflict' using errcode = '23505';
    end if;
    return v_row;
end;
$$;

revoke all on function public.collectibles_apply_balance_delta(
  uuid, text, text, bigint, text, text, uuid, integer, text, text, text, text, text, boolean, uuid, jsonb, uuid, text
) from public;
revoke all on function public.collectibles_apply_balance_delta(
  uuid, text, text, bigint, text, text, uuid, integer, text, text, text, text, text, boolean, uuid, jsonb, uuid, text
) from anon, authenticated;

-- =============================================================================
-- 6. Public RPCs
-- =============================================================================

create or replace function public.claim_collectibles_reward(
  p_rule_slug text,
  p_idempotency_key text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_rule public.collectibles_reward_rules;
  v_period_key text;
  v_existing_claim public.collectibles_reward_claims;
  v_ledger public.collectibles_points_ledger;
  v_claim public.collectibles_reward_claims;
  v_tz text;
  v_day_start timestamptz;
  v_week_start timestamptz;
  v_daily_earned bigint;
  v_weekly_earned bigint;
  v_daily_cap bigint;
  v_weekly_cap bigint;
  v_lock_balance bigint;
  v_operation_code text;
  v_fingerprint text;
  v_replay_fp text;
  v_counts_toward_cap boolean;
  v_slug text;
begin
  -- 1) Auth + kill switch + active provisioned account
  v_uid := public.collectibles_assert_economy_actor();

  if p_rule_slug is null or char_length(btrim(p_rule_slug)) = 0 then
    raise exception 'invalid rule' using errcode = '22023';
  end if;
  if p_idempotency_key is null or char_length(btrim(p_idempotency_key)) < 8 then
    raise exception 'invalid idempotency key' using errcode = '22023';
  end if;

  v_slug := btrim(p_rule_slug);
  v_operation_code := 'reward_claim:' || v_slug;

  -- 2) Replay-first: do NOT require current rule to be active.
  -- Fingerprint semantics: sha256 of
  --   reward_claim | user_id | rule_slug | rule_version | amount | currency | period_key
  -- frozen at grant time. Replay reconstructs from immutable claim fields.
  select c.*
  into v_existing_claim
  from public.collectibles_reward_claims as c
  where c.user_id = v_uid
    and c.operation_code = v_operation_code
    and c.idempotency_key = p_idempotency_key;

  if found then
    v_replay_fp := public.collectibles_request_fingerprint(array[
      'reward_claim',
      v_uid::text,
      v_existing_claim.rule_slug,
      v_existing_claim.rule_version::text,
      v_existing_claim.amount_awarded::text,
      'earned_points',
      v_existing_claim.period_key
    ]);
    if v_existing_claim.request_fingerprint is distinct from v_replay_fp then
      raise exception 'idempotency key conflict' using errcode = '23505';
    end if;

    select l.*
    into v_ledger
    from public.collectibles_points_ledger as l
    where l.id = v_existing_claim.ledger_entry_id
      and l.user_id = v_uid;

    return jsonb_build_object(
      'status', 'already_claimed',
      'replay', true,
      'rule_slug', v_existing_claim.rule_slug,
      'rule_version', v_existing_claim.rule_version,
      'claim_id', v_existing_claim.id,
      'ledger_id', v_existing_claim.ledger_entry_id,
      'amount', v_existing_claim.amount_awarded,
      'balance_after', coalesce(v_ledger.balance_after, 0),
      'period_key', v_existing_claim.period_key,
      'currency_code', coalesce(v_ledger.currency_code, 'earned_points')
    );
  end if;

  -- 3) New claim requires current active rule
  select r.*
  into v_rule
  from public.collectibles_reward_rules as r
  where r.slug = v_slug
    and r.superseded_at is null
    and r.active = true
  for share;

  if not found then
    raise exception 'reward rule unavailable' using errcode = 'P0002';
  end if;

  if v_rule.valid_from is not null and now() < v_rule.valid_from then
    raise exception 'reward rule not yet valid' using errcode = 'P0002';
  end if;
  if v_rule.valid_to is not null and now() >= v_rule.valid_to then
    raise exception 'reward rule expired' using errcode = 'P0002';
  end if;

  if v_rule.frequency = 'daily' then
    v_period_key := public.collectibles_fragix_period_key(now());
  elsif v_rule.frequency = 'once' then
    v_period_key := '';
  else
    raise exception 'reward frequency not supported' using errcode = 'P0001';
  end if;

  v_fingerprint := public.collectibles_request_fingerprint(array[
    'reward_claim',
    v_uid::text,
    v_rule.slug,
    v_rule.version::text,
    v_rule.amount::text,
    v_rule.currency_code,
    v_period_key
  ]);

  -- Serialize mutations for this user×currency (caps + balance + claim)
  insert into public.collectibles_currency_balances (user_id, currency_code, balance)
  values (v_uid, v_rule.currency_code, 0)
  on conflict (user_id, currency_code) do nothing;

  select b.balance
  into v_lock_balance
  from public.collectibles_currency_balances as b
  where b.user_id = v_uid
    and b.currency_code = v_rule.currency_code
  for update;

  select c.*
  into v_existing_claim
  from public.collectibles_reward_claims as c
  where c.user_id = v_uid
    and c.rule_slug = v_rule.slug
    and c.period_key = v_period_key;

  if found then
    select l.*
    into v_ledger
    from public.collectibles_points_ledger as l
    where l.id = v_existing_claim.ledger_entry_id
      and l.user_id = v_uid;

    return jsonb_build_object(
      'status', 'already_claimed',
      'replay', false,
      'rule_slug', v_existing_claim.rule_slug,
      'rule_version', v_existing_claim.rule_version,
      'claim_id', v_existing_claim.id,
      'ledger_id', v_existing_claim.ledger_entry_id,
      'amount', v_existing_claim.amount_awarded,
      'balance_after', coalesce(v_ledger.balance_after, 0),
      'period_key', v_existing_claim.period_key,
      'currency_code', coalesce(v_ledger.currency_code, v_rule.currency_code)
    );
  end if;

  if not public.collectibles_reward_eligible(v_uid, v_rule.eligibility_key) then
    raise exception 'reward not eligible' using errcode = 'P0002';
  end if;

  v_counts_toward_cap := (
    v_rule.bypass_earn_caps is not true
    and v_rule.daily_cap_contribution is true
  );

  if v_counts_toward_cap then
    select
      coalesce(r.fragix_timezone, 'Asia/Kolkata'),
      coalesce(r.daily_earn_cap, 100),
      coalesce(r.weekly_earn_cap, 500)
    into v_tz, v_daily_cap, v_weekly_cap
    from public.collectibles_runtime as r
    where r.singleton = true;

    v_tz := coalesce(v_tz, 'Asia/Kolkata');
    v_day_start := ((v_period_key::date)::timestamp at time zone v_tz);
    v_week_start := v_day_start - make_interval(
      days => extract(isodow from (v_period_key::date))::integer - 1
    );

    v_daily_earned := public.collectibles_earn_cap_consumed(
      v_uid,
      v_day_start,
      v_day_start + interval '1 day'
    );
    if v_daily_earned + v_rule.amount > v_daily_cap then
      raise exception 'daily earn cap exceeded' using errcode = 'P0001';
    end if;

    v_weekly_earned := public.collectibles_earn_cap_consumed(
      v_uid,
      v_week_start,
      v_week_start + interval '7 days'
    );
    if v_weekly_earned + v_rule.amount > v_weekly_cap then
      raise exception 'weekly earn cap exceeded' using errcode = 'P0001';
    end if;
  end if;

  v_ledger := public.collectibles_apply_balance_delta(
    v_uid,
    v_rule.currency_code,
    'credit',
    v_rule.amount,
    'reward',
    v_operation_code,
    v_rule.id,
    v_rule.version,
    v_rule.slug,
    v_rule.activity_type,
    v_period_key,
    p_idempotency_key,
    v_fingerprint,
    v_counts_toward_cap,
    null,
    jsonb_build_object(
      'rule_slug', v_rule.slug,
      'rule_version', v_rule.version,
      'eligibility_key', v_rule.eligibility_key,
      'period_key', v_period_key,
      'amount_awarded', v_rule.amount
    ),
    null,
    null
  );

  insert into public.collectibles_reward_claims (
    user_id,
    rule_id,
    rule_slug,
    rule_version,
    amount_awarded,
    period_key,
    source_ref,
    operation_code,
    idempotency_key,
    request_fingerprint,
    ledger_entry_id,
    status
  )
  values (
    v_uid,
    v_rule.id,
    v_rule.slug,
    v_rule.version,
    v_rule.amount,
    v_period_key,
    v_period_key,
    v_operation_code,
    p_idempotency_key,
    v_fingerprint,
    v_ledger.id,
    'granted'
  )
  returning * into v_claim;

  return jsonb_build_object(
    'status', 'granted',
    'replay', false,
    'rule_slug', v_rule.slug,
    'rule_version', v_rule.version,
    'claim_id', v_claim.id,
    'ledger_id', v_ledger.id,
    'amount', v_claim.amount_awarded,
    'balance_after', v_ledger.balance_after,
    'period_key', v_period_key,
    'currency_code', v_ledger.currency_code
  );
end;
$$;

revoke all on function public.claim_collectibles_reward(text, text) from public;
revoke all on function public.claim_collectibles_reward(text, text) from anon;
grant execute on function public.claim_collectibles_reward(text, text) to authenticated;

create or replace function public.get_my_collectibles_economy_snapshot()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_status text;
  v_balance bigint;
  v_period_key text;
  v_rules jsonb;
  v_recent jsonb;
  v_writes_enabled boolean;
begin
  v_uid := auth.uid();
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  select au.status into v_status
  from public.app_users as au
  where au.id = v_uid;

  if not found then
    raise exception 'account not provisioned' using errcode = '42501';
  end if;

  if v_status is distinct from 'active' then
    raise exception 'account not active' using errcode = '42501';
  end if;

  v_writes_enabled := public.collectibles_economy_writes_allowed();
  v_period_key := public.collectibles_fragix_period_key(now());

  select coalesce(b.balance, 0)
  into v_balance
  from public.collectibles_currency_balances as b
  where b.user_id = v_uid
    and b.currency_code = 'earned_points';

  v_balance := coalesce(v_balance, 0);

  select coalesce(jsonb_agg(row_to_json(x)::jsonb order by x.sort_rank), '[]'::jsonb)
  into v_rules
  from (
    select
      r.slug,
      r.activity_type,
      r.amount,
      r.frequency,
      r.version,
      r.eligibility_key,
      r.bypass_earn_caps,
      r.daily_cap_contribution,
      case
        when c.id is not null then 'claimed'
        when not v_writes_enabled then 'not_eligible'
        when public.collectibles_reward_eligible(v_uid, r.eligibility_key) then 'available'
        when r.eligibility_key = 'player_bgmi_ownership_registry_eligible'
          and exists (
            select 1
            from public.player_bgmi_ownership_cases as oc
            where oc.player_id = v_uid
              and oc.status = 'pending_review'
          ) then 'verification_pending'
        else 'not_eligible'
      end as claim_status,
      c.period_key as claimed_period_key,
      c.created_at as claimed_at,
      c.amount_awarded as claimed_amount,
      c.rule_version as claimed_rule_version,
      case r.slug
        when 'daily_login' then 1
        when 'profile_completion' then 2
        when 'bgmi_ownership_approved' then 3
        else 99
      end as sort_rank
    from public.collectibles_reward_rules as r
    left join public.collectibles_reward_claims as c
      on c.user_id = v_uid
     and c.rule_slug = r.slug
     and c.period_key = case
       when r.frequency = 'daily' then v_period_key
       else ''
     end
    where r.active = true
      and r.superseded_at is null
      and r.currency_code = 'earned_points'
  ) as x;

  select coalesce(jsonb_agg(row_to_json(y)::jsonb), '[]'::jsonb)
  into v_recent
  from (
    select
      l.id,
      l.direction,
      l.amount,
      l.balance_after,
      l.entry_type,
      l.source_type,
      l.rule_version,
      l.created_at
    from public.collectibles_points_ledger as l
    where l.user_id = v_uid
      and l.currency_code = 'earned_points'
    order by l.created_at desc
    limit 20
  ) as y;

  return jsonb_build_object(
    'currency_code', 'earned_points',
    'balance', v_balance,
    'economy_writes_enabled', v_writes_enabled,
    'fragix_timezone', 'Asia/Kolkata',
    'period_key', v_period_key,
    'rewards', coalesce(v_rules, '[]'::jsonb),
    'recent_ledger', coalesce(v_recent, '[]'::jsonb)
  );
end;
$$;

revoke all on function public.get_my_collectibles_economy_snapshot() from public;
revoke all on function public.get_my_collectibles_economy_snapshot() from anon;
grant execute on function public.get_my_collectibles_economy_snapshot() to authenticated;

create or replace function public.admin_adjust_collectibles_balance(
  p_target_user_id uuid,
  p_currency_code text,
  p_direction text,
  p_amount bigint,
  p_reason text,
  p_idempotency_key text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid;
  v_ledger public.collectibles_points_ledger;
  v_operation_code text;
  v_fingerprint text;
  v_target_status text;
begin
  v_admin := public.collectibles_assert_economy_admin();

  if p_target_user_id is null then
    raise exception 'invalid target user' using errcode = '22023';
  end if;
  if p_currency_code is distinct from 'earned_points' then
    raise exception 'currency not enabled' using errcode = 'P0001';
  end if;
  if p_direction not in ('credit', 'debit') then
    raise exception 'invalid direction' using errcode = '22023';
  end if;
  if p_reason is null or char_length(btrim(p_reason)) < 8 then
    raise exception 'reason required' using errcode = '22023';
  end if;
  if p_idempotency_key is null or char_length(btrim(p_idempotency_key)) < 8 then
    raise exception 'invalid idempotency key' using errcode = '22023';
  end if;

  select au.status into v_target_status
  from public.app_users as au
  where au.id = p_target_user_id;

  if not found then
    raise exception 'target user not found' using errcode = 'P0002';
  end if;

  v_operation_code := 'admin_adjust';
  v_fingerprint := public.collectibles_request_fingerprint(array[
    'admin_adjust',
    v_admin::text,
    p_target_user_id::text,
    p_currency_code,
    p_direction,
    p_amount::text,
    btrim(p_reason)
  ]);

  -- Idempotency scoped to target user + operation (never returns another user's row).
  select l.*
  into v_ledger
  from public.collectibles_points_ledger as l
  where l.user_id = p_target_user_id
    and l.operation_code = v_operation_code
    and l.idempotency_key = p_idempotency_key;

  if found then
    if v_ledger.request_fingerprint is distinct from v_fingerprint then
      raise exception 'idempotency key conflict' using errcode = '23505';
    end if;
    return jsonb_build_object(
      'status', 'adjusted',
      'replay', true,
      'ledger_id', v_ledger.id,
      'target_user_id', p_target_user_id,
      'direction', v_ledger.direction,
      'amount', v_ledger.amount,
      'balance_after', v_ledger.balance_after,
      'currency_code', v_ledger.currency_code
    );
  end if;

  v_ledger := public.collectibles_apply_balance_delta(
    p_target_user_id,
    p_currency_code,
    p_direction,
    p_amount,
    'admin_adjust',
    v_operation_code,
    null,
    null,
    null,
    'admin',
    v_admin::text,
    p_idempotency_key,
    v_fingerprint,
    false,
    null,
    jsonb_build_object('admin_user_id', v_admin),
    v_admin,
    btrim(p_reason)
  );

  return jsonb_build_object(
    'status', 'adjusted',
    'replay', false,
    'ledger_id', v_ledger.id,
    'target_user_id', p_target_user_id,
    'direction', v_ledger.direction,
    'amount', v_ledger.amount,
    'balance_after', v_ledger.balance_after,
    'currency_code', v_ledger.currency_code
  );
end;
$$;

revoke all on function public.admin_adjust_collectibles_balance(
  uuid, text, text, bigint, text, text
) from public;
revoke all on function public.admin_adjust_collectibles_balance(
  uuid, text, text, bigint, text, text
) from anon;
grant execute on function public.admin_adjust_collectibles_balance(
  uuid, text, text, bigint, text, text
) to authenticated;

create or replace function public.admin_reverse_collectibles_ledger_entry(
  p_ledger_id uuid,
  p_reason text,
  p_idempotency_key text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid;
  v_original public.collectibles_points_ledger;
  v_existing public.collectibles_points_ledger;
  v_reversal public.collectibles_points_ledger;
  v_direction text;
  v_operation_code text;
  v_fingerprint text;
begin
  v_admin := public.collectibles_assert_economy_admin();

  if p_ledger_id is null then
    raise exception 'invalid ledger id' using errcode = '22023';
  end if;
  if p_reason is null or char_length(btrim(p_reason)) < 8 then
    raise exception 'reason required' using errcode = '22023';
  end if;
  if p_idempotency_key is null or char_length(btrim(p_idempotency_key)) < 8 then
    raise exception 'invalid idempotency key' using errcode = '22023';
  end if;

  select l.*
  into v_original
  from public.collectibles_points_ledger as l
  where l.id = p_ledger_id
  for update;

  if not found then
    raise exception 'ledger entry not found' using errcode = 'P0002';
  end if;

  if v_original.entry_type = 'reversal' then
    raise exception 'cannot reverse a reversal' using errcode = 'P0001';
  end if;

  -- P30.7.3: only reward and admin_adjust are reversible. pack_spend/purchase_grant
  -- must wait for P30.8 inventory/payment-safe compensation.
  if v_original.entry_type is distinct from 'reward'
     and v_original.entry_type is distinct from 'admin_adjust' then
    raise exception 'ledger entry type not reversible' using errcode = 'P0001';
  end if;

  -- Duplicate reversal by original id
  select l.*
  into v_existing
  from public.collectibles_points_ledger as l
  where l.reverses_ledger_id = p_ledger_id;

  if found then
    return jsonb_build_object(
      'status', 'already_reversed',
      'replay', true,
      'original_ledger_id', p_ledger_id,
      'ledger_id', v_existing.id,
      'direction', v_existing.direction,
      'amount', v_existing.amount,
      'balance_after', v_existing.balance_after,
      'currency_code', v_existing.currency_code
    );
  end if;

  v_direction := case
    when v_original.direction = 'credit' then 'debit'
    else 'credit'
  end;

  v_operation_code := 'reversal';
  v_fingerprint := public.collectibles_request_fingerprint(array[
    'reversal',
    v_admin::text,
    p_ledger_id::text,
    v_original.user_id::text,
    v_original.amount::text,
    v_direction
  ]);

  select l.*
  into v_existing
  from public.collectibles_points_ledger as l
  where l.user_id = v_original.user_id
    and l.operation_code = v_operation_code
    and l.idempotency_key = p_idempotency_key;

  if found then
    if v_existing.request_fingerprint is distinct from v_fingerprint then
      raise exception 'idempotency key conflict' using errcode = '23505';
    end if;
    return jsonb_build_object(
      'status', 'already_reversed',
      'replay', true,
      'original_ledger_id', p_ledger_id,
      'ledger_id', v_existing.id,
      'direction', v_existing.direction,
      'amount', v_existing.amount,
      'balance_after', v_existing.balance_after,
      'currency_code', v_existing.currency_code
    );
  end if;

  v_reversal := public.collectibles_apply_balance_delta(
    v_original.user_id,
    v_original.currency_code,
    v_direction,
    v_original.amount,
    'reversal',
    v_operation_code,
    v_original.rule_id,
    v_original.rule_version,
    v_original.rule_slug,
    'reversal',
    p_ledger_id::text,
    p_idempotency_key,
    v_fingerprint,
    false,
    p_ledger_id,
    jsonb_build_object(
      'reversed_ledger_id', p_ledger_id,
      'admin_user_id', v_admin
    ),
    v_admin,
    btrim(p_reason)
  );

  -- Concurrent reverse with a different idempotency key returns the winner row.
  if v_reversal.idempotency_key is distinct from p_idempotency_key then
    return jsonb_build_object(
      'status', 'already_reversed',
      'replay', true,
      'original_ledger_id', p_ledger_id,
      'ledger_id', v_reversal.id,
      'direction', v_reversal.direction,
      'amount', v_reversal.amount,
      'balance_after', v_reversal.balance_after,
      'currency_code', v_reversal.currency_code
    );
  end if;

  return jsonb_build_object(
    'status', 'reversed',
    'replay', false,
    'original_ledger_id', p_ledger_id,
    'ledger_id', v_reversal.id,
    'direction', v_reversal.direction,
    'amount', v_reversal.amount,
    'balance_after', v_reversal.balance_after,
    'currency_code', v_reversal.currency_code
  );
end;
$$;

revoke all on function public.admin_reverse_collectibles_ledger_entry(
  uuid, text, text
) from public;
revoke all on function public.admin_reverse_collectibles_ledger_entry(
  uuid, text, text
) from anon;
grant execute on function public.admin_reverse_collectibles_ledger_entry(
  uuid, text, text
) to authenticated;

-- =============================================================================
-- 7. Rule lifecycle (config admin — NOT gated by economy_writes_enabled)
-- =============================================================================

create or replace function public.collectibles_assert_economy_config_admin()
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_status text;
begin
  v_uid := auth.uid();
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  select au.status into v_status
  from public.app_users as au
  where au.id = v_uid;

  if not found then
    raise exception 'account not provisioned' using errcode = '42501';
  end if;
  if v_status is distinct from 'active' then
    raise exception 'account not active' using errcode = '42501';
  end if;
  if not public.is_super_admin() then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  -- Intentionally does NOT check economy_writes_enabled.
  return v_uid;
end;
$$;

revoke all on function public.collectibles_assert_economy_config_admin() from public;
revoke all on function public.collectibles_assert_economy_config_admin() from anon, authenticated;

create or replace function public.admin_publish_collectibles_reward_rule_version(
  p_slug text,
  p_activity_type text,
  p_amount bigint,
  p_frequency text,
  p_daily_cap_contribution boolean,
  p_bypass_earn_caps boolean,
  p_eligibility_key text,
  p_active boolean,
  p_cooldown_seconds integer,
  p_valid_from timestamptz,
  p_valid_to timestamptz,
  p_reason text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid;
  v_prev public.collectibles_reward_rules;
  v_new public.collectibles_reward_rules;
  v_next_version integer;
  v_slug text;
begin
  v_admin := public.collectibles_assert_economy_config_admin();

  if p_slug is null or char_length(btrim(p_slug)) = 0 then
    raise exception 'invalid slug' using errcode = '22023';
  end if;
  if p_reason is null or char_length(btrim(p_reason)) < 8 then
    raise exception 'reason required' using errcode = '22023';
  end if;
  if p_amount is null or p_amount <= 0 then
    raise exception 'invalid amount' using errcode = '22023';
  end if;
  if p_frequency not in ('once', 'daily', 'per_source_ref') then
    raise exception 'invalid frequency' using errcode = '22023';
  end if;
  if p_activity_type is null or char_length(btrim(p_activity_type)) = 0 then
    raise exception 'invalid activity_type' using errcode = '22023';
  end if;
  if p_eligibility_key is null or char_length(btrim(p_eligibility_key)) = 0 then
    raise exception 'invalid eligibility_key' using errcode = '22023';
  end if;

  v_slug := btrim(p_slug);

  -- Lock current (if any) so claim readers see a consistent supersession.
  select r.*
  into v_prev
  from public.collectibles_reward_rules as r
  where r.slug = v_slug
    and r.superseded_at is null
  for update;

  if found then
    v_next_version := v_prev.version + 1;
    update public.collectibles_reward_rules as r
    set
      superseded_at = now(),
      active = false
    where r.id = v_prev.id;
  else
    v_next_version := 1;
  end if;

  insert into public.collectibles_reward_rules (
    slug,
    activity_type,
    currency_code,
    amount,
    frequency,
    cooldown_seconds,
    daily_cap_contribution,
    bypass_earn_caps,
    eligibility_key,
    active,
    version,
    superseded_at,
    valid_from,
    valid_to
  )
  values (
    v_slug,
    btrim(p_activity_type),
    'earned_points',
    p_amount,
    p_frequency,
    p_cooldown_seconds,
    coalesce(p_daily_cap_contribution, true),
    coalesce(p_bypass_earn_caps, false),
    btrim(p_eligibility_key),
    coalesce(p_active, true),
    v_next_version,
    null,
    p_valid_from,
    p_valid_to
  )
  returning * into v_new;

  perform public.collectibles_write_audit(
    v_admin,
    'collectibles_reward_rule_publish',
    'collectibles_reward_rules',
    v_new.id,
    jsonb_build_object(
      'slug', v_slug,
      'previous_version', v_prev.version,
      'previous_id', v_prev.id,
      'new_version', v_new.version,
      'new_id', v_new.id,
      'amount', v_new.amount,
      'reason', btrim(p_reason)
    )
  );

  return jsonb_build_object(
    'status', 'published',
    'slug', v_slug,
    'previous_version', v_prev.version,
    'previous_id', v_prev.id,
    'version', v_new.version,
    'id', v_new.id,
    'amount', v_new.amount,
    'active', v_new.active
  );
end;
$$;

revoke all on function public.admin_publish_collectibles_reward_rule_version(
  text, text, bigint, text, boolean, boolean, text, boolean, integer, timestamptz, timestamptz, text
) from public;
revoke all on function public.admin_publish_collectibles_reward_rule_version(
  text, text, bigint, text, boolean, boolean, text, boolean, integer, timestamptz, timestamptz, text
) from anon;
grant execute on function public.admin_publish_collectibles_reward_rule_version(
  text, text, bigint, text, boolean, boolean, text, boolean, integer, timestamptz, timestamptz, text
) to authenticated;

-- =============================================================================
-- Rollback notes (manual; do not auto-run)
-- =============================================================================
-- economy_writes_enabled remains false by default after apply.
-- drop function public.claim_collectibles_reward(text, text);
-- drop function public.get_my_collectibles_economy_snapshot();
-- drop function public.admin_adjust_collectibles_balance(uuid, text, text, bigint, text, text);
-- drop function public.admin_reverse_collectibles_ledger_entry(uuid, text, text);
-- drop function public.admin_publish_collectibles_reward_rule_version(...);
-- Keep ledger tables for audit integrity — do not DELETE historical rows.
