-- P29.3-D production verification (transactional; rolls back; leaves no rows).
begin;

do $$
declare
  uid uuid := '50a78c84-f119-4266-9198-dd13d5c2f5a2';
begin
  insert into public.teams (
    id, slug, name, game_key, region_code, current_level, target_level,
    recruiting, is_public, lifecycle_status, owner_user_id, created_by
  ) values
    ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', 'p293d-pub-rec', 'P293D Pub Rec', 'bgmi', 'india', 'competitive', 'semi-pro', true, true, 'active', uid, uid),
    ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2', 'p293d-pub-idle', 'P293D Pub Idle', 'bgmi', 'india', 'community', 'competitive', false, true, 'active', uid, uid),
    ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3', 'p293d-priv-rec', 'P293D Priv Rec', 'bgmi', 'india', 'competitive', 'professional', true, false, 'active', uid, uid),
    ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa4', 'p293d-arch-rec', 'P293D Arch Rec', 'bgmi', 'india', 'competitive', 'professional', true, true, 'archived', uid, uid),
    ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa5', 'p293d-pub-asia', 'P293D Pub Asia', 'bgmi', 'asia', 'casual', 'casual', true, true, 'active', uid, uid);
end $$;

select jsonb_pretty(jsonb_build_object(
  'default_slugs', (
    select coalesce(jsonb_agg(slug order by slug), '[]'::jsonb)
    from public.search_teams(null, null, 'p293d', 24, 0, null)
  ),
  'recruiting_only_slugs', (
    select coalesce(jsonb_agg(slug order by slug), '[]'::jsonb)
    from public.search_teams(null, null, 'p293d', 24, 0, true)
  ),
  'non_recruiting_slugs', (
    select coalesce(jsonb_agg(slug order by slug), '[]'::jsonb)
    from public.search_teams(null, null, 'p293d', 24, 0, false)
  ),
  'game_filter_bgmi', (
    select coalesce(jsonb_agg(slug order by slug), '[]'::jsonb)
    from public.search_teams('bgmi', null, 'p293d', 24, 0, null)
  ),
  'game_filter_unknown', (
    select count(*)::int
    from public.search_teams('valorant', null, 'p293d', 24, 0, null)
  ),
  'region_filter_asia', (
    select coalesce(jsonb_agg(slug order by slug), '[]'::jsonb)
    from public.search_teams(null, 'asia', 'p293d', 24, 0, true)
  ),
  'page1_count', (
    select count(*)::int from public.search_teams(null, null, 'p293d', 2, 0, null)
  ),
  'page2_count', (
    select count(*)::int from public.search_teams(null, null, 'p293d', 2, 2, null)
  ),
  'page_disjoint', (
    select (
      select coalesce(jsonb_agg(slug order by slug), '[]'::jsonb)
      from public.search_teams(null, null, 'p293d', 2, 0, null)
    ) || (
      select coalesce(jsonb_agg(slug order by slug), '[]'::jsonb)
      from public.search_teams(null, null, 'p293d', 2, 2, null)
    )
  ),
  'result_columns', (
    select coalesce(jsonb_agg(k order by k), '[]'::jsonb)
    from (
      select distinct key as k
      from public.search_teams(null, null, 'p293d-pub-rec', 1, 0, true) r,
      lateral jsonb_each(to_jsonb(r))
    ) keys
  ),
  'get_team_by_slug_public', (
    select to_jsonb(t) - 'id'
    from public.get_team_by_slug('p293d-pub-rec') t
  ),
  'get_team_by_slug_private', (
    select count(*)::int from public.get_team_by_slug('p293d-priv-rec')
  ),
  'get_team_by_slug_archived', (
    select count(*)::int from public.get_team_by_slug('p293d-arch-rec')
  ),
  'intent_keys_absent', (
    select not exists (
      select 1
      from public.search_teams(null, null, 'p293d-pub-rec', 1, 0, true) r,
      lateral jsonb_object_keys(to_jsonb(r)) k
      where k in ('player_kind', 'team_situation', 'intent', 'looking_for_team')
    )
  ),
  'member_name_absent', (
    select not exists (
      select 1
      from public.search_teams(null, null, 'p293d-pub-rec', 1, 0, true) r,
      lateral jsonb_object_keys(to_jsonb(r)) k
      where k ilike '%member%name%' or k in ('owner_user_id', 'created_by', 'members')
    )
  )
)) as verification;

rollback;
