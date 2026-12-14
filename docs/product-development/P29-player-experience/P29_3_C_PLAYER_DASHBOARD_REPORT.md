# P29.3-C — Intent-Aware Player Dashboard Report

**Date:** 2026-12-14  
**Mode:** Local implementation only. No migration, commit, push, or deploy.  
**Repository:** `kaushalbhat0-personal/micronestmicrotoolsesports`  
**Branch:** `feat/organiser-verification-discord`  
**HEAD:** `d229155e351d983a22a9d75cbcb8627155d1e3aa`  
**Supabase project:** `knniommcyyhbyiwljisk`  
**Depends on:** P29.3-B migration `20261214000001` (already applied)

Personal identifiers, credentials, tokens, and private evidence are omitted.

---

## Verdict

**PASS**

`/workspace/player` personalizes recommendation order and copy from private `player_kind` / `team_situation` via the owner `getOwnProfile` path. Unset intent keeps the prior generic dashboard. Real directory/workspace/catalogue data only; no fake records; no permission grants; no membership or public-projection changes. Unit suite, typecheck, lint, and production build passed.

---

## 1. Audit — prior dashboard

| Area | Source before P29.3-C |
|---|---|
| Identity | `getOwnProfile` (handle, display name) |
| Intent prompt / badge | P29.3-B localStorage prompt + set badge |
| Completeness / discoverability | `getProfileCompleteness`, `is_discoverable` |
| BGMI / ownership | `getOwnGameProfiles`, `getMyBgmiOwnershipCaseStatus` |
| Teams | `listManagedTeams` (count link only) |
| Navigation | Static links: settings, teams, tournaments, tools, players |
| Organiser-only | Redirect to `/workspace/organizer` |
| Missing profile | Onboarding or teams redirect |

No recruiting slice, tournament cards, or player discovery samples were shown.

---

## 2. Private intent retrieval

| Rule | Implementation |
|---|---|
| Owner path only | `getOwnProfile(client)` — session `auth.getUser()`, no target user id |
| No public RPC | Intent never read via `search_player_directory` / `get_player_by_handle` |
| Null-safe | `shouldPersonalizeDashboard` / `intentIsUnset`; null fields do not invent membership |
| Auth authoritative | Existing capability redirects unchanged |

---

## 3. Recommendation rules

Pure ordering: `src/features/player-profile/domain/dashboard-sections.ts`

| Intent | Priority emphasis |
|---|---|
| Competitive | My teams → tournaments → tools → players → recruiting → readiness |
| Aspiring | Recruiting → players → tournaments → my teams → tools → readiness |
| Casual | Players → recruiting/public teams → tools → my teams → tournaments → readiness |
| `has_team` + real membership | Boost **My teams** to front |
| `looking` | Boost **Recruiting teams** (my teams stays ahead if membership exists) |
| `solo` | Boost **Discover players** |
| Both NULL | **Generic dashboard** (pre-P29.3-C layout + IntentPrompt) |

Intent never grants workspace access, discoverability, or verification.

---

## 4. Data sources (real only)

| Section | Source | Empty / error |
|---|---|---|
| My teams | `listManagedTeams` | Link to `/workspace/teams` |
| Published tournaments | `searchTournaments` (limit 6, show 4) | Link to `/tournaments` |
| Recruiting teams | `searchTeams` then filter `recruiting === true` | Link to `/teams` |
| Discover players | `searchDirectory` | Link to `/players` |
| Competitive tools | `TOOL_REGISTRY` (static catalogue) | Link to `/tools` |
| Profile readiness | Completeness + discoverability + ownership labels | Settings / public profile |

Failed fetches set section `error` state with retry destinations — no fabricated counts.

---

## 5. UX

- Personalized layout: Competitive Arena tokens (`bg-arena-950`, panels, focus rings).
- Generic layout preserved when intent unset.
- “All player destinations” keeps every prior route available.
- Mobile-first; `overflow-x-clip`; 44px targets; no internal enum labels in copy.

---

## 6. Screenshots

| Viewport | File |
|---|---|
| Desktop 1440 | `evidence/p29.3-c/dashboard-desktop-1440.png` |
| Tablet 768 | `evidence/p29.3-c/dashboard-tablet-768.png` |
| Mobile 390 | `evidence/p29.3-c/dashboard-mobile-390.png` |
| Fixture | `evidence/p29.3-c/dashboard-ui-fixture.html` |

Screenshots use a Competitive Arena fixture mirroring shipped hierarchy (competitive + has_team emphasis). Authenticated live captures were not taken in this phase.

---

## 7. Tests and build

| Gate | Result |
|---|---|
| `dashboard-sections.test.ts` (ordering + copy) | Pass |
| Full unit suite | **166 files / 1404 tests passed** |
| `tsc --noEmit` | Pass |
| `npm run lint` | Pass (0 errors) |
| `npm run build` | Pass |

Combinations covered in unit tests: unset, competitive+has_team, aspiring+looking, casual+solo, looking with/without membership. Organiser-only / missing profile remain redirect gates on the page. Suspended accounts continue to fail closed via existing profile/capability paths.

---

## 8. Privacy / safety verification

| Check | Result |
|---|---|
| Intent not in public projections | Unchanged |
| P29.3-B writer untouched | Pass |
| P29.1 / P29.2 / P29.2.2 untouched | Pass |
| No join/invite/membership mutations | Pass |
| No migration / deploy / commit | Pass |
| Dirty tree preserved | Pass |

---

## 9. Limitations

- Recruiting filter is client-side over public `searchTeams` results (RPC has no dedicated recruiting param).
- Personalized live UI requires a signed-in player with intent set; evidence screenshots are fixtures.
- Dashboard personalization does not yet use region/role matching beyond existing directory defaults (`bgmi`).
- App deploy still requires separate authorization.

---

## 10. Key files

| Path | Role |
|---|---|
| `src/features/player-profile/domain/dashboard-sections.ts` | Ordering + intro copy |
| `src/features/player-profile/tests/dashboard-sections.test.ts` | Unit coverage |
| `src/app/workspace/player/page.tsx` | Orchestration |
| `src/app/workspace/player/_components/dashboard-cards.tsx` | Section cards |
| `src/app/workspace/player/_components/intent-prompt.tsx` | Badge theme for arena |
