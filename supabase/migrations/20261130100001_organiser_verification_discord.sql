-- Organiser verification activation (P10/P11 + Discord evidence channel).
-- Project: Esports knniommcyyhbyiwljisk only. Never LMS.
-- Additive: extend verification_cases, append-only decisions, trust revoked,
--           narrow trust-guard submit exception, DEFINER RPCs, RLS policies.
-- Security: search_path='', fully-qualified objects, revoke direct DML,
--           active confirmed-case revoke integrity, app_users actor resolution.
-- Does NOT enable tournament writes, moderated publishing, or Discord bots.
-- Does NOT apply automatically — authorize before remote apply.

-- =============================================================================
-- 1. Extend organizers.trust_state with revoked
-- =============================================================================

alter table public.organizers
  drop constraint if exists organizers_trust_state_check;

alter table public.organizers
  add constraint organizers_trust_state_check
  check (
    trust_state in (
      'not_submitted',
      'submitted',
      'under_review',
      'confirmed',
      'rejected',
      'expired',
      'revoked'
    )
  );

comment on column public.organizers.trust_state is
  'Verification trust. confirmed = verified badge only. revoked = prior verification withdrawn. Independent of tournament publish rights.';

-- =============================================================================
-- 2. Extend verification_cases + harden privileges
-- =============================================================================

alter table public.verification_cases
  drop constraint if exists verification_cases_status_check;

alter table public.verification_cases
  add constraint verification_cases_status_check
  check (
    status in (
      'submitted',
      'under_review',
      'confirmed',
      'rejected',
      'expired',
      'revoked'
    )
  );

alter table public.verification_cases
  add column if not exists public_reference text;

update public.verification_cases
set public_reference = 'FRAGIX-OV-' || encode(extensions.gen_random_bytes(12), 'hex')
where public_reference is null;

alter table public.verification_cases
  alter column public_reference set not null;

create unique index if not exists verification_cases_public_reference_uidx
  on public.verification_cases (public_reference);

-- At most one active confirmed case per organiser (revocation integrity).
create unique index if not exists verification_cases_confirmed_organizer_uidx
  on public.verification_cases (organizer_id)
  where status = 'confirmed';

alter table public.verification_cases
  add column if not exists discord_evidence_ref text null
    check (
      discord_evidence_ref is null
      or char_length(btrim(discord_evidence_ref)) between 1 and 500
    );

alter table public.verification_cases
  add column if not exists updated_at timestamptz not null default now();

comment on column public.verification_cases.public_reference is
  'Non-guessable FRAGIX verification reference shared with Discord evidence.';
comment on column public.verification_cases.discord_evidence_ref is
  'Manual Super Admin Discord evidence / review reference. Never auto-scraped.';

-- Keep open-case uniqueness (verification_cases_open_organizer_uidx from P11).

alter table public.verification_cases enable row level security;

-- Drop any unexpected DML policies if present (fail-closed: RPC-only writes).
drop policy if exists "verification_cases member insert" on public.verification_cases;
drop policy if exists "verification_cases member update" on public.verification_cases;
drop policy if exists "verification_cases member delete" on public.verification_cases;
drop policy if exists "verification_cases insert" on public.verification_cases;
drop policy if exists "verification_cases update" on public.verification_cases;
drop policy if exists "verification_cases delete" on public.verification_cases;
drop policy if exists verification_cases_insert on public.verification_cases;
drop policy if exists verification_cases_update on public.verification_cases;
drop policy if exists verification_cases_delete on public.verification_cases;

revoke all on table public.verification_cases from public;
revoke all on table public.verification_cases from anon;
revoke all on table public.verification_cases from authenticated;

grant select on table public.verification_cases to authenticated;
-- Explicitly no INSERT/UPDATE/DELETE grants to anon or authenticated.

drop policy if exists "verification_cases member select" on public.verification_cases;
create policy "verification_cases member select"
on public.verification_cases
for select
to authenticated
using (
  exists (
    select 1
    from public.organizer_members m
    where m.organizer_id = verification_cases.organizer_id
      and m.user_id = (select auth.uid())
  )
  or public.is_super_admin()
);

-- =============================================================================
-- 3. Append-only organizer_verification_decisions
-- =============================================================================

create table if not exists public.organizer_verification_decisions (
  id uuid primary key default extensions.gen_random_uuid(),
  case_id uuid not null references public.verification_cases (id) on delete restrict,
  organizer_id uuid not null references public.organizers (id) on delete restrict,
  actor_id uuid not null references public.app_users (id) on delete restrict,
  from_status text not null
    check (from_status in ('submitted', 'under_review', 'confirmed', 'rejected', 'expired', 'revoked', 'not_submitted')),
  to_status text not null
    check (to_status in ('submitted', 'under_review', 'confirmed', 'rejected', 'expired', 'revoked')),
  reason text null
    check (reason is null or char_length(btrim(reason)) between 5 and 500),
  discord_evidence_ref text null
    check (
      discord_evidence_ref is null
      or char_length(btrim(discord_evidence_ref)) between 1 and 500
    ),
  created_at timestamptz not null default now(),
  constraint organizer_verification_decisions_reject_revoke_reason_chk check (
    to_status not in ('rejected', 'revoked')
    or reason is not null
  )
);

comment on table public.organizer_verification_decisions is
  'Append-only organiser verification decision history. Reviewer identity not exposed to organisers.';

create index if not exists organizer_verification_decisions_case_idx
  on public.organizer_verification_decisions (case_id, created_at desc);

create index if not exists organizer_verification_decisions_organizer_idx
  on public.organizer_verification_decisions (organizer_id, created_at desc);

create or replace function public.prevent_organizer_verification_decision_mutation()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  raise exception 'organizer_verification_decisions is append-only';
  return null;
end;
$$;

drop trigger if exists trg_organizer_verification_decisions_no_update
  on public.organizer_verification_decisions;
create trigger trg_organizer_verification_decisions_no_update
before update or delete on public.organizer_verification_decisions
for each row execute function public.prevent_organizer_verification_decision_mutation();

revoke all on function public.prevent_organizer_verification_decision_mutation() from public;
revoke all on function public.prevent_organizer_verification_decision_mutation() from anon;
revoke all on function public.prevent_organizer_verification_decision_mutation() from authenticated;

alter table public.organizer_verification_decisions enable row level security;

revoke all on table public.organizer_verification_decisions from public;
revoke all on table public.organizer_verification_decisions from anon;
revoke all on table public.organizer_verification_decisions from authenticated;

grant select on table public.organizer_verification_decisions to authenticated;

drop policy if exists organizer_verification_decisions_admin_select
  on public.organizer_verification_decisions;
create policy organizer_verification_decisions_admin_select
on public.organizer_verification_decisions
for select
to authenticated
using (public.is_super_admin());

-- =============================================================================
-- 4. Trust guard + ensure trigger attached on organizers
-- =============================================================================

create or replace function public.prevent_unprivileged_trust_change()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  is_submitter boolean := false;
begin
  if (TG_OP = 'INSERT') then
    if (NEW.trust_state is distinct from 'not_submitted') then
      raise exception 'organizers must be created with trust_state not_submitted';
    end if;
    return NEW;
  end if;

  if (NEW.trust_state is not distinct from OLD.trust_state) then
    return NEW;
  end if;

  if public.is_super_admin() then
    return NEW;
  end if;

  -- Narrow submit exception: owner/admin may only move retryable states → submitted.
  if (
    OLD.trust_state in ('not_submitted', 'rejected', 'expired', 'revoked')
    and NEW.trust_state = 'submitted'
    and (select auth.uid()) is not null
  ) then
    select exists (
      select 1
      from public.organizer_members m
      where m.organizer_id = NEW.id
        and m.user_id = (select auth.uid())
        and m.role in ('owner', 'admin')
    ) into is_submitter;
    if is_submitter then
      return NEW;
    end if;
  end if;

  raise exception 'organizers.trust_state changes require moderator authority';
end;
$$;

comment on function public.prevent_unprivileged_trust_change() is
  'Trust guard: is_super_admin for any trust change; owner/admin may only transition retryable → submitted. Fail-closed otherwise.';

revoke all on function public.prevent_unprivileged_trust_change() from public;
revoke all on function public.prevent_unprivileged_trust_change() from anon;
revoke all on function public.prevent_unprivileged_trust_change() from authenticated;

-- Re-attach trigger (idempotent) so trust guard is present even if prior drop occurred.
drop trigger if exists trg_organizers_trust_guard on public.organizers;
create trigger trg_organizers_trust_guard
before insert or update on public.organizers
for each row execute function public.prevent_unprivileged_trust_change();

-- =============================================================================
-- Helper: resolve active app_users identity from auth.uid()
-- =============================================================================

create or replace function public.resolve_verification_actor_id()
returns uuid
language plpgsql
stable
security invoker
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  actor uuid;
begin
  if uid is null then
    raise exception 'not authenticated';
  end if;

  select au.id into actor
  from public.app_users au
  where au.id = uid
    and au.status = 'active';

  if actor is null then
    raise exception 'app user required';
  end if;

  return actor;
end;
$$;

revoke all on function public.resolve_verification_actor_id() from public;
revoke all on function public.resolve_verification_actor_id() from anon;
revoke all on function public.resolve_verification_actor_id() from authenticated;

comment on function public.resolve_verification_actor_id() is
  'Maps auth.uid() to active public.app_users.id (1:1). Used by verification RPCs before writing actor_id.';

-- =============================================================================
-- 5. request_organizer_verification
-- =============================================================================

create or replace function public.request_organizer_verification(p_organizer_id uuid)
returns table (
  case_id uuid,
  public_reference text,
  status text,
  submitted_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid;
  member_role text;
  current_trust text;
  open_count integer;
  new_ref text;
  case_row public.verification_cases;
begin
  actor := public.resolve_verification_actor_id();

  if p_organizer_id is null then
    raise exception 'organizer required';
  end if;

  select m.role into member_role
  from public.organizer_members m
  where m.organizer_id = p_organizer_id
    and m.user_id = actor;

  if member_role is null or member_role not in ('owner', 'admin') then
    raise exception 'forbidden';
  end if;

  select o.trust_state into current_trust
  from public.organizers o
  where o.id = p_organizer_id
  for update;

  if current_trust is null then
    raise exception 'organizer not found';
  end if;

  if current_trust not in ('not_submitted', 'rejected', 'expired', 'revoked') then
    raise exception 'verification already pending or confirmed';
  end if;

  select count(*)::integer into open_count
  from public.verification_cases c
  where c.organizer_id = p_organizer_id
    and c.status in ('submitted', 'under_review');

  if open_count > 0 then
    raise exception 'duplicate pending verification';
  end if;

  new_ref := 'FRAGIX-OV-' || encode(extensions.gen_random_bytes(12), 'hex');

  insert into public.verification_cases (
    organizer_id,
    status,
    evidence_categories,
    submitted_by,
    public_reference,
    submitted_at,
    updated_at
  ) values (
    p_organizer_id,
    'submitted',
    array['community_vouch']::text[],
    actor,
    new_ref,
    now(),
    now()
  )
  returning * into case_row;

  update public.organizers
  set trust_state = 'submitted',
      updated_at = now()
  where id = p_organizer_id;

  insert into public.organizer_verification_decisions (
    case_id,
    organizer_id,
    actor_id,
    from_status,
    to_status,
    reason,
    discord_evidence_ref
  ) values (
    case_row.id,
    p_organizer_id,
    actor,
    current_trust,
    'submitted',
    'Organiser requested verification via FRAGIX.',
    null
  );

  case_id := case_row.id;
  public_reference := case_row.public_reference;
  status := case_row.status;
  submitted_at := case_row.submitted_at;
  return next;
end;
$$;

revoke all on function public.request_organizer_verification(uuid) from public;
revoke all on function public.request_organizer_verification(uuid) from anon;
grant execute on function public.request_organizer_verification(uuid) to authenticated;

comment on function public.request_organizer_verification(uuid) is
  'Owner/admin requests organiser verification. Creates unique public_reference; does not grant tournament publish rights.';

-- =============================================================================
-- 6. get_organizer_verification_status (member-scoped; no reviewer identity)
-- =============================================================================

create or replace function public.get_organizer_verification_status(p_organizer_id uuid)
returns table (
  organizer_id uuid,
  trust_state text,
  case_id uuid,
  public_reference text,
  case_status text,
  submitted_at timestamptz,
  decided_at timestamptz,
  decision_reason text,
  can_request boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  actor uuid;
  member_role text;
  org_trust text;
  latest public.verification_cases;
begin
  actor := public.resolve_verification_actor_id();

  select m.role into member_role
  from public.organizer_members m
  where m.organizer_id = p_organizer_id
    and m.user_id = actor;

  if member_role is null and not public.is_super_admin() then
    raise exception 'forbidden';
  end if;

  select o.trust_state into org_trust
  from public.organizers o
  where o.id = p_organizer_id;

  if org_trust is null then
    raise exception 'organizer not found';
  end if;

  select c.* into latest
  from public.verification_cases c
  where c.organizer_id = p_organizer_id
  order by c.submitted_at desc
  limit 1;

  organizer_id := p_organizer_id;
  trust_state := org_trust;
  case_id := latest.id;
  public_reference := latest.public_reference;
  case_status := latest.status;
  submitted_at := latest.submitted_at;
  decided_at := latest.decided_at;
  decision_reason := case
    when latest.status in ('rejected', 'revoked', 'expired') then latest.reason
    else null
  end;
  can_request := (
    member_role in ('owner', 'admin')
    and org_trust in ('not_submitted', 'rejected', 'expired', 'revoked')
    and not exists (
      select 1 from public.verification_cases oc
      where oc.organizer_id = p_organizer_id
        and oc.status in ('submitted', 'under_review')
    )
  );
  return next;
end;
$$;

revoke all on function public.get_organizer_verification_status(uuid) from public;
revoke all on function public.get_organizer_verification_status(uuid) from anon;
grant execute on function public.get_organizer_verification_status(uuid) to authenticated;

-- =============================================================================
-- 7. list_pending / list_confirmed (super-admin)
-- =============================================================================

create or replace function public.list_pending_organizer_verifications(p_limit integer default 50)
returns table (
  case_id uuid,
  organizer_id uuid,
  organizer_slug text,
  organizer_name text,
  public_reference text,
  status text,
  submitted_by uuid,
  submitted_at timestamptz,
  discord_evidence_ref text,
  trust_state text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  lim integer := least(greatest(coalesce(p_limit, 50), 1), 100);
begin
  perform public.resolve_verification_actor_id();
  if not public.is_super_admin() then
    raise exception 'forbidden';
  end if;

  return query
  select
    c.id,
    o.id,
    o.slug,
    o.name,
    c.public_reference,
    c.status,
    c.submitted_by,
    c.submitted_at,
    c.discord_evidence_ref,
    o.trust_state
  from public.verification_cases c
  join public.organizers o on o.id = c.organizer_id
  where c.status in ('submitted', 'under_review')
  order by c.submitted_at asc
  limit lim;
end;
$$;

revoke all on function public.list_pending_organizer_verifications(integer) from public;
revoke all on function public.list_pending_organizer_verifications(integer) from anon;
grant execute on function public.list_pending_organizer_verifications(integer) to authenticated;

create or replace function public.list_confirmed_organizer_verifications(p_limit integer default 50)
returns table (
  case_id uuid,
  organizer_id uuid,
  organizer_slug text,
  organizer_name text,
  public_reference text,
  status text,
  submitted_by uuid,
  submitted_at timestamptz,
  discord_evidence_ref text,
  trust_state text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  lim integer := least(greatest(coalesce(p_limit, 50), 1), 100);
begin
  perform public.resolve_verification_actor_id();
  if not public.is_super_admin() then
    raise exception 'forbidden';
  end if;

  return query
  select
    c.id,
    o.id,
    o.slug,
    o.name,
    c.public_reference,
    c.status,
    c.submitted_by,
    c.submitted_at,
    c.discord_evidence_ref,
    o.trust_state
  from public.verification_cases c
  join public.organizers o on o.id = c.organizer_id
  where c.status = 'confirmed'
    and o.trust_state = 'confirmed'
  order by c.decided_at desc nulls last, c.submitted_at desc
  limit lim;
end;
$$;

revoke all on function public.list_confirmed_organizer_verifications(integer) from public;
revoke all on function public.list_confirmed_organizer_verifications(integer) from anon;
grant execute on function public.list_confirmed_organizer_verifications(integer) to authenticated;

-- =============================================================================
-- 8. decide_organizer_verification (super-admin) — concurrent-safe + revoke integrity
-- =============================================================================

create or replace function public.decide_organizer_verification(
  p_case_id uuid,
  p_decision text,
  p_reason text default null,
  p_discord_evidence_ref text default null
)
returns public.verification_cases
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid;
  case_row public.verification_cases;
  org_id uuid;
  org_trust text;
  from_case_status text;
  to_status text;
  reason_clean text;
  discord_clean text;
  audit_action text;
  active_confirmed_id uuid;
  updated_rows integer;
begin
  actor := public.resolve_verification_actor_id();
  if not public.is_super_admin() then
    raise exception 'forbidden';
  end if;

  if p_decision not in ('under_review', 'approve', 'reject', 'revoke') then
    raise exception 'invalid decision';
  end if;

  reason_clean := nullif(btrim(coalesce(p_reason, '')), '');
  if p_decision in ('reject', 'revoke') then
    if reason_clean is null
       or char_length(reason_clean) < 5
       or char_length(reason_clean) > 500 then
      raise exception 'reason required';
    end if;
  elsif reason_clean is not null and char_length(reason_clean) > 500 then
    raise exception 'reason invalid';
  end if;

  discord_clean := nullif(btrim(coalesce(p_discord_evidence_ref, '')), '');
  if discord_clean is not null and char_length(discord_clean) > 500 then
    raise exception 'discord evidence ref invalid';
  end if;

  -- Lock case first, then organiser (stable order for this RPC).
  select * into case_row
  from public.verification_cases c
  where c.id = p_case_id
  for update;

  if case_row.id is null then
    raise exception 'case not found';
  end if;

  if case_row.submitted_by is not null and case_row.submitted_by = actor then
    raise exception 'cannot review own case';
  end if;

  org_id := case_row.organizer_id;
  from_case_status := case_row.status;

  select o.trust_state into org_trust
  from public.organizers o
  where o.id = org_id
  for update;

  if org_trust is null then
    raise exception 'organizer not found';
  end if;

  if p_decision = 'under_review' then
    if case_row.status <> 'submitted' then
      raise exception 'invalid transition';
    end if;
    to_status := 'under_review';

    update public.verification_cases c
    set status = 'under_review',
        reviewer_id = actor,
        discord_evidence_ref = coalesce(discord_clean, c.discord_evidence_ref),
        updated_at = now()
    where c.id = p_case_id
      and c.status = 'submitted'
    returning * into case_row;

    get diagnostics updated_rows = row_count;
    if updated_rows = 0 or case_row.id is null then
      raise exception 'concurrent decision conflict';
    end if;

    update public.organizers
    set trust_state = 'under_review',
        updated_at = now()
    where id = org_id
      and trust_state in ('submitted', 'under_review');

    get diagnostics updated_rows = row_count;
    if updated_rows = 0 then
      raise exception 'concurrent decision conflict';
    end if;

  elsif p_decision = 'approve' then
    if case_row.status not in ('submitted', 'under_review') then
      raise exception 'invalid transition';
    end if;
    to_status := 'confirmed';

    update public.verification_cases c
    set status = 'confirmed',
        reason = null,
        reviewer_id = actor,
        decided_at = now(),
        discord_evidence_ref = coalesce(discord_clean, c.discord_evidence_ref),
        updated_at = now()
    where c.id = p_case_id
      and c.status in ('submitted', 'under_review')
    returning * into case_row;

    get diagnostics updated_rows = row_count;
    if updated_rows = 0 or case_row.id is null then
      raise exception 'concurrent decision conflict';
    end if;

    update public.organizers
    set trust_state = 'confirmed',
        updated_at = now()
    where id = org_id;

  elsif p_decision = 'reject' then
    if case_row.status not in ('submitted', 'under_review') then
      raise exception 'invalid transition';
    end if;
    to_status := 'rejected';

    update public.verification_cases c
    set status = 'rejected',
        reason = reason_clean,
        reviewer_id = actor,
        decided_at = now(),
        discord_evidence_ref = coalesce(discord_clean, c.discord_evidence_ref),
        updated_at = now()
    where c.id = p_case_id
      and c.status in ('submitted', 'under_review')
    returning * into case_row;

    get diagnostics updated_rows = row_count;
    if updated_rows = 0 or case_row.id is null then
      raise exception 'concurrent decision conflict';
    end if;

    update public.organizers
    set trust_state = 'rejected',
        updated_at = now()
    where id = org_id;

  else
    -- revoke: must target the currently active confirmed verification only.
    if org_trust is distinct from 'confirmed' then
      raise exception 'organiser is not currently verified';
    end if;
    if case_row.status is distinct from 'confirmed' then
      raise exception 'case is not the active confirmed verification';
    end if;

    select c.id into active_confirmed_id
    from public.verification_cases c
    where c.organizer_id = org_id
      and c.status = 'confirmed'
    order by c.decided_at desc nulls last, c.submitted_at desc
    limit 1
    for update;

    if active_confirmed_id is null then
      raise exception 'no active confirmed verification';
    end if;

    if active_confirmed_id is distinct from p_case_id then
      raise exception 'stale verification case';
    end if;

    to_status := 'revoked';

    update public.verification_cases c
    set status = 'revoked',
        reason = reason_clean,
        reviewer_id = actor,
        decided_at = now(),
        discord_evidence_ref = coalesce(discord_clean, c.discord_evidence_ref),
        updated_at = now()
    where c.id = p_case_id
      and c.status = 'confirmed'
    returning * into case_row;

    get diagnostics updated_rows = row_count;
    if updated_rows = 0 or case_row.id is null then
      raise exception 'concurrent decision conflict';
    end if;

    update public.organizers
    set trust_state = 'revoked',
        updated_at = now()
    where id = org_id
      and trust_state = 'confirmed';

    get diagnostics updated_rows = row_count;
    if updated_rows = 0 then
      raise exception 'concurrent decision conflict';
    end if;
  end if;

  insert into public.organizer_verification_decisions (
    case_id,
    organizer_id,
    actor_id,
    from_status,
    to_status,
    reason,
    discord_evidence_ref
  ) values (
    case_row.id,
    org_id,
    actor,
    from_case_status,
    to_status,
    coalesce(reason_clean, 'Super Admin decision recorded.'),
    discord_clean
  );

  -- admin_audit_logs.action ~ ^[a-z_]+\.[a-z_]+$
  audit_action := case
    when p_decision = 'under_review' then 'org_verify.under_review'
    when p_decision = 'approve' then 'org_verify.approve'
    when p_decision = 'reject' then 'org_verify.reject'
    else 'org_verify.revoke'
  end;

  insert into public.admin_audit_logs (
    actor_user_id,
    action,
    target_type,
    target_id,
    reason,
    after_state
  ) values (
    actor,
    audit_action,
    'verification_case',
    p_case_id,
    reason_clean,
    jsonb_build_object(
      'decision', p_decision,
      'to_status', to_status,
      'organizer_id', org_id,
      'public_reference', case_row.public_reference
    )
  );

  return case_row;
end;
$$;

revoke all on function public.decide_organizer_verification(uuid, text, text, text) from public;
revoke all on function public.decide_organizer_verification(uuid, text, text, text) from anon;
grant execute on function public.decide_organizer_verification(uuid, text, text, text) to authenticated;

comment on function public.decide_organizer_verification(uuid, text, text, text) is
  'Super-admin organiser verification decide. Reject/revoke require reason. Revoke targets only the active confirmed case. Self-review banned. Does not enable tournament publishing.';

-- =============================================================================
-- 9. list_organizer_verification_decisions (super-admin)
-- =============================================================================

create or replace function public.list_organizer_verification_decisions(
  p_case_id uuid,
  p_limit integer default 50
)
returns setof public.organizer_verification_decisions
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  lim integer := least(greatest(coalesce(p_limit, 50), 1), 100);
begin
  perform public.resolve_verification_actor_id();
  if not public.is_super_admin() then
    raise exception 'forbidden';
  end if;

  return query
  select d.*
  from public.organizer_verification_decisions d
  where d.case_id = p_case_id
  order by d.created_at desc
  limit lim;
end;
$$;

revoke all on function public.list_organizer_verification_decisions(uuid, integer) from public;
revoke all on function public.list_organizer_verification_decisions(uuid, integer) from anon;
grant execute on function public.list_organizer_verification_decisions(uuid, integer) to authenticated;
