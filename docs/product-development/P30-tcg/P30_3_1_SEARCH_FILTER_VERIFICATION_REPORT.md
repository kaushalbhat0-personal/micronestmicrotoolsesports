# P30.3.1 — Search & Filter Verification Report

**Date:** 2026-12-15  
**Dataset under test:** `indian_pubg_bgmi_legends_2018_2026.csv` (65 rows, SHA `0A944840…5FAA9E`)  
**Implementation:** `src/features/collectibles/domain/gallery-filter.ts`  
**UI:** `GalleryClient` → `filterCollectibleCards`

---

## Verdict: **PASS**

---

## Root cause (P30.3 finding)

Filter logic already existed, but:

1. Playwright `fill("gill")` did not reliably prove React state updates (count stayed 65).  
2. Substring search on highlights could inflate matches for exact IGN queries (e.g. `MortaL` also hit highlight text).

## Fix

1. Extract pure `filterCollectibleCards` (testable without DOM).  
2. **Exact IGN** (case-insensitive) takes priority when any faceted card’s IGN equals the needle; otherwise substring across IGN / title / team / game / era / rarity / highlights.  
3. Dual `onChange` + `onInput`, Clear control, and `data-testid="collectibles-result-count"` bound to filtered length.

---

## Automated tests (dataset-backed)

Suite: `src/features/collectibles/tests/gallery-filter.test.ts` — **11/11 PASS**

| Case | Expected (from CSV) | Result |
|---|---|---|
| Load 65 cards | 65 | **PASS** |
| Exact IGN `MortaL` | 1 (`MortaL`) | **PASS** |
| Case-insensitive `gill` | 2 (`Gill`, `GiLL`) | **PASS** |
| Partial `flank` | ≥1, all contain flank | **PASS** |
| No-result `zzznomatchxyz` | 0 | **PASS** |
| Clear after `gill` | 65 | **PASS** |
| Game = BGMI / PUBG Mobile | 65 | **PASS** |
| Era = sample era | >0 and <65 | **PASS** |
| Rarity = Mythic Icon | >0 and <65 | **PASS** |
| Combined `gill` + Epic | 1 (`Gill`) | **PASS** |
| Count for `GILL` | 2 | **PASS** |

---

## Browser confirmation

Evidence: `evidence/p30.3.1/admin-preview-gill-search.png`, `…-cleared.png`, `…-combined-filters.png`  
JSON: `.p30-3-1-browser-regression.json`

| Check | Observed |
|---|---|
| Search `gill` | Showing **2 of 65**; 2 cards (Gill / GiLL) |
| Clear | Showing **65 of 65** |
| `gill` + Rarity Epic | Showing **1 of 65**; `data-ign=Gill` |

---

## Residual notes

- CSS `text-transform: uppercase` makes both Gill and GiLL render as “GILL” on the card face; distinction remains via signature title, era, team, and slug.  
- Storage HTTP / production SQL mutations: **NOT TESTED** (forbidden this pass).
