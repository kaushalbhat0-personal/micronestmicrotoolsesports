# P30.2-B — Collectible Subject Registry & Historical Player Curation

**Date:** 2026-12-15  
**Branch:** `feat/organiser-verification-discord`  
**HEAD (verified):** `5dda71edcb52de61b4663d0bda74547cd4788afc`  
**Mode:** Local implementation + migration **draft**. Production Supabase apply, commit, push, and deploy are **not** authorized.

**Depends on:** P30.2-A architecture docs; applied/local P30.1-E2 `tcg_*` registry.

---

## Executive verdict

**CONDITIONAL PASS (local B draft + static verification) — awaiting product-owner review before migration apply**

Delivered:

- Additive migration for collectible subjects, historical players, likeness permissions, private evidence metadata, subject↔TCG card links, duplicate reviews, curation audit, and `collectibles_runtime` kill switch
- Super Admin DEFINER RPCs (`is_super_admin` + empty `search_path`) with SELECT-only RLS on curated tables
- Domain + server wrappers + Super Admin Control Center surface at `/workspace/admin/collectibles`
- Focused unit/static-SQL/privacy tests; E2 regression suite remains runnable
- Dual kill-switch honesty: app `COLLECTIBLES_CURATED_WRITES_ENABLED` ≠ DB `collectibles_runtime.curated_writes_enabled`

**Not done (by design):** production migration apply, live DB integration suite against remote/local Supabase, public gallery, PNG/E3, trading, claims/merging, gameplay.

---

## 1. Baseline and Git status

| Item | Value |
|---|---|
| Branch | `feat/organiser-verification-discord` |
| HEAD | `5dda71e…` (unchanged by this phase) |
| Pre-existing dirty | P15/P22/P23 evidence + reports — **preserved** |
| Pre-existing untracked | P17 temp-users + P30 tree — **preserved** |
| Ops | No stage / commit / push / deploy / destructive git |
| Production DB | **Not modified** |

---

## 2. Exact deliverables (B scope)

### Migration (draft only)

- `supabase/migrations/20261215000001_p30_2_b_collectible_subjects.sql`

### Feature / app

- `src/features/collectibles/domain/*` (types, normalize, lifecycle, errors)
- `src/features/collectibles/schemas/admin.ts`
- `src/features/collectibles/server/{flags,admin,evidence-path}.ts`
- `src/features/collectibles/index.ts`
- `src/features/collectibles/tests/*`
- `src/app/workspace/admin/collectibles/{page,actions}.tsx|ts`
- `src/app/workspace/admin/collectibles/_components/curation-panels.tsx`
- `src/components/admin/admin-nav.tsx` (Collectibles link)
- `src/types/database.ts` (hand-extended for new tables)
- `src/app/workspace/admin/routes.test.ts` (collectibles coverage)

### Docs

- `docs/product-development/P30-tcg/P30_2_B_IMPLEMENTATION_REPORT.md` (this file)
- `docs/product-development/P30-tcg/P30_2_B_SECURITY_REPORT.md`

**Untouched by design:** Share Kit, `PUBLIC_PROJECTION_COLUMNS`, discoverability/consent semantics, remote Supabase, E3 PNG, trading.

---

## 3. Data model

| Table | Purpose |
|---|---|
| `collectibles_runtime` | Singleton DB kill switch for curated writers |
| `historical_players` | Curated identities without FRAGIX accounts; draft→…→published/retired |
| `collectible_subjects` | XOR community (`user_id`) \| historical (`historical_player_id`) |
| `likeness_permissions` | Private name/likeness/artwork/tribute_publication decisions |
| `collectible_permission_evidence` | Private evidence metadata under `private-verification/collectibles/` |
| `collectible_subject_card_links` | Community subject ↔ `tcg_player_cards` (1:1 each side) |
| `collectible_duplicate_reviews` | Admin duplicate review (no auto-merge) |
| `collectible_curation_audit` | Append-only curation audit |

**Reused:** `app_users`, `player_profiles`, `tcg_editions`, `tcg_player_cards`, `private-verification` bucket.  
**Not created:** parallel edition catalog, holdings/trading, public gallery tables.

---

## 4. Super Admin workflow

Route: `/workspace/admin/collectibles` (gated by `gateAdminPage` / `requireSuperAdmin`).

Supported:

1. Search normalized-name duplicates  
2. Acknowledge distinct via duplicate review  
3. Create historical drafts (+ auto subject)  
4. Advance lifecycle (publish requires approved `name` + `tribute_publication`)  
5. Upsert / decide likeness permissions  
6. Upload + register private evidence (session Storage RLS)  
7. Ensure community subject for an existing user (no TCG opt-in, no discoverability change)

---

## 5. Verification (local)

| Gate | Result |
|---|---|
| Focused Vitest (collectibles + E2 static + admin routes) | **56/56 passed** |
| `npm run typecheck` | **pass** |
| `npm run lint` | **pass** (0 errors; pre-existing docs/scripts warnings only) |
| `npm run build` | **pass** (`/workspace/admin/collectibles` present) |

See security report for residual runtime risks (draft migration not applied).

---

## 6. Residual risks / CONDITIONAL reasons

1. Migration is **draft only** — not applied to production or necessarily to local Supabase in this session.  
2. Live anon/non-admin write denial and Storage cross-user evidence tests require a local DB with B applied (static SQL covers policy text).  
3. Queue listing RPC still goes through `collectibles_assert_curated_writer` (DB kill switch off disables list + writes).  
4. No public reader yet — intentional for B (no gallery).

---

## 7. Stop conditions honored

- No commit / push / deploy  
- No production migration apply  
- No E3 or gameplay work  
- Unrelated dirty worktree preserved  
