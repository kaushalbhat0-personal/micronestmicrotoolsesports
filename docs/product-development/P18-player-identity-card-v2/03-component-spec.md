# P18 — Reusable Component Specification

Target: replace the V1 stacked player Share Kit layout with Direction **C** (Minimal Signature), while keeping A/B as optional layout variants later.

## Contract (unchanged public boundary)

Source: `PlayerShareInput` / `buildPlayerShareSpec` in `src/features/player-profile/share/player-card-model.ts`.

**Allowlisted fields**

| Field | Card zone | Notes |
|---|---|---|
| `display_name` | Hero title | Strongest type |
| `handle` | Hero meta | Prefixed `@` |
| `game_name` | Hero meta chip | e.g. BGMI |
| `avatar_url` | Portrait | Public http(s) only via `sanitizePublicPortraitUrl`; else monogram |
| `ign` | Info module | Required for share input |
| `primary_role` | Info module | Omit if null/empty |
| `region_code` + `country_code` | Info module | Join with ` · `; omit if both empty |
| `play_modes` | Info module | Join; omit if empty |
| `availability` | Optional info | Omit if empty (do not invent) |
| `profileUrl` | Footer URL | Strip protocol for label |

**Forbidden on canvas:** BGMI Player ID, email, user ids, ownership evidence, discoverability flags, invented verification badges, ranks, stats, tournament marks.

## Canvas

| Token | Value |
|---|---|
| Size | 1080 × 1080 |
| Safe margin | 56–64px |
| Background | `#0A0E14` (+ optional subtle radial charcoal / ≤5% crimson wash) |
| Accent | `#C8102E` keylines; `#FF8A96` accent text on dark |
| Display | Oswald condensed uppercase |
| Body / labels | Geist |
| Radius | 4px modules; portrait 8px |

## Layout zones (Direction C+ shipped)

```
┌──────────────────────────────────────────────┐
│  [Mark] FRAGIX  PLAYER IDENTITY     network  │  Header
│──────────────────────────────────────────────│
│  ┌─────────┐   eyebrow                       │
│  │ portrait│   DISPLAY NAME                  │  Hero
│  │ 320×320 │   ──── (crimson rule)           │
│  └─────────┘   @handle  [GAME]               │
│──────────────────────────────────────────────│
│  IGN | ROLE | REGION | PLAY MODES (| avail)  │  Compact modules
│──────────────────────────────────────────────│
│  FRAGIX · tagline              profile URL   │  Footer
│  disclaimer…                                 │
└──────────────────────────────────────────────┘
```

### Zone specs

1. **Brand header** — FRAGIX mark (`icon.svg` geometry), PLAYER IDENTITY, network descriptor, outer frame + corner brackets.
2. **Player hero** — Portrait **left** 320px; display name dominant (~64px Oswald); handle + game chip; monogram fallback.
3. **Info row** — Hairline vertical dividers; uppercase slate labels 12px; Oswald values ~22px; **skip empty fields** and reflow columns.
4. **Graphic identity** — One crimson rule under name; L-brackets on portrait; restrained wash ≤5% crimson.
5. **Footer** — Brand + tagline; destination URL; disclaimer ≥15px; docked under attributes.

## Share Kit mapping (implementation sketch)

Extend `ShareCardSpec` (or player-only layout flag) so `tone: "player"` uses zones above instead of V1 vertical rows.

Suggested internal layout enum (player only):

```ts
type PlayerCardLayout = "minimal-signature" | "competitive-hero" | "tactical-identity";
// default: "minimal-signature"
```

Rendering rules:

- Build columns from non-empty public fields only.
- Portrait: `portraitUrl` or monogram `portraitFallback`.
- Eyebrow/disclaimer continue to follow `ownershipReviewed` branching in `buildPlayerShareSpec` — do **not** add extra trust chrome.
- Handle duplication: prefer handle once in hero meta; avoid repeating handle as a detail row unless layout variant needs it (V1 currently lists Handle as a row — V2 hero meta replaces that).

## Accessibility (generator UI, not PNG)

- Download control ≥44px, labelled, `aria-busy` while rendering.
- Live preview in Identity Studio mirrors the same public projection.
- PNG is presentational; page profile remains the accessible source of truth.

## Acceptance checks

- [ ] Looks collectible at ~360px feed width (name readable; details not a tall stack).
- [ ] No Player ID / evidence / fake verification.
- [ ] Empty optional fields collapse.
- [ ] Disclaimer legible on charcoal.
- [ ] Crimson area visually ≤ ~5%.
- [ ] Matches Arena tokens (Oswald / Geist / `#0A0E14` / `#C8102E`).
