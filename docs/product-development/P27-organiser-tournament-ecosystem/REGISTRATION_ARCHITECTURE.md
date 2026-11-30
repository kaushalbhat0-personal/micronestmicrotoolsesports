# Registration Architecture

## 1. Current state (confirmed)

| Item | Status |
|---|---|
| Registration tables | **NOT IMPLEMENTED** |
| Participant / application tables | **NOT IMPLEMENTED** |
| Registration RPCs / actions | **NOT IMPLEMENTED** |
| Capacity / duplicate / waitlist | **NOT IMPLEMENTED** |
| Native register CTA | **NOT IMPLEMENTED** |
| External registration handoff | **IMPLEMENTED AND VERIFIED** |

Evidence:

- Domain: `src/features/tournaments/domain/registration.ts` — `REGISTRATION_METHODS = ["external"]`; reserved `"micronest"` never enabled.  
- Schema Zod: registration requires external HTTPS URL.  
- UI: `TournamentDetail` CTA “Register on the organizer's site” + `EXTERNAL_HANDOFF_NOTE`.  
- Production: no registration-related tables.

**Verdict:** Native player registration = **NOT IMPLEMENTED**. Native team registration = **NOT IMPLEMENTED**.

This is the central P27 gap. P27 is a product pivot from **discovery + external handoff** to **competition operating system with in-platform applications**.

---

## 2. Product conflict requiring approval

| Current product truth | P27 locked direction |
|---|---|
| Organisers publish external `registration_url` | No external registration channel |
| FRAGIX never collects registration data | FRAGIX stores and manages registrations |
| WhatsApp/forms outside platform | WhatsApp may only share FRAGIX URL |

**Decision needed before P27.1 schema:** deprecate external registration for new tournaments (recommended), or dual-mode with hard kill of external for FRAGIX-native events.

**Recommendation:**  
- New tournaments: `registration_method = 'fragix_native'` only.  
- Keep column `registration_url` nullable for historical/legacy listings only; reject URL on native publishes.  
- Public CTA becomes “Register on FRAGIX” → auth → application flow.

---

## 3. Recommended data model (proposed — not implemented)

Prefer the existing feature-first modular monolith: `src/features/tournament-registration/` (new) depending on organisers/tournaments/players/teams via public barrels / server services — not microservices.

### 3.1 Core tables (proposed)

#### `tournament_registrations` (application header)

| Column | Purpose |
|---|---|
| `id` uuid PK | Application id |
| `tournament_id` uuid FK | Target tournament |
| `mode` text | `individual` \| `team` |
| `status` text | lifecycle (see §5) |
| `submitted_by_user_id` uuid FK | Authenticated submitter |
| `player_user_id` uuid null | Set for individual mode |
| `team_id` uuid null | Set for team mode |
| `game_profile_id` uuid null | Individual game profile reference |
| `submitted_at` timestamptz null | Set on submit |
| `reviewed_at` / `reviewed_by` | Organiser decision metadata |
| `decision_reason` text null | Rejection/waitlist note (bounded) |
| `withdrawn_at` timestamptz null | |
| `created_at` / `updated_at` | |

Constraints (proposed):

- CHECK: individual ⇒ `player_user_id` NOT NULL AND `team_id` IS NULL  
- CHECK: team ⇒ `team_id` NOT NULL  
- UNIQUE partial: one active individual application per (`tournament_id`,`player_user_id`) where status not in withdrawn/rejected/cancelled  
- UNIQUE partial: one active team application per (`tournament_id`,`team_id`) similarly  

#### `tournament_registration_members` (roster snapshot)

For team mode (and optional individual = single row):

| Column | Purpose |
|---|---|
| `registration_id` uuid FK | Parent application |
| `user_id` uuid FK | FRAGIX player |
| `game_profile_id` uuid null | Snapshot pointer |
| `display_name_snapshot` text | Immutable at submit |
| `handle_snapshot` text | |
| `ign_snapshot` text null | Game IGN at submit |
| `role_snapshot` text null | Team/game role at submit |
| `is_submitter` boolean | |
| `created_at` | |

**Why snapshots:** live `team_members` can change after submission. Competition lineup must freeze at submit (or at approval — product choice). Recommendation: **freeze at submit**; organiser re-review required if captain requests roster amendment (future).

### 3.2 Tournament config extensions (proposed)

Add to `tournaments` (or companion `tournament_registration_settings`):

| Field | Purpose |
|---|---|
| `registration_method` | `fragix_native` (default for new) |
| `registration_opens_at` | Window start |
| `registration_closes_at` | Already exists |
| `capacity` int null | Max approved entries (teams or individuals per format) |
| `requires_organiser_approval` bool | default true for v1 |
| `allow_waitlist` bool | default false for v1 (KISS) |
| `min_roster` / `max_roster` | Prefer first-class ints over only eligibility jsonb |

Entry fees remain informational only (no payments — explicit non-goal).

---

## 4. Mode A — Individual registration

1. Visitor opens `/tournaments/[slug]`.  
2. CTA → require auth (`/login?next=...`).  
3. Gate: active `app_users`, completed profile fields required for competition (define checklist; discoverability consent **not** required).  
4. Select/confirm game profile for `tournament.game_key`.  
5. Submit application referencing `player_user_id` + `game_profile_id`.  
6. Status → `submitted` (or `approved` if auto-approve enabled later).  
7. Organiser reviews in workspace.

**Duplicate prevention:** unique active application per player/tournament; reject if player already on an active team application for same tournament.

---

## 5. Mode B — Team registration

1. Authenticated user must pass `is_team_captain(team_id)` **or** be `teams.owner_user_id` (existing helpers in `20261114000002_p14_team_members.sql`).  
2. Co-captain / ordinary members **cannot** submit (aligns with current team permission matrix).  
3. Team must match tournament `game_key` and eligibility (region/roster size).  
4. Snapshot active roster members into `tournament_registration_members`.  
5. Conflict checks: no member already in another active registration for the same tournament.

Existing team RPCs/helpers are **sufficient as authorization primitives** for “who may register a team,” but registration itself needs new RPCs (client DML on `team_members` is already denied).

---

## 6. Recommended lifecycle (smallest correct)

| Status | Meaning |
|---|---|
| `draft` | Optional local form state; **do not persist** unless needed for long forms — prefer client-only |
| `submitted` | Application received; awaiting organiser |
| `approved` | Accepted into competition |
| `rejected` | Declined with reason |
| `withdrawn` | Player/captain withdrew |
| `cancelled` | System/organiser void (tournament cancelled/unpublished policy) |

**Defer for v1:** `under_review`, `waitlisted`, check-in. Add waitlist only if capacity + product demand justify it.

### Edge-case behaviour (proposed)

| Event | Behaviour |
|---|---|
| Tournament unpublished | Block new submits; keep existing rows; organiser may cancel open apps |
| Registration not open / closed | Reject writes |
| Capacity full | Reject (or waitlist if enabled) |
| Duplicate submit | Idempotent reject with stable error |
| Roster changed after submit | Snapshot unchanged; amendment is explicit future flow |
| Captain changed | Only current captain/owner may withdraw/amend |
| Player disabled/suspended | Block new; flag existing for organiser |
| Organiser rejection | Status rejected + reason; audit row |
| Tournament cancelled | Bulk cancel remaining non-terminal apps + notify (notification approach TBD) |
| Player withdrawal | Allowed until approved cutoff policy (recommend: until event start or until approved — **needs decision**) |

### Audit trail

Append-only `tournament_registration_events` (or reuse `admin_audit_logs` pattern carefully): submit, approve, reject, withdraw, cancel. Organiser-visible subset only; no private BGMI IDs in audit projections.

---

## 7. Concurrency / capacity / idempotency

- Prefer **SECURITY DEFINER RPC** `submit_tournament_registration(...)` with:  
  - `auth.uid()` as sole identity source  
  - row lock / transactional capacity count of `approved` (+ optionally `submitted`)  
  - unique constraints as last line of defense  
- Idempotency key: `(tournament_id, mode, player_user_id|team_id)` + optional client `Idempotency-Key` for retries  
- Never trust client-supplied organiser/player/team IDs without membership/ownership checks

---

## 8. Trade-offs considered

| Option | Pros | Cons | Decision |
|---|---|---|---|
| A. Single `tournament_registrations` + member snapshot | One workflow, clear audit | Slightly wider table | **Recommended** |
| B. Separate individual/team tables | Narrower rows | Duplicated lifecycle/RLS | Reject for v1 |
| C. Reuse external URL + spreadsheet sync | Fast ops | Violates P27 principle | **Reject** |
| D. Auto-approve all | Simpler | Weak organiser control / abuse | Optional later flag; default review |

---

## 9. What organisers may see after application

**Allowed (minimized):** handle, display name, team name/slug, submitted roster snapshots (IGN if competition-necessary), application status/timestamps, game key, region.

**Never expose via registration UI:** verification evidence, reviewer notes, private BGMI ownership case data, emails/phones, other teams’ private rosters, raw analytics event streams.

Competition-necessary `game_user_id` (BGMI Player ID) disclosure requires an **explicit separate decision** — default recommendation: show only to organiser members of that tournament after `submitted`, never publicly, never in analytics.
