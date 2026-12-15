# P30.3.1 — Browser Regression Report

**Date:** 2026-12-15  
**App:** `http://127.0.0.1:3010` (`next dev`)  
**Script:** `scripts/p30-3-1-browser-regression.mjs`  
**Auth:** SSR cookie session (Super Admin / designated player) — not form bypass of authorization  
**Evidence:** `docs/product-development/P30-tcg/evidence/p30.3.1/`  
**Results JSON:** `.p30-3-1-browser-regression.json`

---

## Verdict: **PASS**

All required browser checks executed and passed.

---

## Matrix

| # | Check | Result | Evidence |
|---|---|---|---|
| 1 | Search `gill` → only matching records | **PASS** (2 of 65) | `admin-preview-gill-search.png` |
| 2 | Clear search restores records | **PASS** (65 of 65) | `admin-preview-cleared.png` |
| 3 | Combined filters (`gill` + Epic) | **PASS** (1 · Gill) | `admin-preview-combined-filters.png` |
| 4 | Spacing + readable highlights / more hint | **PASS** (57 “more” hints) | `admin-preview-spacing.png` |
| 5 | Mobile preview usable | **PASS** (65 cards @ 390×844) | `admin-preview-mobile.png` |
| 6 | Public gallery empty + dark theme | **PASS** | `public-gallery-dark-empty.png` |
| 7 | Non-admin blocked from admin | **PASS** | `nonadmin-admin-gate.png` |

---

## Public gallery notes

- Empty copy: “No published collectibles yet.”  
- No draft IGN leakage (`Gill` / `MortaL` / `JONATHAN` absent).  
- Shell uses `cx-public-shell` arena gradient; silver text confirmed.  
- Computed `backgroundColor` on `main` may read as transparent when only gradients are set — visual screenshot is authoritative for darkness.

---

## Automated companions

| Gate | Result |
|---|---|
| Vitest (incl. gallery-filter) | **75 PASS** |
| typecheck / eslint / build | **PASS** |
| Production Storage HTTP | **NOT TESTED** (out of scope) |
| Production DB mutations | **NOT TESTED** / not performed |

---

## Restrictions honored

No DB migrations, data changes, Storage tests/mutations, imports, likeness/publication changes, commits, pushes, or deployments.
