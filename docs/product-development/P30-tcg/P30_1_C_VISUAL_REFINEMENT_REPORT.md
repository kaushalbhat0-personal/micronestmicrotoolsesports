# P30.1-C — TCG Visual Refinement Report

**Date:** 2026-12-14  
**Branch:** `feat/organiser-verification-discord` (`5dda71e`)  
**Mode:** Isolated visual exploration only. **No** production `src/` changes, DB, migrations, Storage, auth, commit, push, or deploy.  
**Inputs:** P30.1-A audit, P30.1-B approved profile-card benchmark, FRAGIX brand tokens + unrecoloured official logo.

All characters and stats/abilities are **fictional placeholders**. Caption on every visual:

> MOCKUP — Fictional identity. Not a real player. Not an official card.

---

## Verdict

**PASS (visual exploration) — awaiting human approval**

The refinement shifts FRAGIX TCG from “premium identity profile card” (P30.1-B) to a **commercial collectible TCG face**: large full-art character windows, rarity frames, ability panels, and ATK/DEF/HP stat rails. Master outer size remains **750 × 1050 (5:7)**; internal proportions now prioritize artwork (~70% height) over side-by-side profile layout.

Implementation of gameplay, balance, or app components is **not** authorized by this report.

---

## 1. Files created

| Path | Role |
|---|---|
| `docs/product-development/P30-tcg/evidence/p30.1-c/tcg-board.html` | Isolated TCG artboard |
| `docs/product-development/P30-tcg/evidence/p30.1-c/capture-tcg.mjs` | Playwright capture |
| `docs/product-development/P30-tcg/evidence/p30.1-c/tcg-art-aarav.jpg` | Fictional Standard art |
| `docs/product-development/P30-tcg/evidence/p30.1-c/tcg-art-riya.jpg` | Fictional Rare art |
| `docs/product-development/P30-tcg/evidence/p30.1-c/tcg-art-veda.jpg` | Fictional Legendary art |
| `docs/product-development/P30-tcg/evidence/p30.1-c/tcg-card-back.jpg` | Card-back exploration |
| `docs/product-development/P30-tcg/evidence/p30.1-c/fragix-logo.png` | Official logo copy (unrecoloured) |
| `docs/product-development/P30-tcg/evidence/p30.1-c/card-standard-750x1050.png` | Direction A capture |
| `docs/product-development/P30-tcg/evidence/p30.1-c/card-rare-750x1050.png` | Direction B capture |
| `docs/product-development/P30-tcg/evidence/p30.1-c/card-legend-750x1050.png` | Direction C capture |
| `docs/product-development/P30-tcg/evidence/p30.1-c/card-back-750x1050.png` | Card back capture |
| `docs/product-development/P30-tcg/evidence/p30.1-c/thumbnails-row.png` | Thumbnail set |
| `docs/product-development/P30-tcg/evidence/p30.1-c/collection-mobile-390.png` | Mobile collection grid |
| `docs/product-development/P30-tcg/evidence/p30.1-c/share-1080x1080.png` | Share composition |
| `docs/product-development/P30-tcg/evidence/p30.1-c/rarity-comparison.png` | Rarity swatches |
| `docs/product-development/P30-tcg/evidence/p30.1-c/tcg-board-overview.png` | Full board |
| `docs/product-development/P30-tcg/P30_1_C_VISUAL_REFINEMENT_REPORT.md` | This report |

**Modified:** none under `src/`, `supabase/`, or app config. Dirty unrelated P15/P22/P23/temp-user files left untouched.

---

## 2. Three visual directions (screenshots)

### A — Standard / Common (silver + saffron)

`evidence/p30.1-c/card-standard-750x1050.png`

- Silver/graphite frame with saffron inner pinstripe  
- Dynamic full-art Aarav Kole (Entry Fragger)  
- Clean ability panel + ATK/DEF/HP  
- Premium but restrained  

### B — Rare (controlled purple/blue energy)

`evidence/p30.1-c/card-rare-750x1050.png`

- Violet frame + subtle foil wash  
- Riya Ember (IGL) with energy-shard composition  
- Stronger rarity badge / level gem  

### C — Legendary (gold prestige)

`evidence/p30.1-c/card-legend-750x1050.png`

- Gold metallic frame + soft foil  
- N. Veda (Pioneer Coach) with laurel/light prestige art  
- Highest visual weight without neon spam  

Also delivered: card back, thumbnails, mobile grid, 1080 share, rarity strip.

---

## 3. Design decisions and trade-offs

| Decision | Rationale | Trade-off |
|---|---|---|
| Keep **750×1050** outer master | Matches P30.1-B lock; print/share pipeline continuity | Internal layout changes more than outer size |
| Art window dominates (~top 70%) | Reads as TCG, not LinkedIn profile | Less room for long bio / region stacks |
| Bottom info rail (name → ability → stats) | Readable gameplay hierarchy | Text must stay short for mobile |
| Rarity via frame + gem + foil, not layout rewrite | Reusable components later | Rare purple is exploratory — may need brand governance |
| ATK/DEF/HP as **placeholders** | Shows commercial TCG grammar without locking balance | Risk of looking “final” — mitigated by mock captions |
| Official logo only in pill, never recoloured | Brand safety | Smaller mark than fan-art TCG decks |
| Original art + original frame geometry | Avoid IP copy of Pokémon/One Piece | Not pixel-identical to any licensed product (intentional) |

### Internal proportions vs P30.1-B

| Zone | P30.1-B (identity) | P30.1-C (TCG) |
|---|---|---|
| Artwork | Side portrait ~40% width | Full-bleed top art ~70% height |
| Identity | Name beside portrait | Name bar under art |
| Meta | Handle / game / region stack | Class + ability + stats |
| Chrome | Angular chamfer profile | Rounded collectible shell + rarity frames |

**Recommendation:** Treat P30.1-B as the **identity / account-bound export** lineage if needed for profile sharing; treat P30.1-C as the **playable collectible face**. Product may keep both, or converge later.

---

## 4. Comparison with P30.1-B benchmark

| Criterion | P30.1-B | P30.1-C refinement |
|---|---|---|
| Immediate TCG read | Weak (profile collectible) | Strong |
| Character art dominance | Medium | High |
| Ability panel | Absent | Present (placeholder) |
| Stats | Absent | ATK/DEF/HP placeholders |
| Rarity language | Edge ticks / edition chip | Frame + gem + foil + tag |
| Handle / region | Primary | De-emphasized (can return in detail UI) |
| Brand fidelity | High | High (logo unrecoloured) |

---

## 5. Quality gate

| Question | Result |
|---|---|
| Looks like a collectible TCG? | **Yes** |
| Character art dominant? | **Yes** |
| Names/abilities readable? | **Yes** at full size; ability text tight on mobile |
| Rarity distinguishable? | **Yes** (silver / violet / gold) |
| Feels like original FRAGIX? | **Yes** — arena + saffron + official mark |
| Thumbnail recognizable? | **Yes** — face + rarity colour |
| Works on mobile collection? | **Yes** — 2-col grid captured |
| Later reusable components? | **Yes** — shell, art window, nameplate, ability, stats, rarity variants |

---

## 6. Responsive review

- **Full card 750×1050:** Primary review size — pass.  
- **Thumbnails ~220×308:** Name + rarity readable; ability/stats hidden — correct.  
- **Mobile 390 collection:** Pass; empty slot honest.  
- **Share 1080:** Letterboxed / scaled face — pass for social.  
- **Risk:** Ability body copy may need shorter strings for narrow CSS implementations.

---

## 7. Remaining visual issues

1. Card-back art is exploratory geometry; needs a cleaner official lockup pass with design.  
2. Rare purple accents sit outside the core tricolour — keep as **rarity-only** chrome, not primary brand.  
3. Foil is CSS simulation — production PNG will need a real foil shader/pass.  
4. Legendary frame is elegant but not die-cut; physical die-cut is out of scope for digital MVP.  
5. Placeholder numbers may be mistaken for balance — keep “visual only” labels in any stakeholder deck.  
6. P30.1-B consent/identity rules still apply to any future live player cards; this exploration does not mint real accounts.

---

## 8. Short design rationale

FRAGIX TCG must feel like a **shelf product**, not a screenshot of a profile page. The refinement therefore:

1. Makes **illustration the hero**.  
2. Encodes **rarity in the frame language**.  
3. Adds the familiar TCG grammar of **ability + combat stats** as visual placeholders.  
4. Keeps FRAGIX identity through **arena black, saffron accents, and the unrecoloured logo**.  
5. Stays original — inspired by the *category* of premium TCGs, not a clone of any one licensed layout.

---

## 9. Safety confirmation

| Check | Status |
|---|---|
| Production application components | Unchanged |
| Database / migrations / Supabase | Unchanged |
| Auth / permissions / APIs | Unchanged |
| Gameplay functionality | Not implemented |
| Official FRAGIX logo | Unrecoloured |
| Commit / push / deploy | **Not performed** |
| Real players / unlicensed IP | Not used |

---

## 10. Stop / wait

Visual benchmark delivered. **Wait for approval** before any further implementation, asset finalization into `src/`, or P30.1-C engineering work.
