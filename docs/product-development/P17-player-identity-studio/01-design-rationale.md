# 01 — Design rationale

## Problem

`/settings/profile` works, but reads as a corporate SaaS account form: stacked white cards, checkbox walls, administrative tone. Competitive players experience identity building — not paperwork.

## Direction

**Player Identity Studio** keeps every existing field and policy, and re-stages the surface as a dark Competitive Arena identity workshop:

1. **Identity first** — header + avatar + completeness before forms.
2. **Live card as north star** — sticky preview of the real Share Kit / public projection (avatar, name, handle, BGMI, IGN, role, region, FRAGIX).
3. **Modular editor** — Personal → Game (BGMI) → Discovery → Ownership → Account, not one endless undifferentiated form.
4. **Chips over checkbox walls** — same vocabularies, better scanning and touch.
5. **Calm trust** — discovery eligibility and ownership status as status, not scare banners.
6. **Account gravity at the bottom** — handle cooldown and destructive actions visually quarantined.

## Why dark charcoal + crimson

Matches FRAGIX Competitive Arena tokens already in `globals.css`. Crimson stays ≤5% (CTAs/keylines). Steel-white type on arena passes WCAG AA; raw accent text on dark is forbidden (use `accent-300`).

## What we refused

- New DB fields, secondary role persistence, invented stats (K/D, level, tiers).
- Fake verification theater (official BGMI endorsement, tournament badge shelves, synthetic FRAGIX IDs).
- Purple/neon/cyberpunk clichés from generic “gaming UI” generators.
- Changing discoverability or ownership policy.

## Desktop vs mobile

| | Desktop | Mobile |
|---|---|---|
| Structure | Editor ~60% + sticky preview ~40% | Single column |
| Preview | Always visible sticky rail | Collapsible under header |
| Navigation | In-page section rhythm | Jump chips + bottom context |

## Success criteria for implementation

- Same server actions / schemas as today.
- Visual language from `DESIGN.md` + truth-edited Stitch screens.
- Strip any residual Stitch placeholders listed in `03-stitch-audit.md`.
