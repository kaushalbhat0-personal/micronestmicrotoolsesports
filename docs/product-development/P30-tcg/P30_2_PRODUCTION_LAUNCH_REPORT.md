# P30.2 — One-Pass Collectibles Production Launch Report

**Date:** 2026-12-15  
**Branch:** `feat/organiser-verification-discord`  
**Git HEAD:** `5dda71edcb52de61b4663d0bda74547cd4788afc`  
**Project:** `knniommcyyhbyiwljisk`  
**Commit / push / deploy:** **Not performed**

---

## Verdict: **CONDITIONAL PASS**

Production received revised **B** + **B1**, imported **65** draft historical players with **195** `imported_unverified` claims, and admin-preview card UI is implemented. Public gallery correctly shows **zero** published historical cards. Production Storage HTTP actor-matrix verification remains **NOT TESTED** (deferred earlier; not re-executed in this pass).

---

## What was applied to production

| Step | Result |
|---|---|
| Revised B `20261215000001` SHA `EFA408…8BC926` | **Applied** (isolated push; dry-run showed B only) |
| B1 `20261215000002` SHA `AADA2B…6A38B7` | **Applied** after B verification |
| Remote migration head | **`20261215000002`** |
| Historical CSV import | **Applied** via Super Admin session RPC (see import report) |
| Likeness auto-approve / publish | **None** |
| Commits / push / deploy | **None** |

---

## Acceptance checklist

| # | Criterion | Status |
|---|---|---|
| 1 | Revised B applied and verified | **PASS** |
| 2 | B1 applied and verified | **PASS** |
| 3 | 65 dataset records imported | **PASS** |
| 4 | 195 claims remain unverified | **PASS** |
| 5 | Zero historical auto-published | **PASS** (65 draft / 0 published) |
| 6 | Zero likeness auto-approved | **PASS** |
| 7 | Gill + GiLL retained separately | **PASS** |
| 8 | Super Admin can preview all 65 cards | **PASS** (code + SA list probe of 65; UI at `/workspace/admin/collectibles/preview`) |
| 9 | Neutral photo placeholders | **PASS** |
| 10 | Public gallery only eligible published | **PASS** (empty; none published) |
| 11 | Community consent/discoverability unchanged | **PASS** (no TCG consent migrations/code changes in this pass) |
| 12 | No private fields in public APIs | **PASS** (unit projection tests; public route returns empty set) |
| 13 | Owner Storage policies intact | **PASS** (PostgreSQL policy inspection) |
| 14 | No unintended data/policy changes | **PASS** within launch scope |

---

## Test class distinction

| Class | Result |
|---|---|
| Production PostgreSQL verification | **PASS** — migrations, counts, drafts, claims, policies |
| Production Storage HTTP verification | **NOT TESTED** — no JWT upload/download/signed-URL matrix this pass |
| Application unit tests | **PASS** — collectibles Vitest 59+; routes audit |
| Browser/UI tests | **NOT TESTED** — no Playwright/browser run |
| Static Storage path policy tests | **PASS** — exact-path helper matrix |

---

## Admin preview accessibility

- Route: `/workspace/admin/collectibles/preview` (gated by `gateAdminPage` / `requireSuperAdmin`)
- Detail: `/workspace/admin/collectibles/preview/[slug]`
- Production SA session probe: `historical_players` count **65**; join to `collectible_subjects` **ok**
- Cards render with neutral SVG placeholder (`/assets/collectibles/portrait-placeholder.svg`) and draft/unverified banners

**Note:** App must be running against this Supabase project for the UI to load live data. This launch did **not** deploy.

---

## Residual / follow-ups

1. Production Storage HTTP verification after B (exact evidence paths) still deferred.  
2. Public historical gallery has no anon-readable DEFINER RPC yet — empty gallery is correct while unpublished; a future public reader RPC is needed before published cards can appear for anonymous users under RLS.  
3. Dirty/untracked local work preserved; no commit.

---

## Related reports

- `P30_2_HISTORICAL_IMPORT_VERIFICATION_REPORT.md`
- `P30_2_COLLECTIBLES_UI_REPORT.md`
- `P30_2_SECURITY_REGRESSION_REPORT.md`
- Import evidence JSON: `.p30-2-prod-import-results.json` (no secrets)
