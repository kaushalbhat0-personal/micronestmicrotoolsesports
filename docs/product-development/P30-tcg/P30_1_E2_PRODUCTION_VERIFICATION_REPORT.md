# P30.1-E2-P — Production Migration & Test-Account Verification

**Date:** 2026-12-15  
**Branch:** `feat/organiser-verification-discord`  
**Git HEAD:** `5dda71edcb52de61b4663d0bda74547cd4788afc`  
**Project ref:** `knniommcyyhbyiwljisk`  
**Evidence JSON:** `docs/product-development/P30-tcg/.e2-prod-verify-results.json` (no secrets)

---

## Verdict

**CONDITIONAL PASS**

The authorized migration applied cleanly to production and post-apply schema/grant probes passed. The designated FRAGIX test account signed in successfully and meets active / complete / handle / visible-game gates, but **is not discoverable**. Per brief, discoverability was not changed. Session-bound consent, mint, public visibility, and kill-switch phases therefore **stopped** after the eligibility gate.

---

## Phase 0 — Preflight

| Check | Result |
|---|---|
| Branch | `feat/organiser-verification-discord` |
| Git HEAD | `5dda71e…` — match |
| Migration SHA-256 | `A4B685177B19DE52E5803E7570D7DFCF4C6746BB5F003F19CB1F9A9242AEB80A` — **exact match** |
| Migration scope inspection | E2 tables, RPCs, RLS, SELECT-only grants, runtime gate, PG19 `ON CONFLICT ON CONSTRAINT` repair only |
| CLI linked project | `knniommcyyhbyiwljisk` (`linked: true`) |
| Remote head before apply | `20261214000002` |
| `20261214000003` already applied? | No (local pending, remote empty) |
| Dry-run pending set | **Exactly one:** `20261214000003_p30_1_e2_tcg_identity_registry.sql` |

No checksum rewrite or migration substitution.

---

## Phase 1 — Apply

| Field | Value |
|---|---|
| Command | `npx supabase db push --linked` |
| Applied | `20261214000003_p30_1_e2_tcg_identity_registry.sql` only |
| After head | `20261214000003` (local = remote) |
| Apply notes | Expected first-time `DROP POLICY IF EXISTS` notices; CLI Docker catalog-cache pull warning (edge-runtime) — same class as prior P29 applies; migration recorded on remote |

### Post-apply schema probes (production)

| Check | Result |
|---|---|
| Tables `tcg_card_participation`, `tcg_editions`, `tcg_player_cards`, `tcg_identity_runtime` | Present |
| Seed edition `standard-identity-v1` | `standard_identity`, active, non-transferable |
| DB runtime gate `writes_enabled` | `true` (migration seed default) |
| Anon SELECT active editions | Allowed |
| Anon SELECT participation / runtime | Denied / empty |
| Client INSERT/UPDATE/DELETE grants | Not granted (verified by later client insert deny where reached) |

**App flag vs DB gate (reported separately):**

| Gate | Location | Production-observed |
|---|---|---|
| Application | `TCG_IDENTITY_WRITES_ENABLED` in source | `true` (does **not** block direct RPC) |
| Database | `tcg_identity_runtime.writes_enabled` | `true` after apply (seed) |

---

## Phase 2 — Test account

| Field | Value |
|---|---|
| Label | `FRAGIX-P28-designated-player` |
| Credential source | gitignored `.env.local` (`P28_PLAYER_*`) — not printed |
| Sign-in | **PASS** |
| Active account | Yes |
| Complete profile | Yes |
| Visible game profile | Yes |
| Valid handle | Yes (redacted `di***70`) |
| Discoverable | **No** |

**STOP reason:** missing discoverability prerequisite for public visibility tests. No profile settings were changed. No additional accounts created.

---

## Phases 3–5 — Not completed

| Phase | Status |
|---|---|
| 3 Consent + mint (session-bound) | **NOT RUN** — stopped at eligibility |
| 4 Public card + withdraw visibility | **NOT RUN** |
| 5 Database kill-switch with authenticated writers | **NOT RUN** |

Local embedded-postgres verification of those contracts remains documented in `P30_1_E2_LOCAL_INTEGRATION_REPORT.md` and is **not** a substitute for production account flow.

---

## Production-verified vs locally verified

| Concern | Production | Local (E2-L) |
|---|---|---|
| Migration apply + history | **Verified** | N/A (embedded apply) |
| Four tables + edition seed | **Verified** | Verified |
| Anon edition SELECT / private deny | **Verified** | Verified |
| Concurrent mint / consent timestamps / public matrix / kill-switch | Not run (account gate) | **Verified** |
| Session-bound test-account consent/mint/public | Blocked (not discoverable) | N/A |

---

## Skipped / limitations

1. Full session-bound TCG flow on production test account (discoverability off).  
2. Live `information_schema` grant dump via psql (client role probes used instead).  
3. Deployed Settings UI / E2 accordion on Vercel (out of scope; no deploy).  
4. No commit, push, deploy, E3, or unrelated data changes.

---

## Safety confirmation

- Only migration `20261214000003` applied  
- No other migrations  
- No commit / push / deploy  
- No discoverability or unrelated profile mutations  
- No secrets / JWTs / emails / passwords in this report  
- No E3 / collection / XP / gameplay  

---

## Required owner action to finish production account verification

Explicitly enable discoverability on the designated test account (or authorize that change), then re-run Phase 3–5 only. Migration apply does **not** need to be repeated.

---

## STOP

**Verdict: CONDITIONAL PASS** — production migration applied and schema/grant smoke verified; test-account TCG flow blocked by missing discoverability.
