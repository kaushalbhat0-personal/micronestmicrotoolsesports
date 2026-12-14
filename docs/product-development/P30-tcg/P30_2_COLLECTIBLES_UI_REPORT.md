# P30.2 — Collectibles UI Report

**Date:** 2026-12-15  
**Mode:** Code delivered locally. **No deploy.** Production data is available to a running app pointed at `knniommcyyhbyiwljisk`.

---

## Verdict: **CONDITIONAL PASS**

Admin curation + draft card preview + public gallery shell are implemented. Browser/UI E2E was **NOT TESTED**. Public gallery is intentionally empty (zero published historical cards).

---

## Surfaces

| Route | Audience | Behavior |
|---|---|---|
| `/workspace/admin/collectibles` | Super Admin | Import panel, searchable/filterable historical queue (IGN/real name, game, era, rarity, review), status controls, permissions, community subject |
| `/workspace/admin/collectibles/preview` | Super Admin | Grid of all draft cards with filters; draft/unverified banners |
| `/workspace/admin/collectibles/preview/[slug]` | Super Admin | Large card detail |
| `/collectibles` | Public | Gallery of **published + permissioned** cards only (currently empty) |
| `/collectibles/[slug]` | Public | Detail for eligible public cards only |

---

## Canonical card

| Item | Detail |
|---|---|
| Component | `src/features/collectibles/components/collectible-card.tsx` |
| Contract | `CollectibleCardViewModel` in `domain/card-model.ts` |
| Visual | Graphite/silver, saffron accents, navy frame inset, FRAGIX logo unchanged, 5:7 ratio |
| Photo | Neutral SVG placeholder; replaceable without redesign |
| Admin vs public | Admin shows draft/unverified banners; public omits drafts |

**Not shown on cards:** DOB, private real name, subjective 1–99 ratings, unverified achievements as verified, private evidence, internal UUIDs.

---

## Data wiring

- Admin list: session client + RLS (`listHistoricalAdminRows`) — production probe returned **65** rows.  
- Public list: `listPublicCollectibleCards` requires `status=published` and approved `name` + `tribute_publication` permissions.  
- Residual: anon RLS still blocks direct table reads; until a public DEFINER reader exists, anonymous gallery stays empty even after publish unless SA session is used. Documented in launch report.

---

## Evidence class

| Class | Status |
|---|---|
| Application unit tests | **PASS** (card projection + collectibles suite) |
| Production PostgreSQL (list join) | **PASS** (SA probe) |
| Browser/UI tests | **NOT TESTED** |
| Responsive visual QA | **NOT TESTED** (CSS mobile-first grid present) |
| Production Storage HTTP | **NOT TESTED** |
