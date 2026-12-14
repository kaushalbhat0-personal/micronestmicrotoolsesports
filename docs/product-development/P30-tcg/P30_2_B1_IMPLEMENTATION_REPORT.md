# P30.2-B1 — Security Integration Verification & Historical Dataset Import

**Date:** 2026-12-15  
**Branch:** `feat/organiser-verification-discord`  
**HEAD (verified):** `5dda71edcb52de61b4663d0bda74547cd4788afc`  
**Mode:** Local implementation + migration **drafts**. Production apply / data import / commit / push / deploy are **not** authorized.

---

## Executive verdict

**CONDITIONAL PASS**

Local security integration against isolated embedded-postgres **PASS**. Controlled CSV import pipeline creates **65 draft** historical players with **imported_unverified** claims only. Remaining gap: full Supabase Storage HTTP evidence download matrix (policy definitions verified on stubbed `storage.objects`; GoTrue/PostgREST not used).

---

## 1. Verified baseline

| Item | Value |
|---|---|
| Branch | `feat/organiser-verification-discord` |
| HEAD | `5dda71e…` (unchanged) |
| Production migration head (expected) | `20261214000003` |
| Local Docker Supabase | Unavailable (`supabase_db_micronest-esports` missing) |
| Integration harness | `scripts/p30-b1-local-verify.mjs` — embedded-postgres 19 + `auth.uid()` stubs |
| Production DB | **Not contacted** |

### Migration checksums (SHA-256)

| Artifact | SHA-256 |
|---|---|
| E2 `20261214000003_…` | `A4B685177B19DE52E5803E7570D7DFCF4C6746BB5F003F19CB1F9A9242AEB80A` |
| B `20261215000001_…` | `646B03E58F7CBADC4EAF774D5A6D95046EFB87CBF4BE8C35CE2696CCDFF8585E` |
| B1 `20261215000002_…` | `AADA2B1AFE0390FCB465614320CFBF724B7213DEC1BFD0A0006F6673AB6A38B7` |
| CSV `indian_pubg_bgmi_legends_2018_2026.csv` | `0A944840062AAE7A685B7548F972187FDDEB094AC83858180D7198E5CD5FAA9E` |

---

## 2. Scope A — Security gaps closed

### A1. Local DB integration

Applied bootstrap + E2 + B + B1 to isolated PostgreSQL. Verified tables/RLS, XOR constraint, DEFINER empty `search_path`, grants, duplicate-review behavior, audit path, kill switch, and E2 edition seed intact.

**Environment class:** PostgreSQL integration ≠ full Supabase HTTP.

### A2. Authorization matrix (live SQL)

All required role checks recorded in `.b1-local-verify-results.json` — **19/19 PASS**.

### A3. Admin reads vs writes

- Added `collectibles_assert_curated_reader()` (Super Admin only; **ignores** `collectibles_runtime.curated_writes_enabled`).
- `admin_list_historical_players` and `admin_list_import_batches` use reader assert.
- Writers still use `collectibles_assert_curated_writer`.
- Live proof: list succeeds with kill switch off; create fails with `collectibles curated writes disabled`.

App flag `COLLECTIBLES_CURATED_WRITES_ENABLED` remains separate (`adminReadsRequireWriteKillSwitch: false`).

---

## 3. Scope B — Import pipeline

| Step | Result |
|---|---|
| Validate CSV | 65/65 valid; headers match |
| Checksum | `0A944840…5FAA9E` |
| Dry-run | No durable player/batch writes |
| Apply | **65** new draft historical players |
| Idempotent re-apply | Skipped existing applied batch |
| Published | **0** |
| Likeness auto-approved | **0** |
| Achievement claims | **195** `imported_unverified`, **0** `verified` |
| Duplicate warnings (apply) | **2** (manual review; no auto-merge) |

Subjective ratings preserved only in `collectible_import_raw_rows.raw_payload`.

---

## 4. Deliverables

- `supabase/migrations/20261215000002_p30_2_b1_reads_and_historical_import.sql`
- `src/features/collectibles/domain/import-csv.ts`, `server/import.ts`, tests
- Admin UI import panel on `/workspace/admin/collectibles`
- Dataset copy: `docs/product-development/P30-tcg/datasets/indian_pubg_bgmi_legends_2018_2026.csv`
- `scripts/p30-b1-local-verify.mjs` + `.b1-local-verify-results.json`
- Reports: B1 implementation / security / dataset / data dictionary

---

## 5. Verification gates

| Gate | Result |
|---|---|
| Focused Vitest | **61/61 pass** |
| `node scripts/p30-b1-local-verify.mjs` | **PASS** (19 tests) |
| typecheck / lint / build | **pass** (lint: 0 errors) |

---

## 6. Residual risks (why CONDITIONAL)

1. Storage evidence ACL proven via policy definitions on stubbed schema — **not** full Storage HTTP download matrix.  
2. Migrations remain **local drafts** — not applied to production.  
3. Import not run against a long-lived local Supabase project (embedded-postgres only).  
4. Two duplicate-name warnings require Super Admin review before any future merge/link work.

---

## 7. Stop conditions honored

No commit / push / deploy / production migration / production import / E3 / public gallery.
