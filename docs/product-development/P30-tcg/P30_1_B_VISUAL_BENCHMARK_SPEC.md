# P30.1-B — FRAGIX TCG Visual Benchmark Specification

**Date:** 2026-12-14  
**Status:** Specification + visual benchmark produced. Review/sign-off: `P30_1_B_VISUAL_BENCHMARK_REVIEW.md`. **Not** authorization to implement P30.1-C, commit, push, or deploy.  
**Companion architecture:** `P30_1_A_TCG_ARCHITECTURE_AUDIT.md`  
**Evidence:** `evidence/p30.1-b/`  
**Brand SoT (UI):** `src/app/globals.css`, `src/config/brand.ts`

All sample identities in this document are **fictional mockups**. Do not use real esports personalities, team logos, or unauthorized photographs.

---

## 1. Purpose

Establish the official visual direction for FRAGIX TCG collectible cards so later implementation (P30.1-C+) can match a single benchmark: premium esports collectibles, Indian tricolour restraint, Competitive Arena graphite, and readable small-size typography.

---

## 2. Brand palette (locked)

| Token | Hex | Role on cards |
|---|---|---|
| Arena background | `#0A0E14` | Card field, atmosphere |
| Saffron | `#FF9933` | Primary accent keylines, CTAs off-card, rarity ticks (restrained) |
| White | `#FFFFFF` | Primary typography on arena |
| India green | `#138808` | Verification / approved seal only — never decorative spam |
| Ashoka Chakra navy | `#000080` | Secondary rule lines, edition bars |
| Silver bright | `#EAE7E5` | Secondary type, metallic edge light |
| Silver mid | `#B0AAA5` | Muted meta labels |

**Avoid:** purple fantasy gradients, neon glow stacks, excessive foil noise, generic TCG “mana” rainbows, recolouring the official Fragix logo artwork.

---

## 3. Design principles

1. **Premium esports collectible** — tournament desk energy, not cartoon fantasy.  
2. **Metallic silver + controlled saffron** — edge light and thin accent bars.  
3. **Angular silhouette** — shallow chamfer / clipped corners (not soft heavy radius).  
4. **Strong portrait framing** — portrait is the hero; text never fights the face.  
5. **Readable at thumbnail** — name + game readable at 300×420.  
6. **Universal anatomy** — same zones for standard, legacy, and special.  
7. **Restrained rarity** — rarity changes edge metal + one accent density, not layout.  
8. **Honest claims** — rarity ≠ verification; activity level ≠ competitive skill.

---

## 4. Universal card anatomy

```
┌─────────────────────────────────────────┐
│ [FRAGIX mark]  FRAGIX TCG    [edition]  │  Header band
├───────────────┬─────────────────────────┤
│               │  DISPLAY NAME           │
│   PORTRAIT    │  @handle                │
│   FRAME       │  Game · Role            │
│               │  Region                 │
├───────────────┴─────────────────────────┤
│  Activity level (cosmetic) · Serial     │  Meta strip
│  [Ownership seal if applicable]         │
├─────────────────────────────────────────┤
│  Footer: FRAGIX · collection label      │
└─────────────────────────────────────────┘
     ↑ saffron hairline under header
     ↑ silver metallic outer bevel
```

### Safe areas

| Zone | Inset from card edge |
|---|---|
| Outer metallic bevel | 2.5% of short side |
| Content safe | ≥ 5% margin |
| Portrait safe crop | Keep eyes in upper 40–55% of portrait box |
| Text safe | No type within 3% of outer bevel |

### Typography hierarchy

| Level | Face | Treatment |
|---|---|---|
| Brand wordmark | Display (Oswald stack) | Uppercase, tracking wide, silver/white |
| Display name | Display | Uppercase or title case; largest type after portrait |
| Handle | Mono or body | `@handle`, muted silver |
| Meta labels | Body (Geist stack) | Small caps / tracked labels |
| Legal/disclaimer | Body | Smallest; never clip |

Pin the same font files for server PNG export that in-app CSS uses (or documented equivalents) to avoid substitution.

---

## 5. Standard dimensions

| Variant | Pixels | Aspect | Use |
|---|---|---|---|
| **Master collectible** | **750 × 1050** | **5:7** | Canonical artboard |
| Collection thumbnail | 300 × 420 | 5:7 | Grids |
| Hi-res print/export | 1500 × 2100 | 5:7 | Optional 2× |
| Share square (compat) | 1080 × 1080 | 1:1 | Optional bridge to existing Share Kit |
| In-app detail | Fluid CSS, max-width ~24rem | Preserve 5:7 | Accessible HTML/SVG |

Master artboard origin: top-left. Export PNG sRGB, no embedded private metadata.

---

## 6. Benchmark A — Standard player identity card

**Mock subject (fictional):** “Aarav Kole” · `@aarav_kole` · BGMI · Entry fragger · India  

| Spec | Value |
|---|---|
| Dimensions | 750 × 1050 |
| Portrait | Left or upper hero frame; cover-crop from approved avatar; 1:1 or 4:5 box inside frame |
| Portrait crop | Center-weighted; forehead→chin priority; no stretch |
| Information hierarchy | 1 Portrait → 2 Display name → 3 Handle → 4 Game/role → 5 Region → 6 Cosmetic level → 7 Seal |
| Border | Angular silver bevel; 1px saffron inner hairline |
| Rarity | `standard` — matte graphite field, thin silver edge |
| Verification indicator | Green seal **only** if `ownership_reviewed` from existing public status RPC; label “Ownership reviewed” — never “Official BGMI verified” |
| Edition chip | Navy bar: `IDENTITY` |
| Responsive | Thumbnail hides meta strip except name + game; detail view exposes full text |

**Copy rules:** No LFT claims; no private intent; no BGMI numeric id; no email.

---

## 7. Benchmark B — Curated legacy legend card

**Mock subject (fictional):** “N. Veda” · Legend series · “Pioneer Coach”  

| Spec | Value |
|---|---|
| Dimensions | 750 × 1050 (same anatomy) |
| Portrait | **Licensed curated artwork only** — never scraped photos |
| Information hierarchy | Legend title → Display name → Era/season → Short honour line → Provenance mark |
| Border | Silver + navy dual rule; slightly deeper chamfer |
| Rarity | `legend` — denser silver edge light; still no neon |
| Verification indicator | “Curated by FRAGIX” provenance, **not** ownership-reviewed player seal (unless also a linked living account under separate policy) |
| Edition chip | `LEGACY` |
| Required ops | Permission evidence on file before any real subject (out of scope for mockups) |

---

## 8. Benchmark C — Special edition collectible

**Mock subject (fictional):** “Season 01 Ember” · Special frame on identity base  

| Spec | Value |
|---|---|
| Dimensions | 750 × 1050 |
| Portrait | Same player portrait rules as standard **or** curated seasonal art |
| Border | Saffron corner ticks + silver bevel |
| Rarity | `rare` / `epic` — additional thin saffron corner brackets only |
| Verification | Same seal rules as standard if player-bound |
| Edition chip | `SPECIAL` + season label |
| Future | May become transferable later — visual must not imply blockchain or marketplace |

---

## 9. Benchmark D — Shareable PNG card

| Spec | Value |
|---|---|
| Primary export | 750 × 1050 PNG (master) |
| Optional square | 1080 × 1080 with letterboxed or recomposed layout for social |
| Watermark | Small FRAGIX mark + `fragix` destination label in footer |
| Determinism | Server-rendered; pinned fonts; no browser variance |
| Safe image sources | Avatar path / curated path only |
| Filename | `fragix-tcg-{handle}-{edition}.png` (sanitized) |
| Accessibility | PNG is visual; in-app detail page remains the accessible source of truth |

---

## 10. Benchmark E — Collection thumbnail

| Spec | Value |
|---|---|
| Dimensions | 300 × 420 |
| Content | Portrait + display name + game key + rarity tick |
| Hide | Bio, long honour lines, serial (optional show on hover/detail) |
| Border | Simplified bevel; retain angular corners |
| Loading | Skeleton with arena fill; no layout shift |
| Empty | Honest empty collection state — no mock cards in product UI |

---

## 11. Rarity treatment matrix (restrained)

| Tier | Edge | Accent | Foil |
|---|---|---|---|
| Standard | Silver thin | None / 1 hairline | None |
| Rare | Silver + saffron ticks | Corner brackets | Soft silver sheen only |
| Epic | Dual silver | Saffron ticks + navy bar | Slight diagonal sheen |
| Legend | Heavy silver | Navy + silver | Controlled metal, no rainbow |

Rarity never changes claim language about skill or verification.

---

## 12. Verification indicator (honest)

| State | Visual | Copy |
|---|---|---|
| No ownership review | No green seal | — |
| Ownership reviewed (current) | Small green mark | “Ownership reviewed” |
| Legacy curated | Navy provenance | “Curated by FRAGIX” |
| Incomplete / withdrawn consent | Card not publicly shown | Owner preview may show “Private” |

Do not use green for decorative rarity.

---

## 13. Responsive / a11y rendering

| Context | Rules |
|---|---|
| Desktop detail | Full anatomy; focusable text; contrast AA for body |
| Mobile detail | Stack portrait above text if needed; keep 5:7 stage |
| Thumbnail grid | No horizontal overflow; 2-col mobile / 4–6 desktop |
| Reduced motion | Disable sheen animation; static bevel |
| Keyboard | Collection cards are links/buttons with visible focus rings (saffron focus token) |

---

## 14. Relationship to existing Share Kit

| | Share Kit player card (today) | FRAGIX TCG (benchmark) |
|---|---|---|
| Size | 1080×1080 square | 5:7 master |
| Renderer | Client canvas | Hybrid: accessible UI + server PNG |
| Label | “PLAYER IDENTITY” | “FRAGIX TCG” + edition |
| Role | Profile share graphic | Collectible + collection |

TCG must not break Share Kit. Optional square export can reuse Share Kit learnings (`portrait.ts`, font helpers) without forcing square as the collectible master.

---

## 15. Proposed asset list (await approval before adding to repo)

Do **not** add these until explicitly approved:

1. `tcg-frame-standard.svg` — angular bevel + safe guides  
2. `tcg-frame-rare.svg` / `epic` / `legend` edge variants  
3. `tcg-seal-ownership.svg` — green seal  
4. `tcg-seal-curated.svg` — navy provenance  
5. `tcg-mark-lockup.svg` — FRAGIX TCG wordmark lockup (does not recolour official logo PNG)  
6. Fictional portrait placeholders (generated or commissioned) for three mock subjects  
7. Font files licensed for server-side embedding (if not already redistributable)

Until approval: documentation-only; use CSS/token descriptions.

---

## 16. Mockup labeling requirements

Any exploratory visual (Stitch, Figma, canvas) must include a visible caption:

> **MOCKUP — Fictional identity. Not a real player. Not an official card.**

No real names, faces, or team IP.

---

## 17. Acceptance for visual benchmark (P30.1-B gate)

- [ ] Palette and principles agreed  
- [ ] 5:7 master dimensions agreed  
- [ ] Anatomy zones agreed for all five benchmarks  
- [ ] Rarity and verification treatments agreed  
- [ ] Asset list approved or deferred with rationale  
- [ ] Explicit go/no-go for P30.1-C implementation  

---

## 18. Out of scope

Implementation, migrations, repository asset commits, real legacy cards, blockchain visuals, marketplace UI, XP chrome beyond a quiet “Activity level” label.
