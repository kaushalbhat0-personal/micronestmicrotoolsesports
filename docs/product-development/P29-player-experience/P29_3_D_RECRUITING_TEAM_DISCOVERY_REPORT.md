# P29.3-D — Recruiting Team Discovery Report

**Date:** 2026-12-14  
**Mode:** Local implementation + **production migration applied**. No commit, push, or app deploy.  
**Repository:** `kaushalbhat0-personal/micronestmicrotoolsesports`  
**Branch:** `feat/organiser-verification-discord`  
**HEAD:** `d229155e351d983a22a9d75cbcb8627155d1e3aa`  
**Supabase project:** `knniommcyyhbyiwljisk`  
**Remote migration head:** `20261214000002`  
**Migration file:** `supabase/migrations/20261214000002_p29_3_d_search_teams_recruiting_filter.sql`

Personal identifiers, credentials, tokens, and private evidence are omitted.

---

## Verdict

**CONDITIONAL PASS**

Production database now exposes optional `p_recruiting` on `search_teams`. Live SQL verification (rolled-back fixtures) confirms recruiting filter, public/active predicates, pagination, and privacy projection. Application code for `/teams?recruiting=1` and dashboard CTAs exists locally but **was not deployed**. Production currently has **zero** real teams, so live directory emptiness is expected until real public teams exist.

---

## 1. Existing discovery architecture

| Piece | Behavior |
|---|---|
| `search_teams` (prod now) | Public + `lifecycle_status = active`; game/region/query; optional `p_recruiting`; recruiting flag in projection |
| `get_team_by_slug` | Unchanged public detail |
| `/teams` (local app) | URL filters including `recruiting=1` |
| Cards | Self-reported levels, honest recruiting copy, member count |
| P29.3-C dashboard | Intent-aware recruiting emphasis + `/teams?recruiting=1` |

---

## 2. Migration checksum and apply

| Field | Value |
|---|---|
| File | `supabase/migrations/20261214000002_p29_3_d_search_teams_recruiting_filter.sql` |
| Full SHA-256 | `EC0965818B473EA7C9ADA42F52D974FEAFA1BB37D745F42C4C80F0DA5B155B5A` |
| Local vs report match | **Yes** |
| Note on filename | Brief abbreviated name `…_recruiting_filter.sql`; reviewed artifact is `…_search_teams_recruiting_filter.sql` (same version `20261214000002`) |
| Preflight remote head | `20261214000001` |
| Dry-run pending | Exactly `20261214000002_p29_3_d_search_teams_recruiting_filter.sql` |
| Apply command | `npx supabase db push --linked --yes` |
| Apply result | **Applied successfully** |
| Post-apply `schema_migrations` | `20261214000001`, `20261214000002` |
| Remote head now | `20261214000002` |
| Change | 5-arg → 6-arg `search_teams` with `p_recruiting boolean default null` |
| Predicate | `p_recruiting is null or t.recruiting = p_recruiting` |
| Privacy | Still `is_public` + `lifecycle_status = 'active'` only; same columns |
| Security | `SECURITY DEFINER`, `search_path = ''` |
| Grants | `EXECUTE` to `anon` + `authenticated` (public revoked) |

CLI note: Docker Desktop missing caused a non-fatal “failed to cache migrations catalog” warning after apply; migration itself finished.

---

## 3. Query / URL contract

| Param | Meaning |
|---|---|
| (absent) | Default directory — all public active teams |
| `recruiting=1` | Recruiting-only (`p_recruiting = true`) |
| Other `recruiting` values | Dropped fail-safe into invalid filters |

Shareable example: `/teams?game=bgmi&recruiting=1&page=2`

---

## 4. Production live search verification

No real public teams exist in production (`count(*) = 0`). Verification used a **single transactional script** that inserted temporary rows, asserted RPC behavior, then **ROLLBACK**. Post-check: `teams where slug like 'p293d-%'` = **0**.

Evidence: `evidence/p29.3-d/prod-verify-search-teams.sql`

| Check | Result |
|---|---|
| Default search (query `p293d`) | Public active only: `pub-rec`, `pub-idle`, `pub-asia` — **excludes** private + archived |
| Recruiting filter `true` | Only `pub-rec`, `pub-asia` |
| Recruiting filter `false` | Only `pub-idle` |
| Game filter `bgmi` | All three public active fixtures |
| Unknown game `valorant` | 0 rows |
| Region `asia` + recruiting | Only `pub-asia` |
| Pagination limit 2 / offset 2 | Counts 2 then 1; combined covers all 3 public actives |
| Result columns | `id, slug, name, game_key, region_code, current_level, target_level, recruiting, member_count` |
| Intent keys absent | **true** |
| Member names / owner ids absent | **true** |
| `get_team_by_slug` public | Returns team; recruiting preserved |
| `get_team_by_slug` private / archived | **0** rows |

Anon PostgREST after apply:

| Call | Result |
|---|---|
| `search_teams` without `p_recruiting` | OK (0 rows — empty production) |
| `search_teams` with `p_recruiting: true` | OK (schema accepts arg) |
| `get_team_by_slug` missing slug | OK empty |

---

## 5. Recruiting cards / empty states (local app)

Cards show name, initial mark, game, region, self-reported levels, recruiting status, active member count, link to `/teams/[slug]`.

Copy when recruiting:

> Recruiting — this team has indicated it is open to new players. Membership is not automatic.

Empty recruiting directory returns dedicated copy + link to full `/teams`.

---

## 6. Dashboard integration (local)

| Intent | Recruiting emphasis |
|---|---|
| Aspiring + Looking | Recruiting first |
| Competitive + Looking | Recruiting first |
| Competitive/Aspiring + Solo | Discover players, then recruiting |
| Casual | Social discovery first |
| Unset | Generic dashboard |

Player intent remains private and is not an authorization boundary.

---

## 7. Screenshots

| Viewport | File |
|---|---|
| 1440 desktop | `evidence/p29.3-d/recruiting-desktop-1440.png` |
| 768 tablet | `evidence/p29.3-d/recruiting-tablet-768.png` |
| 390 mobile | `evidence/p29.3-d/recruiting-mobile-390.png` |
| 360 narrow | `evidence/p29.3-d/recruiting-mobile-360.png` |

---

## 8. Security and privacy verification

| Check | Result |
|---|---|
| Public-only teams | Pass (SQL + live verify) |
| Recruiting filter does not reveal private teams | Pass |
| `recruiting=false` discoverable without filter | Pass |
| Player intent not in team RPCs | Pass |
| Public player projection unchanged | Pass (no migration touch) |
| Roster privacy / membership mutations | Untouched |
| Owner/captain auth | Untouched |
| P29.1 / P29.2 / P29.2.2 / P29.3-B | Untouched; focused regression green |

---

## 9. Regression

| Gate | Result |
|---|---|
| Focused teams + P29 security tests | **93 passed** |
| Full unit suite | **166 files / 1410 tests passed** (110 integration skipped) |
| Typecheck (`tsc --noEmit` + build TS) | Pass |
| Lint | **0 errors**; warnings only in docs evidence scripts (including pre-existing P17/P18) |
| Production build | Pass |

---

## 10. Production rollout dependencies (remaining)

1. ~~Apply `20261214000002`~~ **Done** on `knniommcyyhbyiwljisk`.
2. Explicit authorization to **deploy the application** (out of scope here) so `/teams?recruiting=1` UI ships.
3. Smoke after deploy once real public teams exist: default `/teams` unchanged; recruiting filter exclusive; private/inactive absent.

---

## 11. Limitations

- App not deployed — production UI may not yet expose the recruiting filter.
- Production team table is empty — no durable real-team directory samples.
- Verification fixtures were transactional only; no production team rows retained.
- No team logo column — initial-letter mark only.
- No join requests, invitations, or public looking-for-team player directory (by design).

---

## 12. Key files

| Path | Role |
|---|---|
| `supabase/migrations/20261214000002_p29_3_d_search_teams_recruiting_filter.sql` | Applied RPC |
| `src/app/teams/_lib/query.ts` | URL `recruiting=1` |
| `src/app/teams/_components/team-filters.tsx` | Filter UI |
| `src/app/teams/_components/team-card.tsx` | Recruiting copy |
| `src/app/teams/_components/team-results.tsx` | Empty states |
| `src/features/teams/schemas/directory.ts` | Zod search input |
| `src/features/teams/server/team-directory-reader.ts` | Forwards `p_recruiting` |
| `src/features/player-profile/domain/dashboard-sections.ts` | Ordering |
| `src/app/workspace/player/*` | Dashboard CTAs + loader |
| `evidence/p29.3-d/prod-verify-search-teams.sql` | Rolled-back prod verify |
