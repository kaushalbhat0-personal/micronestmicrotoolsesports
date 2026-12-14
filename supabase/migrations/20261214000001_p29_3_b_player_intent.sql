-- P29.3-B — Private player intent (player_kind + team_situation)
-- Local migration draft only. Production apply is NOT authorized in this phase.
--
-- Intent is a private preference on player_profiles:
--   - NOT credentials, verification, permissions, or membership
--   - NOT part of D-G1-08 completeness
--   - NOT part of the frozen public 12-column projection
--   - Writable ONLY via set_player_intent (column grants stay closed)
--
-- Existing profiles remain valid (nullable, no backfill, default NULL).

-- 1. Columns -------------------------------------------------------------------
alter table public.player_profiles
  add column if not exists player_kind text null;

alter table public.player_profiles
  add column if not exists team_situation text null;

alter table public.player_profiles
  add column if not exists intent_updated_at timestamptz null;

-- Idempotent CHECK constraints (drop-if-exists then add).
alter table public.player_profiles
  drop constraint if exists player_profiles_player_kind_check;

alter table public.player_profiles
  add constraint player_profiles_player_kind_check
  check (
    player_kind is null
    or player_kind in ('competitive', 'aspiring', 'casual')
  );

alter table public.player_profiles
  drop constraint if exists player_profiles_team_situation_check;

alter table public.player_profiles
  add constraint player_profiles_team_situation_check
  check (
    team_situation is null
    or team_situation in ('has_team', 'looking', 'solo')
  );

comment on column public.player_profiles.player_kind is
  'P29.3-B private preference: competitive | aspiring | casual. Not public, not completeness.';

comment on column public.player_profiles.team_situation is
  'P29.3-B private preference: has_team | looking | solo. Self-reported; not membership.';

comment on column public.player_profiles.intent_updated_at is
  'P29.3-B timestamp of last set_player_intent write (including clear-to-null).';

-- Column grants intentionally unchanged: authenticated still cannot UPDATE
-- player_kind / team_situation / intent_updated_at via PostgREST generic patch.
-- Owner SELECT already covers new columns through existing table SELECT grants.

-- 2. Dedicated writer ----------------------------------------------------------
create or replace function public.set_player_intent(
  p_player_kind text default null,
  p_team_situation text default null
)
returns table (
  user_id uuid,
  player_kind text,
  team_situation text,
  intent_updated_at timestamptz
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

  if not exists (
    select 1 from public.app_users
    where id = v_uid and status = 'active'
  ) then
    raise exception 'account not active' using errcode = '28000';
  end if;

  -- Validate at the database boundary (defense in depth vs CHECK).
  if p_player_kind is not null
     and p_player_kind not in ('competitive', 'aspiring', 'casual') then
    raise exception 'invalid player_kind' using errcode = '22000';
  end if;

  if p_team_situation is not null
     and p_team_situation not in ('has_team', 'looking', 'solo') then
    raise exception 'invalid team_situation' using errcode = '22000';
  end if;

  if not exists (
    select 1 from public.player_profiles as p
    where p.user_id = v_uid
  ) then
    raise exception 'profile not found' using errcode = '02000';
  end if;

  return query
  update public.player_profiles as p
  set
    player_kind = p_player_kind,
    team_situation = p_team_situation,
    intent_updated_at = now()
  where p.user_id = v_uid
  returning
    p.user_id,
    p.player_kind,
    p.team_situation,
    p.intent_updated_at;
end;
$$;

comment on function public.set_player_intent(text, text) is
  'P29.3-B: session-bound private intent writer. auth.uid() only; no target user id; clearing to NULL allowed.';

revoke all on function public.set_player_intent(text, text) from public;
revoke all on function public.set_player_intent(text, text) from anon;
grant execute on function public.set_player_intent(text, text) to authenticated;
