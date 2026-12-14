# P29.2 — Player Privacy & Authorization Hardening

**Date:** 2026-12-07  
**Mode:** Controlled production migration review and apply. No commit, push, Vercel deploy, environment-variable change, or feature-flag change.  
**Repository:** `kaushalbhat0-personal/micronestmicrotoolsesports`  
**Branch:** `feat/organiser-verification-discord`  
**HEAD:** `d229155e351d983a22a9d75cbcb8627155d1e3aa`  
**Supabase project ref:** `knniommcyyhbyiwljisk`  
**Stack:** Next.js 16.4.6, React 19.3.1, TypeScript strict, Supabase SSR.

Personal identifiers, credentials, tokens, cookies, and private evidence are omitted. Authorized P28 test accounts were used only for disposable live checks. Real player and organiser accounts were not mutated. P29.1 recovery files were left unchanged.

---

## 1. Migration filename and version

| Item | Value |
|---|---|
| Filename | `supabase/migrations/20261207000001_p29_2_privacy_authorization.sql` |
| Version | `20261207000001` |
| SHA-256 | `1B261865BB8733656EAEBBAC86E8E439E6697E1A1505F3D1B1A6F7093DB6C925` |
| Size | 16142 bytes |

The file was identified by matching its SQL to the P29.2 implementation and the pre-apply report, not by filename alone.

It replaces:

- `search_fragix_players_for_roster` — active requester; target active, discoverable, and complete; LIKE wildcards escaped; public fields only.
- `assert_bgmi_ownership_rate_limit` — ignores caller limit/window; existing thresholds; `pg_advisory_xact_lock`.
- Trigger functions and BEFORE INSERT triggers on ownership cases (`create_case`) and evidence (`upload`).
- `submit_player_bgmi_ownership_case` and `withdraw_player_bgmi_ownership_case` — call the limiter after eligibility.
- `create_own_organizer` — session identity from `auth.uid()`; player-only accounts without organiser membership are denied.

`list_team_roster_public` is unchanged. No table drops, no data rewrite, no RLS widening, no public-projection change, no tournament-moderation or organiser-verification change.

---

## 2. Repository branch and HEAD

| Item | Value |
|---|---|
| Branch | `feat/organiser-verification-discord` |
| HEAD | `d229155e351d983a22a9d75cbcb8627155d1e3aa` |
| Worktree | Dirty. Existing P29.1 recovery, P29.2 implementation, P28 release documentation, and unrelated user changes were preserved. |

No stash, reset, clean, checkout, amend, or discard was performed. No commit or push was made.

---

## 3. Exact Supabase project ref

Linked project file `supabase/.temp/project-ref` resolved to `knniommcyyhbyiwljisk`.

CLI operations used `--linked` only. Live smoke requests targeted `knniommcyyhbyiwljisk.supabase.co`. The sibling LMS project was not accessed. Process env `SUPABASE_PROJECT_REF` differs from the linked ref and was not used for apply or verification. Access tokens and service-role keys were not printed.

---

## 4. Pre-apply migration history

`npx supabase migration list --linked` before apply:

- Every local version through `20261201000001` was present on remote.
- `20261207000001` was present locally and absent remotely.
- No other pending local migration existed.

Read-only `supabase_migrations.schema_migrations` confirmed the then-latest remote version was `20261201000001`.

Dry run:

```text
Would push these migrations:
 • 20261207000001_p29_2_privacy_authorization.sql
```

The migration had not been applied remotely before this operation.

---

## 5. Preflight findings

No stop condition was triggered.

**Linked project.** Exact match: `knniommcyyhbyiwljisk`.

**Migration identity.** Local SQL implements the three P29.2 findings:

1. Roster search filters active, complete, discoverable players at the RPC/database boundary.
2. Ownership rate limiting is enforced in the database, including concurrent requests, using the existing thresholds.
3. Player-only accounts cannot create organisers through `create_own_organizer`.

The migration contains only those replacements plus the expected grants, revokes, and triggers.

**Production assumptions before apply.** Live definitions matched the expected P22 / P15 / P27.1 source:

| Function | Pre-apply state |
|---|---|
| `search_fragix_players_for_roster` | Authenticated; active target only. No discoverability or completeness filter. Unescaped LIKE. `search_path=""`. |
| `assert_bgmi_ownership_rate_limit` | Trusted caller `p_limit` / `p_window_seconds`. No advisory lock. `search_path=public`. |
| `submit_player_bgmi_ownership_case` | Did not call the limiter. |
| `withdraw_player_bgmi_ownership_case` | Did not call the limiter. |
| `create_own_organizer` | Session-derived identity. No player-profile isolation check. |
| `list_team_roster_public` | Member/owner gated. MD5 `c870ff2344d72da29b9c4894365768af`. |

Pre-apply limiter trigger names were absent, which matches the later `DROP TRIGGER IF EXISTS` notices.

Execute grants already limited the affected RPCs to `authenticated` / `postgres` / `service_role`. Rate-event table ACL was `postgres` + `service_role` only. Cases and evidence still have broader authenticated table grants than the original migration comments; RLS remained owner-scoped. That grant width is pre-existing and was not treated as a P29.2 widening.

**Security review before apply.**

- Roster search: hosted player search of a non-discoverable own handle previously returned a row. Direct RPC enumeration was possible until this apply.
- Ownership limiter: hosted inflated-argument call previously succeeded. Direct PostgREST could bypass or inflate the app-only path.
- Organiser create: player-only sessions could reach create UX locally; the hosted RPC had no player-profile deny.

**Data safety.** The migration replaces functions and adds insert triggers. It does not delete, rewrite, or bulk-update user rows.

**CLI auth.** Linked CLI login role authenticated. `SUPABASE_ACCESS_TOKEN` was unset in the process environment; apply used the existing CLI session without exposing secrets.

---

## 6. Exact migration application result

Command:

```text
npx supabase db push --linked --yes
```

CLI result:

```text
Applying migration 20261207000001_p29_2_privacy_authorization.sql...
NOTICE (00000): trigger "trg_bgmi_ownership_rate_limit_create_case" for relation "public.player_bgmi_ownership_cases" does not exist, skipping
NOTICE (00000): trigger "trg_bgmi_ownership_rate_limit_upload" for relation "public.player_bgmi_ownership_evidence" does not exist, skipping
Finished supabase db push.
```

Applied version: `20261207000001`.

The DROP TRIGGER notices were expected on first apply. The CLI also warned that it could not cache the migrations catalog because the local Docker engine pipe is absent. Apply itself finished. No other migration was applied. No reset, repair, seed, or data-cleanup command was run.

Post-apply `npx supabase migration list --linked` recorded local and remote `20261207000001`. Read-only history also lists version `20261207000001`.

---

## 7. Post-apply function / grant / RLS verification

### Functions

Post-apply `pg_get_functiondef` matched the migration SQL.

| Function | Result |
|---|---|
| `search_fragix_players_for_roster` | SECURITY DEFINER, `search_path=""`, requester active, target `is_discoverable = true` and `player_profile_is_complete`, LIKE escape, fields `user_id` / `handle` / `display_name`. MD5 `019486b72bae8ab1795771ca2493615d`. |
| `assert_bgmi_ownership_rate_limit` | SECURITY DEFINER, `search_path=""`, fixed thresholds, advisory lock, then count/insert. Caller limit/window ignored. MD5 `cd23f059418b35642d84a42217c64418`. |
| `tg_bgmi_ownership_rate_limit_create_case` | SECURITY DEFINER, `search_path=""`, calls limiter. |
| `tg_bgmi_ownership_rate_limit_upload` | SECURITY DEFINER, `search_path=""`, calls limiter. |
| `submit_player_bgmi_ownership_case` | Calls limiter after eligibility. `search_path=public`, matching the replacement body. |
| `withdraw_player_bgmi_ownership_case` | Calls limiter after eligibility. Already-withdrawn path returns before the limiter. |
| `create_own_organizer` | SECURITY DEFINER, `search_path=""`, identity from `auth.uid()`, player-only deny. MD5 `c1340a79ca95e5168a7536745972a51a`. |
| `list_team_roster_public` | Unchanged. MD5 `c870ff2344d72da29b9c4894365768af`. |

### Grants and revokes

| Object | Execute / table ACL |
|---|---|
| `search_fragix_players_for_roster` | `authenticated`, `postgres`, `service_role`. No `anon`. |
| `assert_bgmi_ownership_rate_limit` | `authenticated`, `postgres`, `service_role`. No `anon`. |
| `create_own_organizer` | `authenticated`, `postgres`, `service_role`. No `anon`. |
| `submit_player_bgmi_ownership_case` | `authenticated`, `postgres`, `service_role`. |
| `withdraw_player_bgmi_ownership_case` | `authenticated`, `postgres`, `service_role`. |
| `list_team_roster_public` | `authenticated`, `postgres`, `service_role`. |
| Trigger functions | `postgres`, `service_role` only. |
| `player_bgmi_ownership_rate_events` | `{postgres=arwdDxtm/postgres,service_role=arwdDxtm/postgres}`. No client grants. |

### Triggers

| Trigger | Table | Event |
|---|---|---|
| `trg_bgmi_ownership_rate_limit_create_case` | `player_bgmi_ownership_cases` | BEFORE INSERT |
| `trg_bgmi_ownership_rate_limit_upload` | `player_bgmi_ownership_evidence` | BEFORE INSERT |

Existing ownership guard / updated-at / evidence-count / evidence-guard triggers remain.

### RLS

RLS remains enabled on the inspected tables. Policy names match the pre-apply catalog:

- `organizer_members self select`
- `player_bgmi_ownership_cases_owner_insert`
- `player_bgmi_ownership_cases_owner_select` — owner or `is_super_admin()`
- `player_bgmi_ownership_evidence_owner_delete`
- `player_bgmi_ownership_evidence_owner_insert`
- `player_bgmi_ownership_evidence_owner_select` — owner or `is_super_admin()`
- `player_profiles owner delete` / `insert` / `select` / `update`

`player_profiles` SELECT remains owner-only. Rate-event rows remain unreadable to clients. The migration did not add, drop, or rewrite policies.

Table grants on cases/evidence remain the pre-existing authenticated grant width. RLS still scopes rows. This apply did not weaken those grants.

---

## 8. Production smoke-test results

Live probes used the authorized P28 test accounts against `knniommcyyhbyiwljisk`. Handles, emails, tokens, and user ids are omitted. No ownership evidence was submitted. No moderation decision was written. No organiser row was created.

### PASS

| Check | Result |
|---|---|
| Anonymous `search_fragix_players_for_roster` | Denied. Permission denied for function. |
| Anonymous `create_own_organizer` | Denied. Permission denied for function. |
| Anonymous rate-event SELECT | Denied. |
| Anonymous `search_player_directory` | HTTP 200, 0 rows. Public directory privacy unchanged. |
| Authenticated player rate-event SELECT | HTTP 403, permission denied for table. |
| Player search of own non-discoverable handle | HTTP 200, 0 rows. Pre-apply this returned 1 row. |
| Player search with LIKE wildcard `%%` | HTTP 200, 0 rows. Wildcards no longer enumerate. |
| Player search of a live discoverable complete handle | HTTP 200, 1 row, queried handle present, keys `display_name`, `handle`, `user_id` only. No private fields. |
| Player search of a live complete non-discoverable handle | HTTP 200, 0 rows. |
| Direct PostgREST roster search after apply | Same RPC path as the UI. Filtering is in the DEFINER function. |
| Invalid limiter event type with inflated caller arguments | HTTP 400, `invalid event type`. No quota write. |
| Player-only `create_own_organizer` | HTTP 403, `not authorized`. Deny-probe slug count remained 0. |
| Player `is_super_admin` | `false`. Organiser memberships `0`. |
| Organiser session memberships | `1`. `is_super_admin` `false`. |
| Super Admin `is_super_admin` | `true`. Control Center gate remains separate. |
| Eligible search-target population | 2 active discoverable complete players exist. |
| Hidden complete non-discoverable population | 4 such profiles exist and are no longer enumerable by handle search. |

### FAIL

None.

### NOT TESTED

| Check | Reason |
|---|---|
| Incomplete-player live search | No disposable incomplete fixture was created on production. Function body requires `player_profile_is_complete`. |
| Inactive-player live search | No disposable inactive fixture was created. Function body requires `app_users.status = 'active'`. |
| Live `list_team_roster_public` as an existing member | Function definition and grants are unchanged. A live member-roster read was not executed in this apply phase. |
| Inflated limiter arguments against a valid event type | Definition ignores caller thresholds. A live valid-event call would write a rate-event row for the test player and was not repeated after apply. |
| Concurrent limiter race | Requires overlapping transactions. Local Postgres/Docker was unavailable. Advisory lock is present in the live definition. |
| Ownership create/upload/submit/withdraw live writes | Would mutate ownership state. Triggers and RPC limiter calls are present in production. |
| Signed-URL limiter live path | Remains application-enforced. No Storage signed URL was minted. |
| Organiser-member successful `create_own_organizer` | Would create a real organiser. Existing organiser membership and Super Admin flags were confirmed instead. |
| Deployed-app player create UX | App isolation is in local source. Production Vercel was not deployed in this phase. |
| Super Admin organiser-create path | Super Admin remains a separate Control Center gate. No Super Admin create RPC was invoked. |

---

## 9. Local regression results

Run after the production apply.

| Check | Result |
|---|---|
| `npm run typecheck` | PASS |
| `npm test` | PASS — 162 files, 1378 tests |
| `npm run lint` | PASS — 0 errors, 66 pre-existing warnings in older evidence scripts |
| `npm run build` | PASS — compiled, TypeScript finished, 20 static pages generated. Recovery routes remain: `/forgot-password`, `/reset-password`, `/auth/callback`. |

The 1,378-test P29.2 baseline held. No unrelated code was changed to silence warnings.

---

## 10. Remaining risks and limitations

1. **Local app isolation is not yet on production.** `/onboarding/organiser`, `/workspace/organizer`, and nested tournament create links still depend on a later authorized deploy. Direct `create_own_organizer` is already denied for player-only accounts in the hosted database.
2. **Search still returns `user_id`.** That field is required by the current captain-add flow. After apply, only discoverable complete active players are enumerable.
3. **Captain add-by-UUID remains unilateral.** A captain who already knows a user id can still add a non-discoverable player. That is roster mutation, not search enumeration.
4. **Signed URL rate limit remains application-enforced.** Storage signed URL minting has no insert trigger.
5. **Authenticated callers can still invoke the limiter RPC** and consume their own quota. Caller thresholds are ignored. Rate-event rows stay unreadable.
6. **One pre-apply limiter probe wrote a rate-event row** for the authorized player test account while reproducing the original hosted bypass. No profile, evidence, organiser, or tournament row was changed.
7. **Concurrent limiter races were not executed live.** The advisory lock is present in the applied function.
8. **Incomplete and inactive live fixtures were not created.** Those filters are present in the applied search function.
9. **Organiser-member create success was not live-tested** because it would create an organiser row.
10. **P29.0 H1 tournament PostgREST write bypass** and **H4 public avatar readability** remain outside this phase.
11. **Local Docker/Supabase was unavailable**, so the live integration file `src/features/teams/tests/p29-2-privacy.integration.test.ts` stayed skipped.
12. **Cases/evidence authenticated table grants remain broader than the original comments.** RLS is still owner-scoped. This width existed before P29.2.

Feature flags were not changed: `ORGANIZER_WRITES_ENABLED=false`, `TOURNAMENT_WRITES_ENABLED=false`, `TOURNAMENT_MODERATED_PUBLISHING_ENABLED=true`, `MODERATION_WRITES_ENABLED=false`.

---

## 11. Final verdict

**CONDITIONAL PASS**

The P29.2 migration `20261207000001` was applied to `knniommcyyhbyiwljisk` and no other migration was applied. Post-apply function bodies, grants, triggers, and RLS match the intended P29.2 boundary. Live PostgREST now hides non-discoverable roster targets, rejects anonymous search/create/rate-event access, and denies player-only `create_own_organizer`. Local typecheck, unit tests, lint, and production build passed.

The verdict stays conditional because incomplete/inactive live search, concurrent limiter races, ownership write paths, organiser-member create success, member-roster live listing, and a production app deploy remain outstanding. This work was not committed, pushed, or deployed.

Stop after this controlled apply, verification, regression, and report.
