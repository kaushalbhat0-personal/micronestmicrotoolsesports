# P30.2-B1 — Data Dictionary (Historical Import)

**Date:** 2026-12-15  
**Scope:** CSV fields + B1 tables. Not a public API contract.

---

## 1. CSV source columns

| Column | Type (source) | Stored as | Public? | Notes |
|---|---|---|---|---|
| player_id | string | `historical_players.source_player_id` + raw | No | External seed id; unique when present |
| ign | string | `display_name` / normalized name | Future allowlist only | Not unique real-world identity |
| real_name | string | `historical_players.real_name` + raw | **No** | Admin curation |
| dob | date string | `date_of_birth` + raw | **No** | Never public by default |
| era | string | `era_label` + raw | Future allowlist | Free text |
| status | string | `competitive_status` + raw | Future allowlist | ≠ publication lifecycle |
| primary_role | string | column + raw | Future allowlist | |
| secondary_role | string | column + raw | Future allowlist | |
| current_or_last_team | string | column + raw | Future allowlist | |
| notable_teams | CSV list | `text[]` + raw | Future allowlist | Split on comma |
| major_tournaments_won | text | achievement claim | Claim only | `imported_unverified` |
| individual_awards | text | achievement claim | Claim only | |
| career_highlights | text | achievement claim (+ short_bio seed) | Claim only | |
| combined_kills | number | stat snapshot | Approx only | Not official totals |
| combined_damage | number | stat snapshot | Approx only | |
| avg_survival_time | `mm:ss` | snapshot (seconds normalized) | Approx only | |
| total_survival_minutes | number | snapshot | Approx only | |
| signature_card_title | string | editorial column | Editorial | Not auto-publish |
| rarity_tier | string | `proposed_rarity_tier` | Editorial | Not power/skill |
| striking_rating | 1–99 | **raw only** | **No** | Not mapped to ability |
| survival_rating | 1–99 | **raw only** | **No** | |
| igling_rating | 1–99 | **raw only** | **No** | |
| clutch_rating | 1–99 | **raw only** | **No** | |
| legacy_impact_rating | 1–99 | **raw only** | **No** | |

---

## 2. Verification states

Used on historical players, stat snapshots, and achievement claims:

| State | Meaning |
|---|---|
| `imported_unverified` | Imported from dataset; not individually verified |
| `under_review` | Super Admin reviewing |
| `verified` | Explicitly verified |
| `disputed` | Contested |
| `rejected` | Rejected as incorrect |

Independent of publication lifecycle (`draft` → `published`).

---

## 3. Tables added/extended in B1

### `collectible_import_batches`
Batch metadata: filename, SHA-256, version, counts, provenance, status (`previewed`/`applied`/…).

### `collectible_import_raw_rows`
Immutable per-row `raw_payload` JSONB including subjective ratings. Admin SELECT only.

### `historical_player_stat_snapshots`
Metric key ∈ {combined_kills, combined_damage, avg_survival_time, total_survival_minutes}; original + normalized; `is_approximate=true` by default.

### `historical_player_achievement_claims`
`claim_kind` ∈ {major_tournaments_won, individual_awards, career_highlights}; free-text claims.

### `historical_players` (extended)
Private/admin curation attributes listed above; `verification_state` default `imported_unverified`.

---

## 4. Open decisions

1. Whether `real_name` may ever appear on a public tribute card (default: no).  
2. Whether approximate stats may appear with an explicit “estimate” label in a future publication phase.  
3. How to resolve the 2 duplicate warnings from the integration apply run.  
4. When/if per-player Liquipedia/eSportStats URLs are attached as provenance evidence.
