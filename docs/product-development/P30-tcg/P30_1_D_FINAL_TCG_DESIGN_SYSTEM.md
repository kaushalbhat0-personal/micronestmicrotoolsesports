# P30.1-D — Final TCG Design System

**Date:** 2026-12-14  
**Branch:** `feat/organiser-verification-discord`  
**HEAD (unchanged):** `5dda71e` — `feat(fragix): complete player intent and recruiting discovery`  
**Mode:** Isolated visual design system only. **No** production `src/` changes, database, migrations, Storage, authentication, Share Kit changes, card registry, game balance, blockchain, commit, push, or deploy.

All characters, editions, combat values, and abilities shown are **fictional placeholders**. Caption on every visual:

> MOCKUP — Fictional identity. Not a real player. Not an official card. Gameplay values are placeholders.

---

## Executive verdict

**PASS (visual design system) — awaiting human approval before any implementation phase**

P30.1-D establishes a coherent, extensible FRAGIX TCG visual language on the approved P30.1-C foundation:

- Two distinct card **families** (Player Identity vs Playable Game) that share DNA without looking identical.
- A six-tier **rarity system** with frame, foil, gem, tag, and thumbnail treatments beyond “different border colours.”
- Locked **dimensions**, anatomy, brand tokens, artwork brief, card back, and collection presentation prototypes.
- Rendered evidence under `evidence/p30.1-d/` (HTML/CSS fixtures + Playwright PNGs).

This report does **not** authorize production implementation, registry work, P30.1 build, or P30.2.

---

## 1. Source documents reviewed

| Document | Role |
|---|---|
| `P30_1_A_TCG_ARCHITECTURE_AUDIT.md` | Architecture boundaries, consent, projection freeze, Share Kit continuity |
| `P30_1_B_VISUAL_BENCHMARK_SPEC.md` / `P30_1_B_VISUAL_BENCHMARK_REVIEW.md` | Identity/profile collectible benchmark, 750×1050 lock |
| `P30_1_C_VISUAL_REFINEMENT_REPORT.md` | Approved full-bleed TCG face, metallic rarity, card back, mobile collection |
| `evidence/p30.1-c/*` | Reused character art (`aarav` / `riya` / `veda`), card back, official logo |
| Brand tokens | Arena `#0A0E14`, Saffron `#FF9933`, White, Green `#138808` (verified/success only), Navy `#000080`, Silver / Mid silver |

---

## 2. Git branch and status

### Initial / final (this phase)

| Item | Value |
|---|---|
| Branch | `feat/organiser-verification-discord` |
| HEAD | `5dda71e` (not moved) |
| Ops | No stage / commit / push / deploy / destructive git |
| Production tree | Untouched (`src/`, `supabase/`, app config) |

### Worktree note

Pre-existing dirty files outside P30 (P15 Share Kit evidence, P22/P23 reports, P17 temp-users) were **preserved and not modified** by this phase. New untracked work lives under `docs/product-development/P30-tcg/`.

---

## 3. Final card family definitions

### A. Player Identity Cards

**Purpose:** Represent real FRAGIX community members as collectible identity surfaces — ownership, presence, edition — **not** fabricated combat power.

**Must communicate (when available under existing FRAGIX rules):**

- Display name  
- Handle  
- Game  
- Competitive role (descriptive, not ranked)  
- Region  
- Card edition  
- Cosmetic activity level (explicitly labelled cosmetic)  
- Ownership / provenance treatment only when product rules already support it  

**Must not invent:** ATK, DEF, HP, combat abilities, competitive rankings, skill scores.

**Visual concepts delivered:**

| Concept | Sample | Rarity treatment | Evidence |
|---|---|---|---|
| Standard identity | Aarav Kole | Common — graphite + saffron hairline | `card-identity-standard.png` |
| Special edition | Riya Ember | Rare — violet energy frame | `card-identity-special.png` |
| Season / event | Ember Season (fictional) | Epic — crimson × saffron | `card-identity-season.png` |
| Curated legacy | N. Veda (fictional) | Legendary — gold prestige | `card-identity-legacy.png` |

**Family chrome:** Navy-tinted `IDENTITY` chip; identity meta grid; optional green **Ownership reviewed** seal (success/verified language only — never used as rarity decoration); taller art window (~70%); no combat rail.

Legacy samples are **fictional curated identities** and do not imply real-world permission or endorsement.

### B. Playable Game Cards

**Purpose:** Future FRAGIX TCG gameplay faces. May show dedicated gameplay UI as **visibly labelled placeholders**.

**May show:** Cost, card type, role, ATK/DEF/HP (if eventual design uses them), ability name + short text, faction/category, rarity, collection number.

**Visual concepts delivered:**

| Concept | Sample | Notes | Evidence |
|---|---|---|---|
| Character | Aarav Kole | Cost gem + ATK/DEF/HP placeholders | `card-game-character.png` |
| Tactical ability | Lane Break | Taller info panel; abstract art | `card-game-tactical.png` |
| Support | Hex Dome | Utility art; restrained stats | `card-game-support.png` |
| Special event | Season heat event | Epic chrome; event type chip | `card-game-event.png` |

**Family chrome:** Type chip (`CHARACTER` / `TACTICAL` / `SUPPORT` / `EVENT`); cost gem; ability block; optional combat rail; collection serial (`GC-####`).

### Shared DNA (without identical layouts)

| Shared | Divergent |
|---|---|
| 750×1050 shell, rounded collectible radius | Identity meta grid vs game ability/stats |
| Dark Arena field, unrecoloured logo pill | Family chip language |
| Oswald display + Geist body | Game cards allow taller lower panel |
| Six-tier rarity chrome | Identity never shows combat rails |
| Full-bleed art hero + bottom vignette | Thumbnail caption: family · rarity |

---

## 4. Rarity system (six tiers)

**Policy:** Rarity is **cosmetic scarcity language only**. It does **not** imply verification, skill, ranking, blockchain ownership, or transferability.

| Tier | Primary | Secondary | Frame | Foil | Corners / details | Tag | Thumbnail distinguishability |
|---|---|---|---|---|---|---|---|
| **Common** | Graphite / silver `#B0AAA5` | Saffron hairline | Double inset matte silver + thin saffron | None / minimal | Clean edge | Silver field | Matte edge + saffron caption |
| **Uncommon** | Teal `#2EC4B6` | Silver | Teal outer + silver inner | Soft wash ~25% | Teal gem | Teal gradient | Teal gem + caption colour |
| **Rare** | Violet `#7C3AED` | Silver foil | Dual violet rails + soft violet bloom | Strong diagonal wash ~55% | Violet gem | Violet tag | Purple caption + energy art key |
| **Epic** | Crimson `#C41E3A` | Saffron `#FF9933` | Crimson + saffron metal dual rail | Warm saffron wash ~45% | Warm gem | Crimson→saffron tag | Warm dual caption |
| **Legendary** | Gold `#D4AF37` | Soft saffron | Ornate gold prestige frame | Bright gold wash ~70% | Gold gem | Gold tag | Gold caption + prestige art |
| **Exclusive** | Cyan `#22D3EE` | Saffron + silver | Cyan dual-rail + extra inset | Cyan→saffron iridescent wash | **Corner ticks** (unique) | Cyan→saffron tag | Corner marks + cyan caption |

**Neutral base frame:** Arena fill `#0A0E14` / `#05070c`, 18px radius, 14px inset art/info, silver hairline capable of accepting any rarity overlay without redesigning layout.

Evidence: `rarity-comparison.png`, full cards across tiers on `design-system-board-overview.png`.

---

## 5. Visual tokens

```text
Arena:        #0A0E14
Arena elev:   #11161F
Saffron:      #FF9933
White:        #FFFFFF
Green:        #138808   ← verified / approved / success ONLY
Navy:         #000080   ← selective (identity chip, curated seal)
Silver:       #EAE7E5
Mid silver:   #B0AAA5
Teal:         #2EC4B6   ← Uncommon rarity only
Violet:       #7C3AED   ← Rare rarity only
Crimson:      #C41E3A   ← Epic rarity
Gold:         #D4AF37   ← Legendary rarity
Exclusive:    #22D3EE   ← Exclusive rarity only
```

**Typography:** Oswald (display / nameplates / tags) + Geist (body / meta). Prototypes load via Google Fonts; production licensing must be confirmed before shipping.

**Logo:** Official FRAGIX mark only — never recoloured or redesigned. Appears in brand pill and card-back centre seal.

Token board evidence: `tokens.png`.

---

## 6. Card anatomy and dimensions

### Locked sizes

| Format | Size | Notes |
|---|---|---|
| Master | **750 × 1050** (5:7) | Print / face authority |
| Thumbnail | **300 × 420** | Collection grids |
| High resolution | **1500 × 2100** | Future art delivery target |
| Optional share | **1080 × 1080** | Must not replace Share Kit; composition-only continuity from P30.1-C |

### Anatomy (face)

1. **Outer shell** — rounded collectible card, rarity frame inset  
2. **Art window** — hero; identity ~ top 70%; tactical/support may shrink art for taller info  
3. **Top bar** — gem (activity cosmetic **or** cost) · logo pill · family/type chip · rarity tag  
4. **Nameplate** — display name + handle (identity) or role subtitle (game)  
5. **Info region** — identity grid **or** ability + optional ATK/DEF/HP  
6. **Edition / serial footer** — edition codes, series, faction labels  
7. **Mock caption** — mandatory on prototypes  

### Bleed / safe area

- Frame inset ≈ 14px from outer edge  
- Keep face / primary silhouette inside ~5% inset of art window  
- Bottom vignette reserved for nameplate readability  
- Thumbnail crop: `object-position: center top`; face or key glyph must survive 300×420  

### Presentation

- **Desktop collection:** multi-column grid, family + rarity filters, empty + undiscovered states (`collection-desktop.png`)  
- **Mobile collection:** ~390px, 2-column grid, condensed filters (`collection-mobile.png`)  
- **Detail / inspection:** full 750×1050 face (satellite card HTML + board stages)

Share Kit production code was **not** modified.

---

## 7. Artwork guidelines

Authoritative brief: `evidence/p30.1-d/artwork-direction.md`

**North star:** Cinematic esports collectible illustration — competitive atmosphere, distinctive silhouettes, South Asian / Indian influences where appropriate, per-character colour keys. Not generic AI fantasy clones; not franchise trade dress.

**Reuse:** P30.1-C Aarav / Riya / Veda + card back preserved. New fictional art added for season, tactical, and support samples so the set is not one generic image repeated.

**Forbidden:** Pokémon / One Piece / other franchise layouts or trade dress; real esports personalities or team logos without authorization; green as decorative rarity.

---

## 8. Card backs and collection design

### Standard back

Dark embossed geometric field, official logo centre, metallic silver + saffron framing, “FRAGIX TCG” footer. Evidence: `card-back.png` / `tcg-card-back.jpg`.

### Premium / limited back (optional, justified)

Not required for Series 01. If used later: same geometry with Exclusive cyan dual-rail or event saffron seal — **never** blockchain/wallet chrome. Deferred as expansion option.

### Collection states (visual only)

| State | Treatment |
|---|---|
| Owned | Full-colour thumb + count gem |
| Locked / undiscovered | Desaturated back silhouette + LOCKED / UNDISCOVERED label |
| Empty | Honest dashed empty slot |
| Filters | ALL · IDENTITY · GAME · rarity chips |

No collection product, interactions, or APIs implemented.

---

## 9. Evidence file list

### Spec / brief

| Path | Role |
|---|---|
| `docs/product-development/P30-tcg/P30_1_D_FINAL_TCG_DESIGN_SYSTEM.md` | This report |
| `evidence/p30.1-d/artwork-direction.md` | Art brief |
| `evidence/p30.1-d/fragix-tcg-system.css` | Isolated design tokens + shells |
| `evidence/p30.1-d/design-system-board.html` | Master visual board |
| `evidence/p30.1-d/capture-system.mjs` | Playwright capture |

### Satellite HTML

`card-identity-standard.html`, `card-identity-special.html`, `card-game-character.html`, `card-game-tactical.html`, `rarity-comparison.html`, `collection-desktop.html`, `collection-mobile.html`, `card-back.html`

### Rendered PNG evidence

`tokens.png`, `rarity-comparison.png`, `card-identity-standard.png`, `card-identity-special.png`, `card-identity-season.png`, `card-identity-legacy.png`, `card-game-character.png`, `card-game-tactical.png`, `card-game-support.png`, `card-game-event.png`, `card-back.png`, `collection-desktop.png`, `collection-mobile.png`, `design-system-board-overview.png`

### Assets (fictional / brand)

`fragix-logo.png` (official, unrecoloured), `tcg-art-aarav.jpg`, `tcg-art-riya.jpg`, `tcg-art-veda.jpg`, `tcg-art-season.jpg`, `tcg-art-tactical.jpg`, `tcg-art-support.jpg`, `tcg-card-back.jpg`

P30.1-A/B/C evidence directories were **not** overwritten or deleted.

---

## 10. Design quality review

| Question | Result |
|---|---|
| Looks like a genuine collectible TCG? | **Yes** — full-bleed art, metallic frames, ability/stat grammar on game family |
| FRAGIX identifiable without a huge heading? | **Yes** — logo pill + Arena/saffron DNA + card back mark |
| Each rarity distinguishable? | **Yes** — frame + foil + gem + tag + Exclusive corners |
| Identity ≠ Game cards? | **Yes** — chips, grids vs combat rails, copy hierarchy |
| Artwork dominates? | **Yes** on both families |
| Names / key info readable? | **Yes** at master size; thumbs rely on name + rarity colour |
| Thumbnail quality? | **Good** — faces/glyphs survive; rarity still readable via caption colour |
| Mobile collection polished? | **Yes** — 2-col grid, filters, locked state |
| Consistent visual language? | **Yes** across shells |
| Avoids franchise copy? | **Yes** — original frames and fictional characters |

### Honest issues / limitations

1. **Foil is CSS-simulated** — not physical holographic stock; print production needs a separate finish spec.  
2. **Exclusive iridescence** needs brand governance so it stays rare and does not drift into “rainbow every promo.”  
3. **Gem dual meaning** (cosmetic activity vs mana cost) is mitigated by family chip but should be taught in UI copy in product.  
4. **Geist/Oswald** loaded from Google Fonts in prototypes — production must confirm licensing / self-hosting.  
5. **Shared character art** across identity + game samples demonstrates DNA; Series art should still diversify poses per release.  
6. **No motion / tilt foil** in static PNGs — acceptable for this phase; interactive foil deferred.

None of these block the design-system **PASS** for visual exploration.

---

## 11. Accessibility and responsive review

| Topic | Notes |
|---|---|
| Contrast | White/silver names on Arena panels meet strong contrast; saffron mock captions intentionally secondary |
| Colour-only rarity | Mitigated by text rarity tags + Exclusive corner geometry |
| Touch / mobile | 390 mock uses large thumbs; filter pills are readable; production must meet 44px targets |
| Reduced motion | Static prototypes; future foil animations must respect `prefers-reduced-motion` |
| Alt / semantics | Prototype HTML is visual; production cards need meaningful alt and non-colour status |

---

## 12. Copyright and permission considerations

- All sample identities and characters are **fictional**.  
- Official FRAGIX logo used unrecoloured; no third-party team marks.  
- No Pokémon, One Piece, or other franchise art, logos, or trade dress.  
- Legacy / coach samples do **not** claim real-world endorsement.  
- Green reserved for ownership/success language, not rarity.  
- Exclusive does **not** imply NFT, wallet, or transferable on-chain ownership.  
- Artwork generated/composed for **benchmark only** — production art pipeline and model/licensing policy remain a product decision.

---

## 13. Deferred decisions

| Topic | Status |
|---|---|
| Final gameplay rules / balance | Deferred — placeholders only |
| Whether Identity and Game share one physical print SKU | Deferred |
| Production card registry + consent flows | Deferred (see P30.1-A) |
| Print foil / finish vendor specs | Deferred |
| Premium alternate card backs | Optional later |
| Share Kit integration of TCG faces | Must not break existing Share Kit; design only explored continuity |
| Violet / cyan rarity brand governance | Soft-approved for TCG chrome; confirm with brand owner |
| P30.1 implementation / P30.2 | **Not started — requires explicit approval** |

---

## 14. Safety confirmation

Confirmed for this phase:

- No production application code changes  
- No database changes or migrations  
- No Supabase / Storage / authentication changes  
- No changes to player profiles, public projections, or Share Kit  
- No production card registry or game mechanics  
- No blockchain / NFT / wallet / marketplace work  
- No git stage, commit, push, or deploy  
- No destructive git operations  
- Prior P30.1-A/B/C evidence preserved  

---

## 15. Recommendation — next phase

**Stop here for human approval.**

If approved, recommended next step is a **scoped P30.1 implementation plan** (not begun here) that:

1. Codifies these tokens and family shells in an isolated design-system module (still without gameplay).  
2. Separates Player Identity card export from Playable Game card faces in product UX.  
3. Reuses frozen public projection + TCG consent rules from P30.1-A.  
4. Keeps Share Kit intact; adds TCG compositions only behind explicit product scope.  
5. Treats ATK/DEF/HP and abilities as non-authoritative until a rules design phase.

**Do not begin P30.1 implementation or P30.2 without explicit approval.**
