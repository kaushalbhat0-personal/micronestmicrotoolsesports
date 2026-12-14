# P30.2-B1 — Dataset Import Report

**Date:** 2026-12-15  
**Source file:** `docs/product-development/P30-tcg/datasets/indian_pubg_bgmi_legends_2018_2026.csv`  
**Original attachment preserved** (byte-identical copy; no silent edits).  
**SHA-256:** `0A944840062AAE7A685B7548F972187FDDEB094AC83858180D7198E5CD5FAA9E`

---

## CSV validation summary

| Check | Result |
|---|---|
| Encoding | UTF-8 (no BOM required; BOM stripped if present) |
| Delimiter | `,` with quoted fields |
| Header row | 24 columns — **exact match** to expected schema |
| Data rows | **65** |
| Valid rows | **65** |
| Invalid rows | **0** |
| Duplicate `player_id` | **none** |
| Colliding normalized IGNs (in-file) | **none** |
| DOB format | `YYYY-MM-DD` (all present) |
| Survival time | `mm:ss` (parseable) |
| Numeric kills/damage/minutes | parseable integers |
| Rarity values observed | Mythic Icon, Legendary, Epic, Rare (editorial labels) |
| Status values | Active / Inactive / Retired variants (free text) |

---

## Import batch (integration apply)

| Field | Value |
|---|---|
| Dry-run | No durable writes; would create 65 |
| Applied batch | created in embedded-postgres verify run |
| Created draft historical players | **65** |
| Reused by `source_player_id` | **0** |
| Duplicate warnings | **2** (review flags; **no merge**) |
| Published | **0** |
| Achievement claims | **195** all `imported_unverified` |
| Verified achievements | **0** |
| Stat snapshots | approximate metrics only; `imported_unverified` |
| Subjective ratings | raw JSON only (65 rows retain ratings keys) |

Idempotency: second apply of same SHA → `skipped_existing_batch = true`, still 65 source-linked players.

---

## Provenance limitations

Dataset-level statement (stored on batch):

> Combined career aggregates are standardized Tier-1/A-Tier and major-finals estimates derived from Liquipedia and eSportStats tournament records.

This is **not** proof that every player or every statistic was independently verified. No player-specific Liquipedia URLs were fabricated. Claims remain `imported_unverified` until Super Admin review.

---

## Normalization rules

| Source | Normalized |
|---|---|
| IGN | trim → collapse spaces → lower (`collectibles_normalize_display_name`) |
| `avg_survival_time` `mm:ss` | seconds (`normalized_value`), unit `mm:ss` |
| kills / damage / minutes | numeric when `^\d+(\.\d+)?$` |
| notable_teams | split on `,` → `text[]` |
| slug | from IGN; uniqueness suffix if needed |
| publication status | always `draft` on import |
| verification_state | `imported_unverified` |

Original CSV cells preserved unchanged in `collectible_import_raw_rows.raw_payload`.

---

## Duplicate review summary

- No in-file duplicate `player_id`.
- No in-file colliding normalized IGNs.
- Apply reported **2** duplicate warnings (normalized-name proximity vs existing admin fixture / intra-pass checks) — **manual Super Admin review required**; identities were **not** merged.

---

## Fields excluded from public presentation

- `dob` / `date_of_birth`
- `real_name` (admin curation only in B1)
- All subjective ratings (`striking_rating`, `survival_rating`, `igling_rating`, `clutch_rating`, `legacy_impact_rating`)
- Raw import payloads, curator/decision notes, evidence paths
- Approximate stats must be labeled as estimates if ever published later (not enabled in B1)

---

## Product gates not opened

No likeness permission approval, no tribute publication, no public gallery, no card URLs, no trading, no gameplay, no auto-merge, no scraping.
