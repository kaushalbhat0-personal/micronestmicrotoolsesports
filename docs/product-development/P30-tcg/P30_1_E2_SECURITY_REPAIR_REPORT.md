# P30.1-E2 — Security Repair & Re-Audit

**Date:** 2026-12-14  
**Branch:** `feat/organiser-verification-discord`  
**HEAD:** `5dda71edcb52de61b4663d0bda74547cd4788afc`  
**Scope:** Repair R1–R5 only. No migration apply, commit, push, deploy, or E3.

---

## Verdict

**CONDITIONAL PASS**

All five repair items are implemented in the local migration draft, application docs/gates, and unit/static tests. Concurrent mint integration is authored and gated (`TCG_E2_TEST_MODE=1`) but **NOT TESTED** against a live database because the migration has not been applied. Production verification: **NOT TESTED**.

---

## Baseline (pre-edit audit)

| Item | Observed |
|---|---|
| Branch | `feat/organiser-verification-discord` |
| HEAD | `5dda71edcb52de61b4663d0bda74547cd4788afc` (matches expected) |
| Pre-repair migration SHA-256 | `A70DBCF33CF364D4131F8D06D151F6C5B71D984D3836B810AE40E4605FF1E4F8` |
| Production migration apply | **Not applied** (preserved) |
| Unrelated dirty / untracked | Preserved (no reset/clean/stash) |

---

## Checksums

| Artifact | SHA-256 |
|---|---|
| Pre-repair draft (historical) | `A70DBCF33CF364D4131F8D06D151F6C5B71D984D3836B810AE40E4605FF1E4F8` |
| Post-repair draft (pre E2-L) | `67D9A8A9EF98EEA43F7EF6A38EAAD43594FDA9311328330704F671D9FDE18E48` |
| Post-E2-L draft (PG19 ON CONFLICT fix) | `A4B685177B19DE52E5803E7570D7DFCF4C6746BB5F003F19CB1F9A9242AEB80A` |

Filename unchanged: `supabase/migrations/20261214000003_p30_1_e2_tcg_identity_registry.sql`

---

## R1 — Consent timestamp semantics

**Finding:** Opt-in / re-consent did not clearly refresh `consented_at`; repeated-call semantics were underspecified.

**Change:** `set_tcg_card_participation` upsert:

- New opt-in → `consented_at = now()`, `withdrawn_at = null`
- Withdraw → `withdrawn_at = now()` (preserves prior `consented_at`)
- Re-consent after withdraw → fresh `consented_at = now()`, clears `withdrawn_at`
- Repeated affirmative while already opted in → `consented_at` unchanged
- Repeated withdraw while already withdrawn → `withdrawn_at` unchanged

Private consent model preserved (owner RLS SELECT; writes only via DEFINER RPC).

**Tests:** `e2-consent-timestamps.test.ts` (unit model) + static SQL assertions in `e2-migration-security-sql.test.ts`.

---

## R2 — Concurrency-safe card minting

**Finding:** Mint path risked bulk reactivation / race without serialization.

**Change:** `mint_or_activate_standard_identity_card`:

1. DB `writes_enabled` gate
2. `pg_advisory_xact_lock` on `(user_id, edition_id)`
3. Return existing active card if present
4. Select **one** deterministic inactive row (`order by created_at asc, id asc limit 1 for update`) and reactivate only that id
5. Else insert; on `unique_violation`, converge on the active row or retry serial collision

Partial unique active-card constraint preserved.

**Tests:** Static SQL asserts lock + single-row reactivate + unique converge. Concurrent integration: `e2-mint-concurrency.integration.test.ts` (skipped unless `TCG_E2_TEST_MODE=1` + keys + migration applied). **Live concurrent run: NOT TESTED** (migration not applied).

---

## R3 — Public profile eligibility

**Inspected:** `get_player_by_handle` (P15-M2B.1) requires:

- handle regex + match
- `is_discoverable = true`
- `player_profile_is_complete(user_id)`
- `au.status = 'active'`
- visible game profile + active game

`search_player_directory` additionally requires BGMI ownership eligibility (FRAGIX-C1A) — intentionally **not** mirrored for TCG.

**Change:** `get_public_tcg_identity_card` now enforces handle-reader equivalents **plus**:

- `tcg_card_participation.participates = true`
- active standard identity card
- active edition (`standard_identity` / `identity`)

No projection widening; no private fields (email, intent, BGMI IDs, consent timestamps, internal UUIDs as public identity).

**Intentional differences documented in migration comments:** TCG visibility ≠ directory search ownership gate; TCG still requires separate participation consent.

---

## R4 — Kill-switch contract

**Decision:**

| Layer | Mechanism | Blocks direct authenticated RPC? |
|---|---|---|
| Application | `TCG_IDENTITY_WRITES_ENABLED` in `src/features/tcg/server/flags.ts` | **No** — UX / server-action early gate only |
| Database | `public.tcg_identity_runtime.writes_enabled` read inside DEFINER writers | **Yes** |

`TCG_WRITE_ENFORCEMENT` documents this boundary explicitly. Writers raise `tcg identity writes disabled` (`42501`); mapped to `TcgWritesDisabledError`. Flip DB gate via admin/service SQL — no new client service-role dependency; session identity remains `auth.uid()`.

---

## R5 — Explicit least-privilege grants

**Change:** For `tcg_card_participation`, `tcg_editions`, `tcg_player_cards`, and `tcg_identity_runtime`:

1. `revoke all … from public, anon, authenticated`
2. Grant **SELECT only** where intended (editions: anon+authenticated; participation + player_cards: authenticated; runtime: no client SELECT grant — DEFINER-only)

No `GRANT INSERT/UPDATE/DELETE` to client roles. RLS policies preserved (owner SELECT / active editions SELECT). Writes remain DEFINER RPC-only.

---

## Verification matrix

| Lane | Scope | Result |
|---|---|---|
| Unit / static | `src/features/tcg` + consent timestamps + SQL security | **Pass** — 63 tests / 13 files (with related consent + projection + accordion) |
| Existing public projection | `public-projection.test.ts` | **Pass** |
| Discoverability / completeness | `consent.test.ts`, `consent-completeness.test.ts` + SQL alignment to `get_player_by_handle` | **Pass** (unit); live DB gates **NOT TESTED** |
| Concurrent mint integration | `e2-mint-concurrency.integration.test.ts` | **NOT TESTED** — skipped without `TCG_E2_TEST_MODE=1` / migration not applied |
| Live production | — | **NOT TESTED** |
| Typecheck | `npm run typecheck` | **Pass** |
| Lint | eslint on touched E2 repair files | **Pass** |
| Production build | `npm run build` | **Pass** |

### Commands (local)

```text
npm test -- src/features/tcg …/public-projection.test.ts …/consent*.test.ts …/form-accordion.test.tsx
→ 13 files, 63 tests passed (integration excluded by default)

npx vitest run src/features/tcg/tests/e2-mint-concurrency.integration.test.ts
→ suite skipped (TCG_E2_TEST_MODE unset / migration not applied)

npm run typecheck → pass
npx eslint <touched E2 repair paths> → pass
npm run build → pass (Next.js 16.4.6)
```

---

## Safety confirmation

- No migration apply (local or production)
- No commit / push / deploy
- No Share Kit / `PUBLIC_PROJECTION_COLUMNS` changes
- No E3 / collection / XP / gameplay
- Unrelated dirty and untracked files preserved

---

## STOP

Repair and re-audit complete. Do not apply migration or start E3 without explicit product-owner approval.

**Verdict: CONDITIONAL PASS** — pending live concurrent mint verification after an authorized local migration apply.
