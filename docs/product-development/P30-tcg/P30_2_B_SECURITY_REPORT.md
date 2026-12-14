# P30.2-B — Security Report

**Date:** 2026-12-15  
**Branch:** `feat/organiser-verification-discord`  
**HEAD:** `5dda71edcb52de61b4663d0bda74547cd4788afc`  
**Migration draft:** `supabase/migrations/20261215000001_p30_2_b_collectible_subjects.sql`  
**Production apply:** **NOT performed**

---

## Verdict

**CONDITIONAL PASS** — security design matches P30.2-A for a local draft. Live RLS/Storage runtime confirmation awaits local/prod apply under separate authorization.

---

## Threat model (B scope)

| Threat | Mitigation |
|---|---|
| Anonymous read of curated identities | RLS enabled; SELECT policies require `is_super_admin()`; no anon grants beyond revoke-all |
| Non-admin write to historical records | No INSERT/UPDATE/DELETE grants to `authenticated`; writers are DEFINER RPCs gated by `collectibles_assert_curated_writer` |
| Browser service-role leakage | Admin collectibles actions use session client only; no `createAdminClient` / `SUPABASE_SERVICE_ROLE_KEY` in route/actions |
| Private evidence exposure | Paths under `private-verification/collectibles/…`; Storage policies require Super Admin; evidence metadata never on public projection |
| Duplicate community subjects | Unique partial index on `user_id` |
| Unsafe fuzzy merge | Normalized exact-name duplicate review + admin acknowledge; no auto-merge |
| Accidental TCG opt-in | `admin_ensure_community_subject` does not touch participation/discoverability |
| App flag mistaken for DB gate | Dual kill-switch documented; DB `collectibles_runtime.curated_writes_enabled` blocks RPCs |
| Trading / transferable ownership | No holdings/trading tables; card links are non-transfer provenance only |

---

## Public / private boundary

**Private (never public in B):**

- `curator_notes`, `decision_notes`, `reviewer_notes`
- `storage_path`, `storage_bucket`, evidence object bytes
- Permission grant/revoke timestamps as admin-only records
- Subject/user/historical ids on admin surfaces only

**Public (B):** none via table SELECT. No public gallery reader shipped.

`PUBLIC_PROJECTION_COLUMNS` unchanged; denylist asserted in tests.

---

## Authorization path

1. UI/page → `gateAdminPage` → `requireSuperAdmin`  
2. Server actions → `requireSuperAdmin` again  
3. RPC → `collectibles_assert_curated_writer` → `auth.uid()` + `is_super_admin()` + DB kill switch  
4. Storage upload → session JWT + Storage policy `is_super_admin()` on `collectibles/*`

---

## Kill switches

| Layer | Flag | Blocks direct RPC? |
|---|---|---|
| App | `COLLECTIBLES_CURATED_WRITES_ENABLED` | No (early UX/server gate only) |
| DB | `collectibles_runtime.curated_writes_enabled` | Yes |

Distinct from TCG `tcg_identity_runtime.writes_enabled` / `TCG_IDENTITY_WRITES_ENABLED`.

---

## Regression posture vs E2

- B migration does not drop or alter E2 `tcg_*` writers/readers  
- Reuses `tcg_player_cards` via FK for community card links only  
- E2 static SQL security tests remain the regression gate for identity mint/consent

---

## Residual risks

1. Draft migration not applied → runtime RLS not exercised in this phase.  
2. List RPC shares writer assert (kill switch off disables admin queue listing).  
3. Evidence upload relies on Storage policies existing after apply; register RPC validates path shape.  
4. No signed-URL minting UI for evidence preview in B (register + store only).

---

## Required verification commands

```bash
npx vitest run src/features/collectibles src/features/tcg/tests/e2-migration-security-sql.test.ts src/features/tcg/tests/e2-public-projection-freeze.test.ts src/app/workspace/admin/routes.test.ts
npm run typecheck
npm run lint
npm run build
```

**Executed 2026-12-15:** Vitest 56/56 pass; typecheck pass; lint 0 errors; production build pass.
