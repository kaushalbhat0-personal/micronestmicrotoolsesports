# P30.1-E1 — Design System Implementation Report

**Date:** 2026-12-14  
**Branch:** `feat/organiser-verification-discord`  
**HEAD (verified before + after):** `5dda71edcb52de61b4663d0bda74547cd4788afc`  
**Authorization:** UI-only design-system module. **No** DB, migrations, RPCs, consent, registry, Sharp PNG routes, Share Kit, projection, commit, push, or deploy.

---

## Verdict

**PASS (E1 local verification)**

Implemented the approved P30.1-D visual system as reusable React components under `src/features/tcg/`, with fictional fixtures, a development-only showcase at `/dev/tcg-design-system`, unit tests, typecheck, lint, and production build green. Stopped before E2.

---

## 1. Git status

### Before (captured at start)

| Item | Value |
|---|---|
| Branch | `feat/organiser-verification-discord` |
| HEAD | `5dda71edcb52de61b4663d0bda74547cd4788afc` |
| Pre-existing dirty | P15 Share Kit evidence PNGs, P15-E2E moderation PNGs, P22/P23 reports |
| Pre-existing untracked | P17 temp-users files, entire `docs/product-development/P30-tcg/` tree |

### After (E1 complete)

| Item | Value |
|---|---|
| HEAD | Unchanged (`5dda71e…`) |
| Unrelated dirty | **Preserved** (not staged, not reset) |
| New (this phase) | `src/features/tcg/**`, `src/app/dev/tcg-design-system/**`, `public/assets/tcg/fixtures/**`, `docs/.../P30_1_E1_IMPLEMENTATION_REPORT.md`, `docs/.../evidence/p30.1-e1/**` |
| Ops | No stage / commit / push / deploy |
| Side effect | `next-env.d.ts` briefly rewritten by `next dev`; **restored** to HEAD via checkout of that file only |

P30.1-A–D evidence directories were **not** modified.

---

## 2. Files changed / added (E1)

### Feature module — `src/features/tcg/`

| Path | Role |
|---|---|
| `index.ts` | Public barrel |
| `domain/rarity.ts` | Six-tier rarity maps + labels |
| `domain/card-family.ts` | Identity vs game + game types |
| `domain/dimensions.ts` | 750×1050 / 300×420 / 1500×2100 |
| `domain/identity-card.ts` | Identity view model + combat-key guard |
| `domain/game-card.ts` | Game view model + combat rail helper |
| `domain/mock-caption.ts` | Mandatory mock caption |
| `styles/tcg-card.css` | Scoped P30.1-D frame / foil / rarity CSS |
| `fixtures/artwork.ts` | Local public asset paths |
| `fixtures/identity-cards.ts` | Fictional identity samples |
| `fixtures/game-cards.ts` | Fictional character/tactical/support/event |
| `components/identity-card/identity-card.tsx` | Identity shell |
| `components/game-card/game-card.tsx` | Game shell |
| `components/card-back/card-back.tsx` | Card back |
| `components/rarity-frame/rarity-frame.tsx` | Rarity tag + comparison strip |
| `components/collection-card-thumbnail/…` | 300×420 thumb + locked state |
| `components/showcase/tcg-design-system-showcase.tsx` | Full board |
| `tests/*.ts(x)` | Domain + markup tests (20) |

### App orchestration

| Path | Role |
|---|---|
| `src/app/dev/tcg-design-system/page.tsx` | Dev-only showcase (`notFound()` when `NODE_ENV === "production"`) |

### Local fixture assets (copies of approved P30.1-D art)

| Path | Source |
|---|---|
| `public/assets/tcg/fixtures/tcg-art-*.jpg` | Copied from `evidence/p30.1-d/` (evidence left intact) |
| `public/assets/tcg/fixtures/tcg-card-back.jpg` | Same |

### Docs / E1 evidence

| Path | Role |
|---|---|
| `docs/product-development/P30-tcg/P30_1_E1_IMPLEMENTATION_REPORT.md` | This report |
| `docs/.../evidence/p30.1-e1/showcase-desktop-overview.png` | Capture |
| `docs/.../evidence/p30.1-e1/showcase-mobile-viewport.png` | Capture |
| `docs/.../evidence/p30.1-e1/capture-e1.mjs` | Playwright capture helper |

**Not touched:** `src/lib/share-kit/**`, `public-projection.ts`, `supabase/**`, auth, migrations, env.

---

## 3. Component architecture

```text
src/features/tcg/
  domain/          pure types + maps (no React)
  styles/          scoped .tcg-* CSS (P30.1-D port)
  fixtures/        fictional data + local art paths
  components/      IdentityCard | GameCard | CardBack | Rarity* | Thumbnail | Showcase
  tests/
  index.ts         barrel only

src/app/dev/tcg-design-system/page.tsx
  → orchestrates showcase only (dev)
```

- **Identity** and **Game** use separate view-model types; Identity cannot carry ATK/DEF/HP in its type or through `assertNoCombatStatsOnIdentity`.
- Logo via existing `FragixLogo` / `FRAGIX_LOGO_SRC` — unrecoloured, not duplicated as artwork.
- Rarity: frame + foil + gem + **text label** (+ Exclusive corners). Colour alone is insufficient.
- `prefers-reduced-motion`: foil opacity forced off.

---

## 4. Visual verification

| Check | Result |
|---|---|
| Six rarity tiers | Pass — strip + class modifiers `tcg-r-*` |
| Identity anatomy | Pass — name/handle/game/role/region/edition; no combat rail |
| Game anatomy | Pass — cost, type chip, ability, optional ATK/DEF/HP placeholders |
| Card back | Pass — fixture art + official logo overlay |
| Desktop presentation | Pass — showcase board (`showcase-desktop-overview.png`) |
| Mobile presentation | Pass — 390 collection mock + mobile viewport capture |
| Thumbnails | Pass — 300×420 + rarity text captions + locked slot |
| Share Kit unchanged | Pass — no file diffs under `src/lib/share-kit` |
| P30.1-D evidence intact | Pass — not overwritten |

**Showcase URL (local):** `http://localhost:<port>/dev/tcg-design-system`  
**Production:** route returns 404 via `notFound()`.

### Comparison to P30.1-D

| Aspect | Alignment |
|---|---|
| Dimensions 750×1050 / 300×420 | Matched |
| Arena / saffron / silver / rarity chrome | Matched (CSS port) |
| Family split | Matched |
| Artwork | Reused approved P30.1-D fixture JPGs |
| Foil | CSS simulation (same as D) — not physical print foil |

### Deviations / notes

1. Showcase lives under site shell (`SiteHeader`/`SiteFooter` from root layout) — cards themselves match D; page chrome is app chrome, not part of the card system.  
2. React `next/image` for art (unoptimized) instead of raw `<img>` — visual parity intended.  
3. Exclusive sample on identity uses Aarav art recoloured chrome only (fixture economy) — same pattern as D board.  
4. No Sharp / PNG export in E1 (by design).

---

## 5. Tests and commands

| Command | Result |
|---|---|
| `npm run typecheck` | **Pass** |
| `npm test -- src/features/tcg` | **Pass** — 4 files, **20** tests |
| `npx eslint src/features/tcg/**/*.{ts,tsx} src/app/dev/tcg-design-system/page.tsx` | **Pass** (exit 0) |
| `npm run build` | **Pass** (Next 16.4.6) |
| Playwright capture `capture-e1.mjs` against local dev | **Pass** — two PNGs written |

### Test coverage

- Rarity mapping (6 tiers, cosmetic copy)  
- Family separation + fixture domain shapes  
- Identity rejects combat keys; game fixtures distinct  
- Markup: identity has no ATK/DEF/HP; game has placeholders; rarity strip text; card back a11y; locked thumb  

**Unrelated pre-existing dirty files** were not executed as test targets and remain untouched.

Focused Playwright **e2e suite** (`npm run test:e2e`) was not expanded with a permanent e2e spec in E1; visual smoke used the isolated capture script above.

---

## 6. Safety confirmation

Confirmed for E1:

- No database / Supabase / migration / RPC changes  
- No authentication or consent implementation  
- No card registry or collection persistence  
- No Sharp PNG export endpoints  
- No Share Kit changes  
- No public projection changes  
- No new npm dependencies  
- No feature-flag production activation  
- No commit, push, or deploy  
- Approved P30.1-D evidence not modified  

---

## 7. Recommendation / stop

E1 is complete for local UI design-system adoption.

**STOP.** Do not begin **P30.1-E2** (consent / registry / migrations) without explicit approval.
