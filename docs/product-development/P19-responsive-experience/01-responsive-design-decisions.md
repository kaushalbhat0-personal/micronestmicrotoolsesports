# P19.1 — Responsive Design Decisions

**Baseline HEAD:** `2809761`  
**Language:** Competitive Arena (charcoal, steel-white, crimson accents, Oswald + Geist). Not a brand redesign.

## Breakpoint strategy (mobile-first)

| Band | Width | Public profile | Identity Studio |
|------|-------|----------------|-----------------|
| Compact phone | &lt;360–480 | Stacked hero; attrs 1→2 col | Single column; collapsed preview; wrapping section nav |
| Phone / large phone | 480–767 | Portrait beside name when space | Same single column |
| Tablet | 768–1023 (`md`) | 4-col attrs; rebalanced hero | **Two-column** form + preview (not sticky) |
| Desktop | ≥1024 (`lg`) | Strong horizontal hero | Two-column; sticky preview only if `min-height: 720px` |

Custom utility: `.studio-preview-dock` in `globals.css` — sticky only at `lg` **and** `min-height: 720px`.

## Workstream A — Public profile

- Webpage uses C+ **visual language** (arena surfaces, FRAGIX mark, crimson keylines, display type) without cloning the fixed 1080 PNG layout metrics.
- Hero stacks below ~480px; horizontal from `min-[480px]`.
- Portrait scales via container (`size-28` → `lg:size-40`); `PlayerAvatar` accepts `className` for fill.
- Attributes: `grid-cols-1` → `min-[360px]:grid-cols-2` → `md:grid-cols-4`; values `break-words` (no truncate).
- Share panel: arena chrome, full-width mobile actions, copy link + PNG download, disclaimer wraps.
- Privacy: still frozen projection + separate ownership badge reader only.

## Workstream B — Identity Studio

- Two-column grid starts at **`md`** (not only `lg`) to remove the abrupt 1024 jump.
- Collapsible preview: **`md:hidden`** only; side preview from tablet up.
- Section nav: `flex-wrap`, no `overflow-x-auto`; hidden from `md` up.
- Identity header: fluid `clamp` title; display name / handle **wrap** (no truncate).
- Completeness card unchanged in role; remains in header.
- Destructive / account blocks stay last; confirmation flows untouched.
- No merged save actions.

## Workstream C — Live preview

- Stacked portrait + title under `sm`; horizontal C+ from `sm` up.
- Attribute grid: 1 / 2 / 4 columns by width; **wrap** values, no truncate.
- Collapsible CTA: full-width **Show / Hide Player Card Preview**.
- Field parity via `buildPlayerShareSpec` only.
- PNG export path unchanged (`SHARE_CARD_SIZE = 1080`).

## Shared rules applied

- `min-w-0` on flex/grid children; `overflow-x-clip` on route shells as a last line of defense.
- Touch targets ≥44px; focus rings preserved on studio/public controls.
- No server actions, Zod, RLS, migrations, or Share Kit canvas edits.
