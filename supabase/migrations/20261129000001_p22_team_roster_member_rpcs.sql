-- P22: team roster membership via existing FRAGIX player accounts.
-- Narrow scope: search public profile fields + add active members.
-- No schema drops; preserves existing team_members rows and RLS helpers.
-- Rollback: drop the three functions below (data unchanged).

-- Search FRAGIX players by handle/display for roster addition (public fields only).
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
  v_q text := lower(btrim(coalesce(p_query, '')));
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  if char_length(v_q) < 2 or char_length(v_q) > 32 then
    return;
  end if;

  -- Deny private identifiers: never select game_user_id / evidence.
  return query
  select
    p.user_id,
    p.handle,
    p.display_name
  from public.player_profiles p
  inner join public.app_users au on au.id = p.user_id and au.status = 'active'
  where
    lower(p.handle) like v_q || '%'
    or lower(p.display_name) like '%' || v_q || '%'
  order by p.handle asc
  limit 20;
end;
$$;

comment on function public.search_fragix_players_for_roster(text) is
  'P22: authenticated roster search — handle/display_name only; no private game IDs.';

revoke all on function public.search_fragix_players_for_roster(text) from public;
revoke all on function public.search_fragix_players_for_roster(text) from anon;
grant execute on function public.search_fragix_players_for_roster(text) to authenticated;

-- Add an existing FRAGIX player account to a team roster (captain/owner only).
create or replace function public.add_team_roster_member(
  p_team_id uuid,
  p_member_user_id uuid,
  p_role text default 'player',
  p_game_role text default null
)
returns table (team_id uuid, user_id uuid, role text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_role text := coalesce(nullif(btrim(p_role), ''), 'player');
  v_game_role text := nullif(btrim(coalesce(p_game_role, '')), '');
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  if p_team_id is null or p_member_user_id is null then
    raise exception 'invalid input' using errcode = '22023';
  end if;

  if not public.is_team_captain(p_team_id) then
    raise exception 'not authorized' using errcode = '42501';
  end if;

  if v_role not in ('player', 'sub', 'co_captain') then
    raise exception 'invalid role' using errcode = '22023';
  end if;

  if v_game_role is not null and v_game_role not in ('IGL', 'Assaulter', 'Support', 'Scout') then
    raise exception 'invalid game role' using errcode = '22023';
  end if;

  if not exists (
    select 1 from public.app_users au
    where au.id = p_member_user_id and au.status = 'active'
  ) then
    raise exception 'player account required' using errcode = 'P0001';
  end if;

  if not exists (
    select 1 from public.player_profiles pp
    where pp.user_id = p_member_user_id
  ) then
    raise exception 'player profile required' using errcode = 'P0001';
  end if;

  if exists (
    select 1 from public.team_members tm
    where tm.team_id = p_team_id
      and tm.user_id = p_member_user_id
      and tm.membership_status = 'active'
  ) then
    raise exception 'already a member' using errcode = '23505';
  end if;

  insert into public.team_members (
    team_id,
    user_id,
    role,
    membership_status,
    game_role,
    joined_at
  ) values (
    p_team_id,
    p_member_user_id,
    v_role,
    'active',
    v_game_role,
    now()
  )
  on conflict (team_id, user_id) do update
    set
      role = excluded.role,
      membership_status = 'active',
      game_role = excluded.game_role,
      joined_at = now(),
      left_at = null
  where public.team_members.membership_status <> 'active';

  insert into public.team_audit_events (
    team_id,
    actor_user_id,
    event_type,
    payload
  ) values (
    p_team_id,
    v_uid,
    'team.member_added',
    jsonb_build_object('member_user_id', p_member_user_id, 'role', v_role)
  );

  return query
  select tm.team_id, tm.user_id, tm.role
  from public.team_members tm
  where tm.team_id = p_team_id and tm.user_id = p_member_user_id;
end;
$$;

comment on function public.add_team_roster_member(uuid, uuid, text, text) is
  'P22: captain/owner adds an existing FRAGIX player profile to the roster. No external IGNs.';

revoke all on function public.add_team_roster_member(uuid, uuid, text, text) from public;
revoke all on function public.add_team_roster_member(uuid, uuid, text, text) from anon;
grant execute on function public.add_team_roster_member(uuid, uuid, text, text) to authenticated;

-- Roster cards with public identity for members of a team the caller can see.
create or replace function public.list_team_roster_public(p_team_id uuid)
returns table (
  user_id uuid,
  role text,
  game_role text,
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
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  if not (
    public.is_team_owner(p_team_id)
    or public.is_team_active_member(p_team_id)
  ) then
    raise exception 'not authorized' using errcode = '42501';
  end if;

  return query
  select
    tm.user_id,
    tm.role,
    tm.game_role,
    pp.handle,
    pp.display_name
  from public.team_members tm
  left join public.player_profiles pp on pp.user_id = tm.user_id
  where tm.team_id = p_team_id
    and tm.membership_status = 'active'
  order by tm.created_at asc
  limit 50;
end;
$$;

comment on function public.list_team_roster_public(uuid) is
  'P22: member-gated roster with public handle/display_name only.';

revoke all on function public.list_team_roster_public(uuid) from public;
revoke all on function public.list_team_roster_public(uuid) from anon;
grant execute on function public.list_team_roster_public(uuid) to authenticated;
