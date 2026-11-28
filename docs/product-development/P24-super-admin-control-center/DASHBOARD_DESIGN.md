# P24 — Dashboard design

## Visual system

Competitive Arena Control Center:

- Surfaces: `arena-950` / `arena-900`
- Accent: restrained crimson (`accent-600` / `accent-300` on dark)
- Type: `font-display` uppercase titles; steel body copy
- Geometry: sharp (`rounded-none`), dense operational tables
- Touch: controls ≥ 44px

## Composition

1. Eyebrow “Control Center” + page title + one-line description
2. Horizontal module nav (scrollable on narrow viewports, no nested scroll traps)
3. Content: metric grid **or** table **or** deferred notice

Ownership review reuses the same nav and Arena dark treatment; approve/reject still use existing server actions + RPCs.

## Responsive

Designed mobile-first. Intended breakpoints: 320 / 390 / 768 / 1024 / 1440.

Anonymous route rendering verified via Playwright. Authenticated viewport screenshots: **NOT TESTED** (no authorized browser session in this lane).
