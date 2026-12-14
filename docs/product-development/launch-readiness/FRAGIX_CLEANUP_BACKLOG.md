# FRAGIX Cleanup Backlog

**Date:** 2026-11-30  
**Goal:** Make existing product clean and credible for first-user acquisition — **not** expand feature surface.  
**Constraint:** Preserve P26 analytics, P27.1 organiser create, MicroNest workspace, RLS, and write kill-switches unless a later milestone explicitly enables them.

---

## Priority legend

| Priority | Meaning |
|---|---|
| **P0** | Must complete before public acquisition push |
| **P1** | Should complete in first cleanup sprint after P0 |
| **P2** | Polish / metrics / optional |

**Complexity:** S ≤ 0.5d · M ≈ 1–2d · L ≈ 3–5d (engineering estimate, single focused agent/dev)

---

## Ordered tasks

### P0-1 — Honest organiser acquisition copy

| | |
|---|---|
| **Problem** | Home/hero/organiser pathway promise “Host a tournament” / “List competitions” while tournament writes are OFF |
| **Action** | Rewrite CTAs and pillar copy to “Create organiser workspace” / “Organiser identity”; remove publish promises |
| **Touches** | `organiser-pathway.tsx`, home hero CTAs, any signup intent microcopy |
| **Depends on** | None |
| **Acceptance** | No primary CTA implies tournament create/publish is available; still routes to organiser signup/onboarding |
| **Complexity** | S |

### P0-2 — Hide or defer News in primary navigation

| | |
|---|---|
| **Problem** | `/news` is a full directory UI without migrated ArticleReader RPCs |
| **Action** | Remove `/news` from header + footer primary links; optional single deferred page with CTA to tournaments/players |
| **Touches** | `site-header-shell.tsx`, `site-footer.tsx`, optionally `news/page.tsx` messaging |
| **Depends on** | None |
| **Acceptance** | Anon users cannot stumble into an empty “Stories” product via primary nav; no fake articles |
| **Complexity** | S |

### P0-3 — Tournament create honesty in organiser workspace

| | |
|---|---|
| **Problem** | Deep links to `/workspace/organizer/tournaments/new` show a full form that cannot save |
| **Action** | Prefer: keep forthcoming nav non-linking; redirect `tournaments/*` workspace routes to overview with one clear “Coming in next release” panel **or** collapse form to read-only notice (no Save affordance) |
| **Touches** | `workspace-nav.tsx`, tournament new/edit/list pages, boundary copy |
| **Depends on** | None (do **not** flip `TOURNAMENT_WRITES_ENABLED`) |
| **Acceptance** | Users cannot believe a draft was saved; MicroNest/overview still works |
| **Complexity** | S–M |

### P0-4 — Empty-state audit for directories

| | |
|---|---|
| **Problem** | Empty players/teams/tournaments can look broken |
| **Action** | Ensure each public directory has one clear empty state + next action (create profile / create team / check back) |
| **Touches** | Directory result components |
| **Depends on** | Optional prod inventory check |
| **Acceptance** | Zero results ≠ error UI; mobile readable |
| **Complexity** | S |

### P0-5 — Independent analytics consent verification

| | |
|---|---|
| **Problem** | Consent was submitted in organiser session; emit/persistence not independently re-verified |
| **Action** | Read-only/prod smoke: accept → cookie + DB row; emit allowlisted event; decline → no collection |
| **Touches** | Evidence only (no product change unless defect found) |
| **Depends on** | Authorized test identity |
| **Acceptance** | Written evidence in P26/P27 notes; fix only if broken |
| **Complexity** | S |

---

### P1-1 — Hide team Apply CTA

| | |
|---|---|
| **Action** | Remove/disable-visible “Apply (unavailable)” from public team profiles until applications table exists |
| **Acceptance** | No dead apply control |
| **Complexity** | S |

### P1-2 — Mobile account nav: Organiser workspace

| | |
|---|---|
| **Action** | Parity with desktop Account menu — link `/workspace/organizer` |
| **Acceptance** | Signed-in mobile users reach organiser workspace without desktop |
| **Complexity** | S |

### P1-3 — Gate inert moderation shells

| | |
|---|---|
| **Action** | Require super-admin (or moderator role if/when defined) for `/workspace/moderation` non-ownership pages; keep BGMI ownership as-is |
| **Acceptance** | Normal signed-in users get forbidden/sign-in, not a disabled fake console |
| **Complexity** | S |

### P1-4 — Align player discoverability copy with gates

| | |
|---|---|
| **Action** | Document and display: directory needs ownership eligibility; share URL may differ — make UI accurate |
| **Acceptance** | Settings + `/players` lede match RPC behaviour |
| **Complexity** | S–M |

### P1-5 — Team roster UX honesty

| | |
|---|---|
| **Action** | Keep add-member; clearly state remove/captain/transfer unavailable; hide disabled faux controls |
| **Acceptance** | No implied full roster admin |
| **Complexity** | S |

### P1-6 — Articles workspace unlink

| | |
|---|---|
| **Action** | Ensure no signed-in marketing path promotes `/workspace/articles` |
| **Acceptance** | Unreachable from primary IA |
| **Complexity** | S |

### P1-7 — Responsive smoke on cleaned surfaces

| | |
|---|---|
| **Action** | 1440/1024/768/390/375/320 overflow check on home, onboarding, directories, organiser workspace, tools |
| **Acceptance** | No horizontal overflow; CTAs ≥44px |
| **Complexity** | S |

---

### P2-1 — Tools `tool_completed` parity

Instrument roster + tie-break runners like prize-pool (consent-aware).

### P2-2 — Sitemap strategy revisit

Decide whether to expand beyond `/` + `/about` after content quality exists.

### P2-3 — Community destination

Only after a real Discord (or equivalent) exists — then add CTA.

---

## Explicit non-goals (this backlog)

- Enabling `TOURNAMENT_WRITES_ENABLED` / `MODERATION_WRITES_ENABLED` / `ORGANIZER_WRITES_ENABLED`  
- Building native registration  
- Shipping org/brand discovery  
- Expanding tool catalog  
- Rewriting P27.1 RPC  
- Production data seeding unless separately authorized  

---

## Suggested milestone packaging

### Milestone L0 — “Honesty cut” (P0-1…P0-4)

**Exit:** Public marketing and nav match what works; tournament create cannot be mistaken for live; news not primary.

### Milestone L1 — “Friction cut” (P1-1…P1-7 + P0-5)

**Exit:** Signed-in IA clean; team/moderation honesty; discoverability copy accurate; analytics verified.

### Milestone L2 — Traction ops (separate product decision)

Enable tournament draft + external URL + moderated publish (P27.2+) — **only after** L0/L1 and capacity for moderation.

---

## Dependency graph (cleanup only)

```
P0-1 copy honesty ──┐
P0-2 hide news ─────┼──► L0 complete ──► public acquisition OK
P0-3 tournament UX ─┤
P0-4 empty states ──┘
         │
         ▼
P1-* friction + P0-5 analytics verify ──► L1 complete
         │
         ▼
(product decision) P27.2 write enablement — out of cleanup scope
```

---

## Safeguards checklist (every cleanup PR)

- [ ] No RLS weakening  
- [ ] No write-switch flips unless milestone explicitly authorizes  
- [ ] MicroNest Services organiser still accessible  
- [ ] P27.1 create path still works  
- [ ] No secrets in reports  
- [ ] No `git add .`  
- [ ] Tests for copy/nav regressions where existing patterns exist  
