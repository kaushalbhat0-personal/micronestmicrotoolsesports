# P30.2-A — Collectibles Implementation Roadmap

**Date:** 2026-12-15  
**Mode:** Phased plan only. No implementation in this phase.  
**Baseline:** HEAD `5dda71e…`; production migration head `20261214000003`.

---

## 1. Goals by horizon

| Horizon | Outcome |
|---|---|
| Near | Curated historical subjects + permissions + community gallery reuse of E2 cards |
| Mid | Public collectibles gallery/detail + deterministic PNG |
| Later | Esports event history warehouse + verified stats highlights |
| Out of scope | Gameplay, XP, trading, blockchain, scraping likenesses |

---

## 2. Phase plan

### Phase P30.2-B — Subject registry & permissions (schema + Super Admin MVP)

**Deliver**

- Migrations: `historical_players`, `collectible_subjects`, `identity_claims`, `subject_merge_candidates`, `likeness_permissions`, `collectibles_runtime`, `collectible_curation_audit`
- Private storage bucket + policies for permission evidence
- Super Admin RPCs (DEFINER, empty `search_path`, `is_super_admin()` assert)
- Minimal Super Admin UI: create/search historical players, attach permissions, approve/deny
- Auto or manual create of community `collectible_subjects` rows for existing `user_id`s (no profile duplication)

**Explicitly not in B**

- Public gallery routes  
- Match stats  
- PNG export  
- Claims self-serve (admin-only link is enough)

**Exit criteria**

- RLS denies client curated writes  
- Permission evidence inaccessible to anon  
- Duplicate search usable before insert  

---

### Phase P30.2-C — Publications & public readers

**Deliver**

- `collectible_publications` + `publication_versions`
- Edition strategy decision executed (extend `tcg_editions` **or** `collectible_editions`)
- Public DEFINER readers with allowlists (community + historical)
- Routes: `/collectibles`, `/collectibles/[slug]` (orchestration-only pages)
- Wire community published face to E2 gates + optional `tcg_card_id`
- Wire historical face to publication + permission gates
- Reuse `features/tcg` visual components for both kinds via `CollectibleCardViewModel`

**Exit criteria**

- Projection freeze tests for new allowlists  
- Withdraw participation / revoke permission → public zero rows  
- No UUID/email/evidence leakage tests  

---

### Phase P30.1-E3 / P30.2-C.1 — Deterministic PNG

**Deliver**

- Server Sharp pipeline consuming **only** `CollectibleCardViewModel`
- `content_hash` on publication versions
- Cache purge hooks on consent withdraw, permission revoke, avatar change
- Do **not** fork Share Kit 1080² as collectible master

**Exit criteria**

- Same ViewModel bytes for interactive + PNG (hash stable given inputs)  
- Official logo unrecoloured  

---

### Phase P30.2-D — Esports history & provenance

**Deliver**

- `esports_events`, event teams, roster slots, participations
- `data_sources`, `provenance_links`, `subject_achievements`
- Super Admin forms for event + participation entry
- Detail page history sections with verification labels

**Exit criteria**

- No statistic shown as verified without provenance  
- Optional link to FRAGIX `tournaments.id` without coupling lifecycles  

---

### Phase P30.2-E — Match facts & richer highlights (optional)

**Deliver**

- `match_stat_facts` allowlisted keys  
- Aggregate methods documented  
- Gallery highlight composer from verified facts only  

**Exit criteria**

- Estimated/incomplete never silently look verified  

---

### Phase P30.2-F — Claims UX (optional)

**Deliver**

- Player-initiated claim RPC + review queue  
- Still no public creation of historical players  

---

## 3. Recommended migration sequence

```text
P30.2-B1  subjects + historical + runtime + audit
P30.2-B2  likeness_permissions + storage
P30.2-C1  editions decision + publications + versions
P30.2-C2  public readers + grants
P30.2-D1  esports_events + teams + participations
P30.2-D2  provenance + achievements
P30.2-E1  match_stat_facts (optional)
```

Apply only under explicit product-owner authorization per migration. Prefer local verify then production, one version at a time (E2-P precedent).

---

## 4. Application architecture (when coding starts)

```text
src/features/collectibles/
  domain/          # ViewModel, gates, verification enums
  schemas/         # Zod for admin inputs
  server/          # RPC wrappers; requireSuperAdmin at boundary
  components/      # thin adapters over features/tcg visuals
  tests/

src/app/collectibles/                 # public orchestration
src/app/workspace/admin/collectibles/ # Super Admin curation
```

Dependency direction: `app → features/collectibles → features/tcg (public barrel) + player-profile public barrels`.  
Forbidden: collectibles importing player-profile private servers; widening `PUBLIC_PROJECTION_COLUMNS`.

---

## 5. Test strategy

| Lane | Focus |
|---|---|
| Unit | Gate matrices, allowlists, ViewModel mapping |
| Static SQL | DEFINER search_path, revoke/grant, no client writes |
| Integration | Consent/permission fail-closed; Super Admin vs player |
| Production | Authorized apply + designated test account; never print secrets |

---

## 6. Dependencies & prerequisites

| Prerequisite | Status |
|---|---|
| P30.1-E2 registry in production | **Done** (`20261214000003`) |
| P30.1 visual system (E1 components) | Present locally |
| Sharp export (E3) | Not done — required for PNG parity |
| Discoverable test account for community public tests | **Blocked previously** — owner must enable discoverability for prod account verification |
| Legal template for likeness permission | Product/legal input |

---

## 7. Effort sketch (indicative)

| Phase | Rough size | Risk |
|---|---|---|
| B Subject + permissions | M | Legal/evidence handling |
| C Publications + public UI | M | Projection leaks |
| E3 PNG | M | Render parity |
| D Event history | L | Data quality / provenance discipline |
| E Match facts | L | Scope creep into “stats platform” |

---

## 8. First implementation recommendation

**Start with P30.2-B only** after PO answers:

1. Gallery path naming (`/collectibles`?).  
2. Extend `tcg_editions` vs new edition table.  
3. Community gallery inclusion rule (auto if E2 public gates pass?).  
4. Permission evidence minimum bar.  

Do not begin match-stat modeling until B/C publication gates exist.

---

## STOP

Roadmap only. No code, migrations, commits, or deploys in P30.2-A.
