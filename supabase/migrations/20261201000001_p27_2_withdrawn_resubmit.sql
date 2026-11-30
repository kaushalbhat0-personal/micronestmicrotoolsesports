-- P27.2-C1 follow-up: organiser may re-submit withdrawn (unpublished) listings
-- into the moderation queue. Does NOT allow silent unpublished→published.
-- Super Admin direct republish path remains unchanged.

-- =============================================================================
-- 1. Lifecycle: allow unpublished → submitted (bump submission_version)
-- =============================================================================

create or replace function public.enforce_tournament_lifecycle()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_hash text;
begin
  if (TG_OP = 'UPDATE') then
    if (NEW.slug is distinct from OLD.slug) then
      raise exception 'tournaments.slug is immutable';
    end if;
    if (NEW.game_key is distinct from OLD.game_key) then
      raise exception 'tournaments.game_key is immutable';
    end if;
    if (NEW.organizer_id is distinct from OLD.organizer_id) then
      raise exception 'tournaments.organizer_id is immutable: create a new listing instead';
    end if;
    if (NEW.created_by is distinct from OLD.created_by) then
      raise exception 'tournaments.created_by is immutable';
    end if;
  end if;

  if (NEW.lifecycle not in ('draft', 'submitted', 'published', 'unpublished', 'archived')) then
    raise exception 'unknown tournament lifecycle %', NEW.lifecycle;
  end if;

  if (TG_OP = 'INSERT') then
    if (NEW.lifecycle <> 'draft') then
      raise exception 'tournaments must be created as drafts';
    end if;
    return NEW;
  end if;

  if (NEW.lifecycle = OLD.lifecycle) then
    return NEW;
  end if;

  if (OLD.lifecycle = 'draft' and NEW.lifecycle = 'submitted') then
    NEW.submission_version := OLD.submission_version + 1;
    return NEW;
  end if;
  -- Withdrawn listings re-enter the queue the same way drafts do.
  if (OLD.lifecycle = 'unpublished' and NEW.lifecycle = 'submitted') then
    NEW.submission_version := OLD.submission_version + 1;
    return NEW;
  end if;
  if (OLD.lifecycle = 'published' and NEW.lifecycle = 'unpublished') then
    -- Organizer-reachable unpublish needs no decision row (membership via RLS/RPC).
    return NEW;
  end if;

  -- Moderator-reserved transitions: authority + version-bound decision, with
  -- snapshot-hash equality for publish/republish.
  if (OLD.lifecycle = 'submitted' and NEW.lifecycle = 'published') then
    if (not public.is_super_admin()) then
      raise exception 'publishing a submitted tournament requires approved moderator authority';
    end if;
    v_hash := public.tournament_content_hash(NEW.title, NEW.game_key, NEW.region_code, NEW.format, NEW.starts_at, NEW.ends_at, NEW.timezone, NEW.entry_fee_minor, NEW.prize_pool_minor, NEW.currency, NEW.description, NEW.organizer_kind, NEW.organizer_name, NEW.organizer_slug, NEW.organizer_id, NEW.registration_url, NEW.contact_instructions, NEW.registration_closes_at, NEW.eligibility);
    if (not public.tournament_review_approval_valid(NEW.id, 'publish', NEW.submission_version, v_hash, NEW.organizer_id)) then
      raise exception 'publishing requires a current reviewed-snapshot approval: content changed after review or no valid approval exists';
    end if;
    return NEW;
  end if;
  if (OLD.lifecycle = 'submitted' and NEW.lifecycle = 'draft') then
    if (not public.is_super_admin()) then
      raise exception 'returning a submission requires approved moderator authority';
    end if;
    if (not public.tournament_review_approval_valid(NEW.id, 'return_to_draft', NEW.submission_version, '', NEW.organizer_id)) then
      raise exception 'returning a submission requires a recorded decision with reason';
    end if;
    return NEW;
  end if;
  if (OLD.lifecycle = 'unpublished' and NEW.lifecycle = 'published') then
    if (not public.is_super_admin()) then
      raise exception 're-publication requires approved moderator authority';
    end if;
    v_hash := public.tournament_content_hash(NEW.title, NEW.game_key, NEW.region_code, NEW.format, NEW.starts_at, NEW.ends_at, NEW.timezone, NEW.entry_fee_minor, NEW.prize_pool_minor, NEW.currency, NEW.description, NEW.organizer_kind, NEW.organizer_name, NEW.organizer_slug, NEW.organizer_id, NEW.registration_url, NEW.contact_instructions, NEW.registration_closes_at, NEW.eligibility);
    if (not public.tournament_review_approval_valid(NEW.id, 'republish', NEW.submission_version, v_hash, NEW.organizer_id)) then
      raise exception 're-publication requires a current reviewed-snapshot approval';
    end if;
    return NEW;
  end if;
  if (NEW.lifecycle = 'archived') then
    if (not public.is_super_admin()) then
      raise exception 'archival requires an approved retention rule and moderator authority';
    end if;
    if (not public.tournament_review_approval_valid(NEW.id, 'archive', NEW.submission_version, '', NEW.organizer_id)) then
      raise exception 'archival requires a recorded decision with reason';
    end if;
    return NEW;
  end if;

  raise exception 'tournament lifecycle transition % → % is not permitted', OLD.lifecycle, NEW.lifecycle;
end;
$$;

comment on function public.enforce_tournament_lifecycle() is
  'P13 + P27.2 withdrawn resubmit: organiser draft/unpublished→submitted; published→unpublished; moderator publish/return/republish/archive with validator.';

-- =============================================================================
-- 2. submit_tournament_for_review: draft OR unpublished → submitted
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

  if existing.lifecycle not in ('draft', 'unpublished') then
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
    and t.lifecycle in ('draft', 'unpublished')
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
      'submission_version', row_out.submission_version,
      'from_lifecycle', existing.lifecycle
    )
  );

  return row_out;
end;
$$;

revoke all on function public.submit_tournament_for_review(uuid) from public;
revoke all on function public.submit_tournament_for_review(uuid) from anon;
grant execute on function public.submit_tournament_for_review(uuid) to authenticated;

comment on function public.submit_tournament_for_review(uuid) is
  'P27.2: confirmed member submits draft or unpublished → submitted. Bumps submission_version via lifecycle trigger.';
