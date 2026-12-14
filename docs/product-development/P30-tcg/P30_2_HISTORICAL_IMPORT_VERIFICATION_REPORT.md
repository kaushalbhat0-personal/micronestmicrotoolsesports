# P30.2 — Historical Import Verification Report

**Date:** 2026-12-15  
**Project:** `knniommcyyhbyiwljisk`  
**Dataset:** `docs/product-development/P30-tcg/datasets/indian_pubg_bgmi_legends_2018_2026.csv`  
**SHA-256:** `0A944840062AAE7A685B7548F972187FDDEB094AC83858180D7198E5CD5FAA9E` — **MATCH**  
**Importer:** `scripts/p30-2-prod-historical-import.mjs` (Super Admin session; secrets not printed)  
**Evidence:** `.p30-2-prod-import-results.json`

---

## Verdict: **PASS**

---

## Procedure

1. Validate CSV checksum and 65 data rows.  
2. Sign in as Super Admin (`is_super_admin` true).  
3. Dry-run `admin_apply_historical_csv_import`.  
4. Apply (`p_dry_run=false`).  
5. Re-apply same file → `skipped_existing_batch=true`.  
6. SQL count verification on production.

---

## Counts (production PostgreSQL)

| Metric | Expected | Observed |
|---|---|---|
| Historical players | 65 | **65** |
| Lifecycle `draft` | 65 | **65** |
| Lifecycle `published` | 0 | **0** |
| Collectible subjects (historical) | 65 | **65** |
| Achievement claims | 195 | **195** |
| Claims `imported_unverified` | 195 | **195** |
| Claims `verified` | 0 | **0** |
| Likeness `approved` | 0 | **0** |
| Apply `created_players` | 65 | **65** |
| Apply `duplicate_warnings` | 2 (Gill/GiLL) | **2** |
| Stat snapshots written | (import) | **260** |
| Raw rows archived | 65 | **65** |

---

## Integrity rules

| Rule | Result |
|---|---|
| Original raw JSON preserved in `collectible_import_raw_rows` | **PASS** (65 raw rows) |
| Source player ids preserved | **PASS** (import keyed by `source_player_id`) |
| Gill / GiLL both retained as drafts | **PASS** |
| No fabricated per-player source URLs | **PASS** (dataset provenance only) |
| Subjective ratings not structured public columns | **PASS** (raw archive only) |
| Idempotent same-file reapply | **PASS** |
| No auto likeness approval | **PASS** |
| No auto publication | **PASS** |

---

## Evidence class

| Class | Status |
|---|---|
| Production PostgreSQL verification | **PASS** |
| Application unit tests (CSV validation) | **PASS** (prior + suite) |
| Browser/UI import click-path | **NOT TESTED** |
| Production Storage HTTP | **NOT TESTED** (import does not upload evidence objects) |
