-- P29.2.2: repair add_team_roster_member.
-- The live function returns TABLE(team_id, user_id, role). Those OUT names
-- collide with team_members columns in ON CONFLICT (team_id, user_id) under
-- plpgsql.variable_conflict = error, which raises:
--   column reference "team_id" is ambiguous
-- Smallest repair: keep the existing signature, authorization, and result
-- shape, and name the existing primary-key constraint as the conflict target.
-- No table, RLS, grant, search, listing, or rate-limit change.
-- Production apply is a later authorized step.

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
  on conflict on constraint team_members_pkey do update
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
  'P29.2.2: captain/owner adds an existing FRAGIX player profile to the roster. Conflict target uses team_members_pkey so RETURNS TABLE OUT names stay unambiguous.';

revoke all on function public.add_team_roster_member(uuid, uuid, text, text) from public;
revoke all on function public.add_team_roster_member(uuid, uuid, text, text) from anon;
grant execute on function public.add_team_roster_member(uuid, uuid, text, text) to authenticated;
