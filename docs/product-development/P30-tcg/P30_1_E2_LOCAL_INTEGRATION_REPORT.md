# P30.1-E2-L — Local Integration Verification

**Date:** 2026-12-15  
**Branch:** `feat/organiser-verification-discord`  
**HEAD:** `5dda71edcb52de61b4663d0bda74547cd4788afc`  
**Harness:** `scripts/p30-e2-local-verify.mjs` (isolated embedded-postgres)  
**Evidence JSON:** `docs/product-development/P30-tcg/.e2-local-verify-results.json`

---

## Verdict

**PASS**

All six required local integration contracts passed on an isolated PostgreSQL 19 cluster. Production was not contacted. Full Docker Supabase (GoTrue/PostgREST) was unavailable due to image-pull timeouts; verification used embedded-postgres with `auth.uid()` JWT-claim stubs and `SET ROLE` for anon/authenticated — the same DEFINER identity boundary the RPCs enforce.

---

## Baseline

| Item | Value |
|---|---|
| Branch | `feat/organiser-verification-discord` |
| HEAD | `5dda71edcb52de61b4663d0bda74547cd4788afc` (matches expected) |
| Migration file | `supabase/migrations/20261214000003_p30_1_e2_tcg_identity_registry.sql` |
| Expected SHA at task start | `67D9A8A9EF98EEA43F7EF6A38EAAD43594FDA9311328330704F671D9FDE18E48` |
| SHA at task start (verified) | Match — testing proceeded |
| Final SHA after E2-L fix | `A4B685177B19DE52E5803E7570D7DFCF4C6746BB5F003F19CB1F9A9242AEB80A` |
| Production project | **Not touched** (`knniommcyyhbyiwljisk` never used) |

### Mid-verify migration fix (SHA change)

On PostgreSQL 19, `set_tcg_card_participation` failed with:

`column reference "user_id" is ambiguous` — `RETURNS TABLE (user_id …)` collides with `ON CONFLICT (user_id)` under `plpgsql.variable_conflict = error` (same class as P29.2.2 roster repair).

**Repair applied in the draft migration only:**

`on conflict on constraint tcg_card_participation_pkey do update`

No production apply. Static SQL unit tests updated. New post-E2-L SHA recorded above.

---

## Environment

| Field | Value |
|---|---|
| Local DB | Embedded PostgreSQL **19.0** (`x86_64-windows`), port `54341`, UTF-8 / locale C |
| Bootstrap | Minimal `auth.users` + `auth.uid()` + roles `anon`/`authenticated`/`service_role` + prerequisite tables (`app_users`, `player_profiles`, `games`, `player_game_profiles`, `player_profile_is_complete`) |
| Migration result | Applied successfully after PG19 conflict-target fix |
| Docker Supabase CLI | **Failed** — ECR/GHCR/Docker Hub pulls timed out (`context deadline exceeded`) |
| Production | **NOT TESTED / NOT MODIFIED** |

---

## Test 1 — Migration application

**Result: PASS**

| Check | Result |
|---|---|
| Tables `tcg_card_participation`, `tcg_editions`, `tcg_player_cards`, `tcg_identity_runtime` | Present |
| RLS enabled on all four | Yes |
| Active unique index `tcg_player_cards_active_user_edition_uidx` | Present |
| Client grants | SELECT only: participation→authenticated; editions→anon+authenticated; cards→authenticated; runtime→none |
| INSERT/UPDATE/DELETE to anon/authenticated/PUBLIC | None |
| RPCs present (4) | Yes |
| SECURITY DEFINER + empty `search_path` | Yes (`search_path=""`) |

---

## Test 2 — Concurrent minting

**Result: PASS**

| Metric | Value |
|---|---|
| Concurrent authenticated requests (same user) | **8** |
| Successful responses | **8** |
| Errors escaping | **0** |
| Distinct serials returned | **1** (`FX-SI-AAAAAAA1`) |
| Final active cards (owner) | **1** |
| Final inactive retained (owner) | **1** (`suspended`) — proves no bulk reactivation of both historical rows |
| Repeated mint returns same serial | Yes |
| Second user independent active card | Yes (1 active; different serial) |

Mechanism: eight parallel pool sessions, each `set_config('request.jwt.claim.sub', owner)` + `SET ROLE authenticated` + `mint_or_activate_standard_identity_card()`.

---

## Test 3 — Consent lifecycle

**Result: PASS**

| Step | Evidence |
|---|---|
| Initial opt-in sets `consented_at` | Yes (`2026-12-14T19:06:36.886Z`) |
| Repeated opt-in keeps timestamp | Yes |
| Withdrawal sets `withdrawn_at` | Yes |
| Repeated withdrawal preserves timestamp | Yes |
| Re-consent refreshes `consented_at`, clears `withdrawn_at` | Yes |
| Public hidden while withdrawn | Yes (0 rows) |
| Public restored after re-consent (+ other gates) | Yes (1 row) |

---

## Test 4 — Public eligibility matrix

**Result: PASS**

| Fixture | Expected | Got | Pass |
|---|---|---|---|
| Eligible (complete + discoverable + participates + active card/edition) | visible | 1 | Yes |
| No participation | hidden | 0 | Yes |
| Discoverability off | hidden | 0 | Yes |
| Incomplete profile | hidden | 0 | Yes |
| Inactive / suspended account | hidden | 0 | Yes |
| Invisible game profile | hidden | 0 | Yes |
| Inactive edition | hidden | 0 | Yes |
| No / inactive identity card (mint skipped) | hidden | 0 | Yes |

Eligible public keys only:  
`handle, display_name, avatar_url, game_name, primary_role, region_code, edition_slug, edition_display_name, rarity_tier, cosmetic_level, serial_label`  
No email/intent/consent timestamps/user_id/card_id/BGMI ownership/evidence leaks.

---

## Test 5 — Database kill switch

**Result: PASS**

With `tcg_identity_runtime.writes_enabled = false` (admin SQL — **not** the app flag):

| Direct RPC | Result |
|---|---|
| `set_tcg_card_participation` | Denied: `tcg identity writes disabled` |
| `mint_or_activate_standard_identity_card` | Denied: `tcg identity writes disabled` |
| Participation / card rows | Unchanged |

After re-enable: owner writes succeed. Cross-user table UPDATE denied (`permission denied`).

---

## Test 6 — Privilege and authorization

**Result: PASS**

| Check | Result |
|---|---|
| Anon read participation / cards / runtime | Denied |
| Anon read active editions | Allowed |
| Owner SELECT own participation | Allowed |
| Unrelated user read owner participation | Empty / denied |
| Authenticated direct UPDATE cards | Denied |
| `get_own_tcg_card_state` returns caller handle via `auth.uid()` | Pass |
| Public reader approved projection only | Pass |
| Admin/superuser read runtime | Pass |

---

## Skipped / unsupported

| Item | Reason |
|---|---|
| Full Supabase local stack (GoTrue + PostgREST + authored `e2-mint-concurrency.integration.test.ts` HTTP path) | Docker image pulls timed out; stack never started |
| Production verification | **NOT TESTED** by design |
| Commit / push / deploy / E3 | Not authorized |

Authored JS client concurrent test remains gated (`TCG_E2_TEST_MODE=1` + local URL). It was **not** pointed at production.

---

## Local vs production

| Lane | Status |
|---|---|
| Isolated local PostgreSQL (embedded) | **Verified — PASS** |
| Local Docker Supabase CLI | Unavailable (network pull failures) |
| Live production Supabase | **NOT TESTED** — no apply, no connection |

---

## Safety confirmation

- No production migration apply  
- No commit, push, deploy, or Git history rewrite  
- Unrelated dirty/untracked files preserved  
- No E3 / collection / XP / gameplay scope  

---

## Recommendation / STOP

Draft migration is locally verified including concurrent mint. Next explicit product-owner decisions only:

1. Accept post-E2-L SHA `A4B685…` (includes PG19 conflict-target fix).  
2. Separate authorization to apply locally via Supabase CLI when Docker images are available (optional HTTP-path recheck).  
3. Separate authorization for production apply.  
4. E3 not started.

**STOP.**

**Verdict: PASS**
