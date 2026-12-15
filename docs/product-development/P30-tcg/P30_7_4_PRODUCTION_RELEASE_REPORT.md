# P30.7.4 — Production Apply, Verification & Git Closure

**Date:** 2026-12-16  
**Production project:** `knniommcyyhbyiwljisk`  
**Migration:** `supabase/migrations/20261216000003_p30_7_points_ledger_rewards.sql`  
**Economy writes:** remain **fail-closed** (`economy_writes_enabled = false`)

---

## 1. Executive verdict

# **PASS**

Production migration `20261216000003` applied and verified; kill switch remains false; no points issued / no claims or balances mutated; P30.7 tests (64) + typecheck + lint + production build succeeded; P30.7 paths committed and pushed to `feat/organiser-verification-discord`.

---

## 2. Preflight

| Item | Result |
| --- | --- |
| Branch | `feat/organiser-verification-discord` |
| HEAD (pre-commit) | `d4aa43a28c9070514b7d107794b07010f7f709b1` |
| Dirty / untracked tree | Preserved (P15/P30.5 CMS/Storage and unrelated paths left unstaged) |
| Linked project | `knniommcyyhbyiwljisk` (ACTIVE_HEALTHY) |
| Migration SHA-256 | `ab4f517b3de02115188c7fb5cd56af23334190445974f7535a154fda4c7596e0` (**match**) |
| Prod head before | `20261216000002` |
| Pending local-only migration | **only** `20261216000003` |
| Leftover economy tables | none (`to_regclass` → NULL) |
| `collectibles_runtime` | present; columns `singleton`, `curated_writes_enabled`, `updated_at` (no `economy_writes_enabled` yet — expected) |
| Intended hardened P30.7.3 content | confirmed (allowlist, reversal-aware caps, config-admin lifecycle, replay-first) |
| Unrelated pending migrations | none |

**Preflight gate:** PASS — proceed to apply.

---

## 3. Production migration apply

| Item | Value |
| --- | --- |
| Command | `npx supabase db push --linked --yes` |
| Migration selected by CLI | only `20261216000003_p30_7_points_ledger_rewards.sql` |
| SQL apply | Succeeded (NOTICEs for drop-if-exists triggers/policies on first create — expected) |
| CLI post-step | Hung pulling Docker `edge-runtime` image (`context deadline exceeded`); process killed after SQL success confirmed |
| Prod head after | `20261216000003` (local = remote) |
| `schema_migrations.max` | `20261216000003` |
| Economy writes after apply | **false** |
| Points / claims / balances mutated by apply | **no** (ledger 0, balances 0, claims 0; 3 seed reward-rule rows only) |

---

## 4. Production verification matrix

Legend: **PROD** = live read-only inspection on `knniommcyyhbyiwljisk`. **STATIC** = production function/constraint source or migration/unit evidence. **NOT TESTED** = would require issuing points, creating claims, or changing production state.

| Check | Result | Evidence class |
| --- | --- | --- |
| Migration head = `20261216000003` | **PASS** | PROD |
| Tables exist (ledger, claims, rules, balances) | **PASS** | PROD |
| Expected functions present (apply, claim, reverse, adjust, publish, asserts, snapshot, earn-cap, writes-allowed) | **PASS** | PROD |
| Immutability triggers (5) | **PASS** | PROD |
| Indexes (idempotency, reversal-once, rules current, claims period, etc.) | **PASS** | PROD |
| Ledger CHECKs (entry_type, reversal_shape, amount, …) | **PASS** | PROD |
| RLS enabled on all four economy tables | **PASS** | PROD |
| No INSERT/UPDATE/DELETE grants to `anon`/`authenticated`/`PUBLIC` | **PASS** | PROD |
| SELECT-only policies; no client write policies | **PASS** | PROD |
| Internal helpers EXEC revoked from anon/authenticated | **PASS** | PROD |
| Public mutation RPCs EXEC granted to authenticated (authz inside) | **PASS** | PROD |
| Kill switch `economy_writes_enabled = false` | **PASS** | PROD |
| Mutation path fail-closed via `assert_economy_actor` → `economy_writes_allowed` | **PASS** | PROD (function source) |
| Apply helper entry-type allowlist (rejects pack_spend/purchase_grant) | **PASS** | PROD (function source) |
| Reverse RPC: no reverse-of-reversal; reward/admin_adjust only; already_reversed | **PASS** | PROD (function source) |
| Earn-cap nets linked reversals on original period | **PASS** | PROD (function source) + unit |
| Rule lifecycle Super Admin via `is_super_admin`; not writes-gated | **PASS** | PROD (function source) |
| Rule publish separate from economy mutation kill switch | **PASS** | PROD (function source) |
| Claim replay-first (claims lookup before active rules) | **PASS** | PROD (function source) + unit |
| Cross-user idempotency isolation (`user_id` in unique scope) | **PASS** | STATIC / unit |
| Live claim / adjust / reverse while writes false | **NOT TESTED** | would mutate or require auth session deny probes |
| Live claim replay after rule supersede | **NOT TESTED** | requires claim creation |
| Live cross-user same-key isolation | **NOT TESTED** | requires multi-user mutations |
| Embedded PostgreSQL concurrency / RPC races | **NOT TESTED** | no local/embedded PG in this milestone |
| No points issued; ledger/balances/claims row counts = 0 | **PASS** | PROD |

---

## 5. Kill switch & mutation confirmation

| Concern | State |
| --- | --- |
| `collectibles_runtime.economy_writes_enabled` | **false** |
| Seed reward rules | 3 rows (`daily_login`, `profile_completion`, `bgmi_ownership_approved`) — config only |
| `collectibles_points_ledger` rows | **0** |
| `collectibles_currency_balances` rows | **0** |
| `collectibles_reward_claims` rows | **0** |
| Writes enabled during this milestone | **No** |

---

## 6. Test & release validation

| Suite | Result | Notes |
| --- | --- | --- |
| P30.7 vitest (4 files) | **64 passed** | static/unit; not live PostgreSQL RPC concurrency |
| `npm run typecheck` | **PASS** | fixed `exactOptionalPropertyTypes` on reward status nullable fields |
| `npm run lint` | **PASS** (0 errors, pre-existing warnings in unrelated evidence scripts) | |
| `npm run build` | **PASS** | Next.js 16.4.6 production build |

**Limitation:** Do not treat unit/static SQL assertions as proof of live PostgreSQL concurrency or authenticated deny-path behavior under production sessions.

---

## 7. Git closure

### Staged (P30.7 only — explicit paths)

- `supabase/migrations/20261216000003_p30_7_points_ledger_rewards.sql`
- `src/features/collectibles/domain/economy.ts`
- `src/features/collectibles/domain/earn-cap.ts`
- `src/features/collectibles/domain/errors.ts` (economy error classes)
- `src/features/collectibles/schemas/economy.ts`
- `src/features/collectibles/server/economy.ts`
- `src/features/collectibles/server/economy-actions.ts`
- `src/features/collectibles/server/flags.ts` (economy enforcement)
- `src/features/collectibles/index.ts` (economy exports)
- `src/features/collectibles/components/rewards-panel.tsx`
- `src/features/collectibles/tests/economy-period-key.test.ts`
- `src/features/collectibles/tests/p30-7-migration-security-sql.test.ts`
- `src/features/collectibles/tests/p30-7-1-economy-hardening.test.ts`
- `src/features/collectibles/tests/p30-7-3-hardening-closure.test.ts`
- `src/app/workspace/player/rewards/page.tsx`
- `src/app/workspace/player/rewards/actions.ts`
- `src/app/workspace/player/_components/dashboard-cards.tsx` (rewards nav link)
- `src/types/database.ts` (linked regen including economy RPCs/tables; also reflects already-applied P30.5 schema present on prod)
- `package.json` (`db:types:linked` script)
- `docs/product-development/P30-tcg/P30_6_*.md` (architecture inputs)
- `docs/product-development/P30-tcg/P30_7_*.md` (implementation through this release report)

### Explicitly not staged (preserved dirty)

- P30.5 CMS/Storage migrations (`20261215000003`, `20261216000001`, `20261216000002`) and CMS/display/gallery feature files
- P15 evidence PNGs / reports
- Temporary verify artifacts (`.p30-7-4-*`, `.p30-3-*`, etc.)
- Unrelated profile/studio and admin collectibles CMS diffs

### Commit / push

| Item | Value |
| --- | --- |
| Feature commit | `4909e1a0eeb3a4c7970c75049db8774dc3698e8e` — `feat(fragix): harden collectibles points and rewards` |
| Docs SHA fill-in | `126166d50d6b4bbd8645cf5f67e8f8283e0d9d7c` — `docs(fragix): record P30.7.4 production release SHAs` |
| Branch pushed | `feat/organiser-verification-discord` |
| Force push | **No** |
| Push results | `d4aa43a..4909e1a` then `4909e1a..126166d` → `feat/organiser-verification-discord` |
| Remote HEAD | `126166d50d6b4bbd8645cf5f67e8f8283e0d9d7c` (matches local) |

---

## 8. Remaining blockers (post-release)

1. Separate explicit approval to enable `economy_writes_enabled` (still false).
2. Live authenticated deny-path / claim / reverse / publish probes on production (marked NOT TESTED here).
3. Optional embedded-PostgreSQL concurrency suite.
4. Git hygiene: P30.5 migrations `000001`/`000002` (and related CMS files) remain untracked locally while already applied on production — out of P30.7.4 scope; commit separately.
5. Before P30.8: do not widen ledger entry-type allowlist without pack-safe validation.

---

## 9. Change-control confirmation

- Applied **only** `20261216000003` to `knniommcyyhbyiwljisk`
- Economy writes **not** enabled
- No points issued; no reward claims created; no balance adjustments
- No P30.8 pack work
- No deploy performed
- Unrelated dirty work preserved
