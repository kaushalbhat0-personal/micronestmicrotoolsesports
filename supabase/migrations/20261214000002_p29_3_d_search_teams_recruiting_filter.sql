-- P29.3-D — Optional recruiting filter on public search_teams
-- Local migration draft only. Production apply is NOT authorized in this phase.
--
-- Why: client-side filtering of recruiting after fetch breaks pagination
-- (page size fills with mixed recruiting flags). Server-side filter keeps
-- public+active predicates, clamps, and privacy intact.
--
-- Contract:
--   p_recruiting NULL  → no recruiting predicate (default directory behavior)
--   p_recruiting TRUE  → only teams.recruiting = true
--   p_recruiting FALSE → only teams.recruiting = false
--
-- Replaces the 5-arg signature with a compatible 6-arg function (defaults
-- preserve existing callers that omit p_recruiting).

drop function if exists public.search_teams(text, text, text, integer, integer);

create or replace function public.search_teams(
  p_game text default null,
  p_region text default null,
  p_query text default null,
  p_limit integer default 24,
  p_offset integer default 0,
  p_recruiting boolean default null
)
returns table (
  id uuid,
  slug text,
  name text,
  game_key text,
  region_code text,
  current_level text,
  target_level text,
  recruiting boolean,
  member_count bigint
)
language sql
stable
security definer
set search_path = ''
as $$
  with q as (
    select nullif(btrim(p_query), '') as raw
  ),
  escaped as (
    select case
      when raw is null then null
      else replace(replace(replace(left(raw, 120), '\', '\\'), '%', '\%'), '_', '\_')
    end as lit
    from q
  )
  select
    t.id,
    t.slug,
    t.name,
    t.game_key,
    t.region_code,
    t.current_level,
    t.target_level,
    t.recruiting,
    (
      select count(*)::bigint
      from public.team_members m
      where m.team_id = t.id
        and m.membership_status = 'active'
    ) as member_count
  from public.teams t
  cross join escaped e
  where t.is_public = true
    and t.lifecycle_status = 'active'
    and (p_game is null or t.game_key = p_game)
    and (p_region is null or t.region_code = p_region)
    and (p_recruiting is null or t.recruiting = p_recruiting)
    and (
      e.lit is null
      or t.name ilike '%' || e.lit || '%' escape '\'
      or t.slug ilike '%' || e.lit || '%' escape '\'
    )
  order by t.created_at desc
  limit least(greatest(coalesce(p_limit, 24), 1), 60)
  offset least(greatest(coalesce(p_offset, 0), 0), 1000);
$$;

comment on function public.search_teams(text, text, text, integer, integer, boolean) is
  'P14/P29.3-D masked team search: public+active only; optional p_recruiting; escaped ILIKE; clamped pagination; active member_count only.';

revoke all on function public.search_teams(text, text, text, integer, integer, boolean) from public;
revoke all on function public.search_teams(text, text, text, integer, integer, boolean) from anon;
revoke all on function public.search_teams(text, text, text, integer, integer, boolean) from authenticated;
grant execute on function public.search_teams(text, text, text, integer, integer, boolean) to anon;
grant execute on function public.search_teams(text, text, text, integer, integer, boolean) to authenticated;
