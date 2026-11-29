# P25 — Data dictionary

All privileged reads: `requireSuperAdmin` → `createAdminClient()`. Private BGMI IDs are used only server-side for eligibility matching and never returned in the report payload.

## Window semantics

| Param | Meaning |
|-------|---------|
| `window=7\|30\|90` | Rolling window: `created_at >= now_utc - N days` for **new-in-window** metrics only |
| `window=all` | No lower bound (windowed metrics equal cumulative) |
| Invalid values | Treated as `30` |

Cumulative totals never inherit the window filter.

## Overview

| Metric | Formula / definition | Source |
|--------|----------------------|--------|
| Player profiles | `count(*)` | `player_profiles` |
| New profiles (window) | `created_at >= window_start` | `player_profiles.created_at` |
| Complete profiles | D-G1-08 complete count; rate ÷ total profiles | profiles + `player_game_profiles` |
| Discovery opt-in | `is_discoverable=true`; rate ÷ total profiles | `player_profiles` |
| Approved ownership | `status='approved'` | `player_bgmi_ownership_cases` |
| Registry-eligible discoverable | consent ∧ complete ∧ C1A ID match | profiles + BGMI game profiles + approved cases |
| Pending ownership | `status='pending_review'` | cases |
| Active teams | `lifecycle_status='active'` | `teams` |
| Tournaments | all rows | `tournaments` |
| New tournaments (window) | `created_at >= window_start` | `tournaments` |
| Organisers | all rows | `organizers` |

## Funnel stages

1. Registered accounts — `app_users`
2. Player profiles created — `player_profiles`
3. Profiles completed — D-G1-08
4. BGMI Player ID added — BGMI rows with non-empty private ID (count only)
5. Ownership submitted — `submitted_at IS NOT NULL`
6. Ownership approved — `status='approved'`
7. Discoverable & registry-eligible — C1A gate mirror

Conversion = current ÷ previous measurable stage. Zero denominators → `null` (shown as —).

## Discovery

| Metric | Definition |
|--------|------------|
| Opted in / not opted in | `is_discoverable` true/false |
| Opted in, not eligible | opted in but fails completeness and/or C1A match |
| Eligible discoverable | would pass `search_player_directory` ownership gate |
| ID mismatch | `status='id_mismatch'` |

Consent is never cleared by these metrics.

## Verification

Pending / approved / rejected / withdrawn / id_mismatch status counts.

Oldest pending age: days since earliest pending `submitted_at`.

Avg review hours: mean `(decided_at - submitted_at)` for approved/rejected with both timestamps.

## Teams & tournaments

| Metric | Definition |
|--------|------------|
| Teams with active members | distinct `team_members.team_id` where `membership_status='active'` |
| Active teams without members | active teams − teams with active members |
| Upcoming published | `lifecycle='published' AND starts_at > now` |
| Organisers with tournaments | distinct non-null `tournaments.organizer_id` |
| By lifecycle | counts of tournament lifecycle values |

No roster member identities are exposed.

## Unavailable (honest)

- Active users / DAU / WAU — no activity event store
- Page views / engagement — not collected
- Tournament participation/completion — not stored

## Limits

Profile / membership / tournament scan paths are bounded at 5000 rows. Over limit → metric `Unavailable` (aggregate RPC would be required; not authorized in P25).
