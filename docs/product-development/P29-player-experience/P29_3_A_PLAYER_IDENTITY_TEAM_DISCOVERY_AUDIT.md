# P29.3-A — Player Identity, Intent & Team Discovery Architecture Audit

**Date:** 2026-12-07  
**Mode:** Audit and architecture only. No implementation, migration, schema, RLS, RPC, Storage, feature-flag, account, commit, push, or deploy change.  
**Repository:** `kaushalbhat0-personal/micronestmicrotoolsesports`  
**Branch:** `feat/organiser-verification-discord`  
**HEAD:** `d229155e351d983a22a9d75cbcb8627155d1e3aa`  
**Supabase project:** `knniommcyyhbyiwljisk`  
**Latest remote migration:** `20261207000002`

Personal identifiers, credentials, tokens, and private evidence are omitted. This report is based on local source and migration inspection plus the known P29.2 / P29.2.2 production apply state. Live production UI was not re-walked in this phase.

---

## Verdict

**CONDITIONAL PASS**

The current identity, consent, directory, and team-authorization model is clear enough to design a player-first onboarding and recruitment MVP. Implementation is not started. A later approved migration is required before intent or membership requests can be stored. Production UI was not re-observed in this audit.

---

## 1. Current architecture

### Player identity

Player identity is a private-by-default stack:

```text
auth.users
  └── app_users
        └── player_profiles
              └── player_game_profiles
                    └── BGMI ownership cases / evidence
```

| Object | Role |
|---|---|
| `app_users` | Application identity. `status` is `active` or `suspended`. |
| `player_profiles` | Handle, display name, bio, avatar, country, discoverability. |
| `player_game_profiles` | BGMI IGN, private Player ID, role, modes, region, availability, per-game visibility. |
| Ownership tables | Private review workflow. Public badge is a separate RPC. |

Completeness D-G1-08 is derived, not stored: handle + display name + avatar or bio + at least one game profile. Consent is separate. Public directory listing additionally requires approved matching BGMI ownership.

Signup `intent=player|organiser` is routing only. It is never stored and never a privilege.

### Player onboarding today

| Step | Surface |
|---|---|
| Account | `/signup` then player login |
| Profile create | `/onboarding/profile` |
| Identity studio | `/settings/profile` |
| Player home | `/workspace/player` |

Onboarding collects handle, display name, optional country, optional bio, and BGMI IGN/role/region/modes. It does not collect avatar, discoverability, ownership evidence, or player journey intent. After create, the action redirects to `/settings/profile`.

`hasPlayerProfile` means a profile row exists. Completeness is a later gate for discoverability and public listing.

### Team architecture today

Teams are captain/owner managed:

- Create via `create_team`.
- Settings via `update_team_settings`.
- Public discovery via `search_teams` / `get_team_by_slug`.
- Member roster via `list_team_roster_public`.
- Captain add via `add_team_roster_member`.

Public team cards expose slug, name, game, region, self-reported levels, recruiting flag, and active member count. Member names stay private.

`teams.recruiting` already exists and is shown on public cards. It is a flag, not a join workflow.

`team_members.membership_status` already includes `invited` and `applied`, but no live RPC writes those values. The only membership grant for another player is captain `add_team_roster_member`, which writes `active` immediately.

A player cannot request to join a team today. Leftover `ApplicationForm` UI is disabled and unmounted.

---

## 2. Existing reusable fields and capabilities

### Reuse

| Existing field / capability | Use in P29.3 |
|---|---|
| `player_profiles.is_discoverable` | Keep as public-identity consent. Do not reuse as “looking for a team”. |
| D-G1-08 completeness | Keep as discoverability and public-listing gate. |
| `player_game_profiles.primary_role`, `play_modes`, `region_code`, `availability` | Already public game attributes. Reuse for browsing, not as intent. |
| `teams.recruiting` | Team-side recruiting signal. |
| `teams.is_public` + `lifecycle_status` | Public discovery predicate. |
| `teams.current_level` / `target_level` | Self-reported team competitive tier. Do not copy onto players. |
| `search_teams` / `get_team_by_slug` | Public team browse path. |
| `add_team_roster_member` | Captain-authorized membership grant after a later request is accepted. |
| `is_team_captain` | Captain/owner authorization. Co-captain stays non-admin. |
| Player home `/workspace/player` | Personalization surface. |
| Identity studio `/settings/profile` | Later edit surface for intent. |

### Do not duplicate

- Do not add a second handle, display name, role, or region field.
- Do not store signup intent as a capability.
- Do not treat completeness as verification.
- Do not restore unused `legacy/` finder `looking_for` migrations.
- Do not widen the frozen 12-column public player projection in the MVP.
- Do not put pending requests into `team_members` for the first implementation. Current RLS, roster listing assumptions, and `countMembers` all treat membership rows as active-or-historical roster state. A pending request is a workflow, closer to ownership review than to roster identity.

### Current gaps

1. No stored player journey or team-situation preference.
2. No player-side “looking for a team” state.
3. Team search has no recruiting filter.
4. No membership-request table, RPC, or live apply UI.
5. Captain add remains unilateral once a player UUID is known.
6. `search_fragix_players_for_roster` is authenticated-wide, not captain-gated. Add remains captain-gated.
7. No leave / remove / invite-accept RPCs.

---

## 3. Proposed minimal data model

### Recommendation: two layers, not one

**Layer 1 — player intent preferences.** Store on `player_profiles` as owner-private columns.

These are one value per player and identity-level, like discoverability. They are not a review workflow.

```text
player_profiles.player_kind        text null  -- competitive | aspiring | casual
player_profiles.team_situation     text null  -- has_team | looking | solo
player_profiles.intent_updated_at  timestamptz null
```

Rules:

- Nullable. Existing players default to `NULL`, not `competitive`.
- Not part of D-G1-08 completeness.
- Not part of the frozen public 12 columns.
- Not writable through the generic profile patch.
- Written only through a dedicated DEFINER or tightly granted owner RPC, following the consent-writer pattern.
- Self-declared. Never a verified credential, rank, or authorization grant.

**Layer 2 — membership requests.** New table, not a reuse of unused `applied` membership rows.

```text
team_membership_requests
  id
  team_id
  requester_user_id          -- from auth.uid() only
  status                     -- pending | withdrawn | declined | accepted
  note                       -- optional, max 200, existing applicationSchema length
  created_at
  decided_at
  decided_by
```

Why a separate table:

- A pending request must not make `is_team_active_member` true.
- Current team RLS only exposes teams and members to owners or active members.
- `countMembers` currently counts membership rows without filtering `active`.
- Request history and captain review are workflow state, not roster identity.
- A player who already belongs to Team A can request Team B without changing Team A.

Do not implement Layer 2 until Layer 1 is stored and editable. Discovery recommendations can start from private intent plus existing `teams.recruiting`.

### Explicit non-goals for the data model

- No public “looking for team” badge in the MVP.
- No player directory of looking players.
- No automatic membership from `team_situation` or a team name.
- No change to P29.2 search filters or P29.2.2 add RPC.

---

## 4. Onboarding flow and UI structure

### Placement

Keep current identity onboarding. Add intent as **Step 3**, after profile and first game profile exist.

Recommended route: continue `/onboarding/profile` as a second screen, or `/onboarding/intent`. Do not block profile creation on the new questions.

Order:

1. Account.
2. Player identity and BGMI profile.
3. Journey questions.
4. Player home.

Intent is optional for account usability. It is required only to personalize the dashboard. A player can skip and answer later.

### Question wording

**Question 1: What kind of player are you?**

- Competitive — I play scrims, tournaments, and competitive matches.
- Aspiring — I want to improve and find a path into competitive play.
- Casual — I play for fun and want friends or a community.

**Question 2: What's your current team situation?**

- Already have a team
- Looking for a team
- Playing solo

Helper copy must say these answers are preferences, not verification, rank, or team membership.

### Required versus optional

| Field | New player | Existing player |
|---|---|---|
| Handle, display name, BGMI IGN | Required to finish current onboarding | Already stored |
| Bio or avatar | Required later for completeness | Unchanged |
| Player kind | Optional skip | Optional, default unset |
| Team situation | Optional skip | Optional, default unset |
| Discoverability | Remains opt-in later | Unchanged |

Do not infer `has_team` from existing memberships. A player can belong to a team and still declare `looking`. Membership remains a separate fact.

### Returning users

- If a profile already exists, never force the two questions at login.
- If intent is unset, show a dismissible card on `/workspace/player`: “Tell FRAGIX how you play.”
- Completeness and discoverability prompts stay independent.
- Organiser-only accounts do not see player intent onboarding.

### Existing-player migration defaults

- Add nullable columns.
- Backfill nothing.
- Existing complete or incomplete profiles remain valid.
- Dashboard uses current generic links until the player answers.

### Later edits

Add an identity-studio section on `/settings/profile`:

- Title: “How you play”
- Same two questions
- Save through the dedicated writer
- No effect on discoverability, ownership review, or roster membership

### Incomplete onboarding

Keep current statuses: `not_started | incomplete | complete` for profile completeness.

Add a separate derived intent state: `unset | set`. Do not fold intent into D-G1-08.

A player with a profile and unset intent can still use teams, tools, and settings.

### Mobile-first UI

Reuse current onboarding structure: single column, `max-w-2xl`, 44px targets, visible labels, no placeholder-only fields.

Recommended structure:

1. Progress label: `Step 3 · How you play`
2. One question per card on small screens
3. Large radio options, not a dense dropdown
4. Primary action: Save and continue
5. Secondary action: Skip for now
6. Error state next to the unanswered required-if-submitted field
7. No horizontal scroll at 360–390px

Follow existing Competitive Arena styling and project tokens. Do not introduce a new visual system.

---

## 5. Team discovery and recruitment workflow

### Minimum viable architecture

**MVP A — discover and signal, no request yet**

1. Keep public team browse on `/teams`.
2. Add a recruiting filter to `search_teams`.
3. Keep public team pages free of member names.
4. If the signed-in player’s private `team_situation` is `looking`, player home recommends public recruiting teams.
5. Team settings keep the existing recruiting checkbox.

This reuses live team discovery and does not create membership.

**MVP B — request and captain review**

1. Signed-in player with a profile can request a public, active, recruiting team.
2. Request writes `team_membership_requests`, not roster membership.
3. Captain/owner reviews pending requests in team workspace.
4. Accept calls a captain-gated accept RPC that then grants membership through the existing add path or an equivalent captain-only grant.
5. Decline or player withdraw closes the request and grants nothing.

A player who already has a team can still request another team. The request does not change current memberships and does not grant roster, settings, or workspace access on the target team.

### Recommended accept path

Do not let the requester call `add_team_roster_member`.

Accept flow:

```text
player request RPC
  -> pending request row
captain review
  -> accept RPC checks is_team_captain
  -> add membership as active through existing captain grant
  -> mark request accepted
```

Reject / withdraw never writes `team_members`.

### Deferred

- Native chat
- Payments, contracts, tryout scheduling
- Tournament registration
- Recruitment marketplace / role posts
- Public looking-for-team player directory
- Captain invite workflow
- Leave / remove / appoint / transfer
- Notifications inbox
- Automatic matching or ranking

The leftover application form and recruitment-post schema can inform later UI. They are not a live backend.

---

## 6. Dashboard personalization rules

Intent changes recommended links and card order only. Every player keeps access to the same player routes.

| Intent | First recommendations | Still available |
|---|---|---|
| Competitive | Team workspace, tournaments, competitive tools | Players, teams, settings |
| Aspiring | Recruiting teams, player discovery, tools | Tournaments, own teams, settings |
| Casual | Teams as communities, player discovery, tools | Tournaments, settings |
| Unset | Current generic player home | All current links |

Team-situation modifiers:

| Team situation | Dashboard emphasis |
|---|---|
| Already have a team | Team workspace first |
| Looking for a team | Recruiting team browse first; later, request status |
| Playing solo | Create a team and browse teams |

Rules:

- Players can change intent later from settings or player home.
- Intent never hides organiser, admin, or privacy controls.
- Intent never grants captain rights, discoverability, or verified status.
- Completeness, discoverability, and ownership cards stay on player home for every intent.

---

## 7. Security and privacy analysis

### Preserve unchanged

- Public player directory still requires active, complete, discoverable, visible, and ownership-eligible players.
- Public handle lookup still requires discoverable + complete. It remains ownership-ungated, as today.
- Authenticated roster search remains active + discoverable + complete, public fields only.
- Roster listing remains member/owner gated and includes existing non-discoverable members.
- Captain/owner remain the only roster-add authorities.
- P29.2 ownership rate limits remain in the database.
- P29.2.2 `add_team_roster_member` remains the repaired captain grant path.
- No automatic membership from a team name or player preference.
- No verified status from self-declared competitive intent.
- Frozen public player projection stays 12 columns.

### New risks and required controls

| Risk | Control |
|---|---|
| Publishing intent turns preference into a public credential | Keep intent owner-private in the MVP. |
| Looking-player enumeration | Do not add a public looking-player search. |
| Request spam | Authenticated requester, one pending request per player/team, rate limit, recruiting/public/active team gate. |
| Request existence oracle | Missing, private, or non-recruiting teams return the same generic denial. |
| Pending requester reads roster | Request must not satisfy `is_team_active_member` or list RPCs. |
| Captain review leak | Review RPC captain/owner only. Return handle, display name, note. Never Player ID, evidence, or email. |
| Self-accept | Accept RPC uses `auth.uid()` and `is_team_captain`. |
| Note injection | Reuse existing 200-character note boundary; sanitize display. |
| Hidden team request | Requests allowed only for public active teams in the MVP. |
| Multi-team confusion | Request does not remove or alter existing memberships. |

### Residual current risks to keep in later phases

- Roster search is callable by any active authenticated user, not only captains.
- Captain add-by-UUID can attach a known non-discoverable player.
- These are existing contracts. P29.3 must not weaken them further.

---

## 8. Migration requirements

No migration is applied in this audit.

A later approved migration would need:

1. Nullable `player_kind` and `team_situation` on `player_profiles`, with CHECK constraints.
2. Dedicated writer RPC; no widening of generic profile UPDATE grants.
3. Optional `search_teams` recruiting filter. This changes an existing public RPC and needs its own review.
4. `team_membership_requests` table, RLS, and DEFINER RPCs for create, withdraw, list-own, list-for-captain, accept, decline.
5. Request rate-limit storage if abuse control is required at the database boundary.
6. No change to public player projection, roster search, add RPC, ownership limits, Storage policies, or feature flags unless separately approved.

Existing players remain valid with null intent. No backfill of `competitive` or `has_team`.

---

## 9. Phased implementation plan

| Phase | Scope | Out of scope |
|---|---|---|
| P29.3-B | Intent columns, writer, onboarding Step 3, settings edit, skip/return behavior | Team requests |
| P29.3-C | Player-home personalization from stored intent | Public intent badges |
| P29.3-D | Recruiting filter on team browse and player-home recommendations | Membership writes |
| P29.3-E | Membership request, captain review, accept through captain grant | Chat, marketplace, invites, leave/remove |

Each implementation phase needs its own migration review if schema or RPCs change. This audit does not authorize apply.

---

## 10. Acceptance criteria

### Audit complete when

- Current identity, onboarding, directory, and team paths are documented from source.
- Intent storage recommendation is explicit.
- Existing players are not forced through onboarding again.
- Recruitment MVP does not grant membership on request.
- Dashboard personalization is recommendation-only.
- Security invariants from P29.2 and P29.2.2 are preserved.
- Deferred work is named.

### Later implementation is acceptable only if

- New players can answer or skip the two questions after profile create.
- Existing players see a non-blocking prompt and can edit answers later.
- Intent defaults stay null.
- Public directory, handle lookup, and roster search filters remain unchanged.
- Looking status is not publicly enumerable.
- A join request creates no active membership.
- Captain accept is the only request path to membership.
- A player already on a team can request another team without losing current membership.
- Competitive / aspiring / casual change recommendations only.
- Typecheck, tests, lint, and build pass.
- No production migration is applied without separate approval.

---

## Final verdict

**CONDITIONAL PASS**

FRAGIX already has player identity, consent, public team discovery, recruiting flags, and captain-only roster add. It does not yet have player journey intent or a safe request-to-join path. The recommended MVP stores private intent on `player_profiles`, personalizes player home without changing access, reuses public recruiting teams, and later adds a request table whose accept path remains captain-authorized.

Stop after this audit. No implementation, migration, commit, push, or deployment.
