# P30.1-E2 — Player Identity Card Registry & Consent

**Date:** 2026-12-14  
**Branch:** `feat/organiser-verification-discord`  
**HEAD (verified):** `5dda71edcb52de61b4663d0bda74547cd4788afc`  
**Mode:** Local implementation + migration **draft**. Production Supabase apply, commit, push, and deploy are **not** authorized.

**Repair:** See `P30_1_E2_SECURITY_REPAIR_REPORT.md` (R1–R5). Pre-repair SHA preserved; post-repair SHA below.

---

## Executive verdict

**CONDITIONAL PASS (local E2 + security repair) — awaiting product-owner review before migration apply or E3**

Delivered:

- Additive migration drafting four tables (participation, editions, player cards, identity runtime) + DEFINER RPCs + RLS + least-privilege grants  
- Session-bound server writers and public allowlist reader aligned with handle-reader eligibility  
- Dual kill-switch honesty: app flag ≠ DB gate  
- Settings UI for TCG participation + private identity-card preview  
- Focused unit/static-SQL tests; gated concurrent mint integration (not live-run)

**Not done (by design):** remote migration apply, live concurrent verification, PNG/Sharp export, collection UI, XP, legacy/special editions, Share Kit or projection changes.

---

## 1. Baseline and Git status

### Initial / final

| Item | Value |
|---|---|
| Branch | `feat/organiser-verification-discord` |
| HEAD | `5dda71e…` (unchanged) |
| Pre-existing dirty | P15/P22/P23 evidence + reports — **preserved** |
| Pre-existing untracked | P17 temp-users + P30 docs/E1 tree — **preserved** |
| Ops | No stage / commit / push / deploy / destructive git |
| Production DB | **Not modified** (no `db push`, no Dashboard apply) |

---

## 2. Exact changed files (E2 + repair scope)

### Migration (draft only)

- `supabase/migrations/20261214000003_p30_1_e2_tcg_identity_registry.sql`

### Feature / app

- `src/features/tcg/domain/participation.ts`, `errors.ts`, `consent-timestamps.ts`
- `src/features/tcg/schemas/participation.ts`
- `src/features/tcg/server/flags.ts`, `participation.ts`, `preview-model.ts`
- `src/features/tcg/components/consent/tcg-participation-section.tsx`
- `src/features/tcg/tests/e2-*.ts(x)` (+ concurrent `.integration.test.ts`)
- `src/features/tcg/index.ts` (E2 domain exports)
- `src/app/settings/profile/actions.ts` (TCG actions)
- `src/app/settings/profile/page.tsx` (Identity card accordion)
- `src/app/settings/profile/_components/studio/studio-sections.ts`
- `src/app/settings/profile/_components/studio/form-accordion.tsx`
- `src/app/settings/profile/_components/studio/form-accordion.test.tsx`
- `src/types/database.ts` (hand-extended for new tables/RPCs)

### Docs

- `docs/product-development/P30-tcg/P30_1_E2_IMPLEMENTATION_REPORT.md` (this file)
- `docs/product-development/P30-tcg/P30_1_E2_SECURITY_REPAIR_REPORT.md`

**Untouched:** Share Kit, `PUBLIC_PROJECTION_COLUMNS`, discoverability RPC semantics, remote Supabase.

---

## 3. Database model

| Table | Purpose |
|---|---|
| `tcg_card_participation` | 1:1 `user_id` → `app_users`; `participates`; consent/withdraw timestamps |
| `tcg_editions` | Catalog; seeded `standard-identity-v1` |
| `tcg_player_cards` | Account-bound instance; serial `FX-SI-********`; status lifecycle |
| `tcg_identity_runtime` | Singleton `writes_enabled` DB kill switch |

**Constraints:** partial unique active `(user_id, edition_id)`; unique `serial_label`; no artwork/XP/blockchain tables.

---

## 4. RPC design and authorization

| RPC | Grant | Behavior |
|---|---|---|
| `set_tcg_card_participation` | authenticated | R1 timestamps + R4 DB gate; `auth.uid()` only |
| `mint_or_activate_standard_identity_card` | authenticated | R2 advisory lock + single-row reactivate + unique converge; R4 gate |
| `get_own_tcg_card_state` | authenticated | Owner snapshot |
| `get_public_tcg_identity_card` | anon + authenticated | R3: handle-reader gates + TCG participates + active card/edition |

All DEFINER with `set search_path = ''`.

---

## 5. RLS + grants (R5)

| Table | RLS | Client grants |
|---|---|---|
| `tcg_card_participation` | Owner SELECT | SELECT authenticated only (after revoke all) |
| `tcg_editions` | Active SELECT | SELECT anon + authenticated |
| `tcg_player_cards` | Owner SELECT | SELECT authenticated only |
| `tcg_identity_runtime` | No client policy | No client SELECT; DEFINER writers only |

No client INSERT/UPDATE/DELETE grants.

---

## 6. Consent lifecycle (R1)

| Transition | `consented_at` | `withdrawn_at` |
|---|---|---|
| First opt-in | `now()` | null |
| Withdraw | preserved | `now()` |
| Re-consent | fresh `now()` | cleared |
| Repeated affirmative | unchanged | null |
| Repeated withdraw | preserved | unchanged |

---

## 7. Public visibility (R3)

Aligned with `get_player_by_handle`: discoverable + complete + active user + visible/active game.

**Plus TCG:** participates + active card + active standard edition.

**Intentional difference vs `search_player_directory`:** no BGMI ownership registry gate.

Allowlist only; frozen 12-column directory projection untouched.

---

## 8. Kill switch (R4)

- **App:** `TCG_IDENTITY_WRITES_ENABLED` — does **not** block direct authenticated RPC  
- **DB:** `tcg_identity_runtime.writes_enabled` — **does** block writers  

Documented in `TCG_WRITE_ENFORCEMENT`.

---

## 9. UI

Settings → **Identity card** accordion (`#studio-tcg`): opt-in/withdraw, mint/refresh, permission chips, private preview. Degrades safely when RPCs absent.

---

## 10. Tests and verification lanes

| Lane | Status |
|---|---|
| Unit / static SQL | Exercised locally |
| Public projection tests | Exercised locally |
| Discoverability/completeness unit tests | Exercised locally |
| Concurrent mint integration | Authored; **NOT TESTED** live (migration not applied) |
| Production | **NOT TESTED** |

---

## 11. Migration filename and SHA-256

| Field | Value |
|---|---|
| Filename | `supabase/migrations/20261214000003_p30_1_e2_tcg_identity_registry.sql` |
| Pre-repair SHA-256 | `A70DBCF33CF364D4131F8D06D151F6C5B71D984D3836B810AE40E4605FF1E4F8` |
| Post-repair SHA-256 (pre E2-L) | `67D9A8A9EF98EEA43F7EF6A38EAAD43594FDA9311328330704F671D9FDE18E48` |
| Post-E2-L SHA-256 | `A4B685177B19DE52E5803E7570D7DFCF4C6746BB5F003F19CB1F9A9242AEB80A` |

**Do not apply** until explicit product-owner approval.

---

## 12. Security review

| Check | Status |
|---|---|
| Session identity only (`auth.uid()`) | Pass |
| No client owner UUID authority | Pass |
| Anonymous writes denied | Pass |
| Least-privilege table grants | Pass (draft) |
| Public allowlist / no private fields | Pass |
| Discoverability independent of TCG consent | Pass |
| Share Kit / projection unmodified | Pass |
| Kill-switch honesty (app vs DB) | Pass |
| Concurrent mint live proof | **Not verified** (gated; migration not applied) |

---

## 13. Safety confirmation

- Production Supabase **not** modified  
- No commit, push, or deploy  
- No E3 / collection / XP / gameplay  
- No Share Kit or frozen projection changes  

---

## 14. Recommendation / STOP

1. Product owner reviews repair report + post-repair checksum.  
2. Separate decision to **apply** migration (local first).  
3. After local apply: run `TCG_E2_TEST_MODE=1` concurrent mint integration.  
4. Only then consider **P30.1-E3**.

**STOP.**
