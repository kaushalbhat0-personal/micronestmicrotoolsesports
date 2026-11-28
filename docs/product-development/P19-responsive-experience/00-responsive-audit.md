# P19 — Phase 0 Responsive Audit

**Date:** 2026-11-28  
**HEAD:** `2809761` (P18.1 release)  
**Scope:** Identity Studio (`/settings/profile`), public player profile (`/players/[handle]`), site header/footer as used by those routes, Share Kit (regression boundary only).  
**Method:** Code inspection of production layouts + comparison to supplied production screenshots (Studio ~386px; public profile 1080×1080 capture of webpage). No UI code changes in this phase.

---

## 1. Breakpoint inventory (Tailwind defaults)

| Token | Width | Where used today |
|-------|-------|------------------|
| default | 0+ | Base mobile layouts |
| `sm` | 640px | Studio padding/type; live-preview portrait & 4-col attrs; public attr grid; footer meta row |
| `md` | 768px | Footer 2-col brand/nav only |
| `lg` | 1024px | Studio two-column + sticky preview; desktop primary nav vs mobile menu |

**Gap:** No deliberate tablet (`md` / `~768–1023`) composition for Studio or public profile. Between 640 and 1023 the UI is mostly “mobile stack with larger type,” then jumps to desktop two-column at `lg`.

---

## 2. Identity Studio (`src/app/settings/profile`)

### Layout today

- Shell: `max-w-6xl`, arena background, Competitive Arena tokens via `studio/*` classes.
- Order: IdentityHeader → mobile-only collapsible `LiveCardPreview` → `StudioSectionNav` → `lg:grid` form column + desktop preview.
- Desktop (`lg+`): `grid-cols-[minmax(0,1.55fr)_minmax(18rem,0.9fr)]`; preview `lg:sticky lg:top-6`.
- Mobile preview: `collapsible` → starts **collapsed** (`useState(!collapsible)`); Show/Hide control present.
- Inputs/chips: `w-full`, `min-h-[44px]` — touch targets largely meet AA size.

### What’s already good

- Mobile-first shell (`px-4`, single column under `lg`).
- Preview collapsed by default on small screens.
- Sticky preview only at `lg` (does not fight the form on phones).
- Form panels full-width; chips wrap (`flex-wrap` / grids).
- Section nav is mobile-only (`lg:hidden`).

### Pain points (compressed-desktop feel)

| Area | Evidence | Viewport impact |
|------|----------|-----------------|
| Section nav | Horizontal `overflow-x-auto` chip rail (5 items) | 320–430: consumes height + requires sideways scroll; feels like a desktop TOC squeezed into a strip |
| Identity header | Display name / handle use `truncate`; hero title jumps `text-3xl → 4xl → 5xl` | Long names clip instead of wrapping; large display title dominates narrow viewports |
| Live preview body | Portrait + title stay **side-by-side** at all widths; attrs `grid-cols-2` then `sm:grid-cols-4` | ≤390: miniature C+ card; truncated attr values; “tiny desktop labels” |
| Preview chrome | “Show” / “Hide” only — no “Show preview” wording; actions sit in cramped header row | Clarity OK but density high on ~386px |
| Tablet 768–1023 | Still single column + collapsible preview; no mid layout | Preview either hidden or full-width competing with long form |
| Sticky | Unconditional `lg:sticky` | Short landscape / short-height desktop: sticky preview can crowd vertical space (brief asks for sticky only when vertical space allows) |
| Discoverability eligibility | `sm:grid-cols-3` status tiles | Narrow phones stack; mid widths may feel tight |

### Overflow / wrapping

- Page-level horizontal scroll: **unlikely** from form (`min-w-0` on grid child, `w-full` inputs).
- Intentional horizontal scroll: section nav only.
- Long handle/IGN: forms wrap; header **truncates**; live preview attr values **truncate**.

### Share preview vs PNG

- Live preview is CSS parity only — must remain responsive.
- Export path uses `SHARE_CARD_SIZE = 1080` in `src/lib/share-kit` — **out of responsive scope; do not alter**.

---

## 3. Public player profile (`src/app/players/[handle]`)

### Layout today

- Light/paper surface (`slate` borders, white attr card) — **not** Competitive Arena / C+ webpage chrome.
- Hero: `flex gap-5` with fixed **128×128** avatar beside name (never stacks).
- Name: `text-2xl sm:text-3xl` + `break-words`; handle `@` at `text-base`.
- Attributes: bordered card, `sm:grid-cols-2`; uppercase `text-xs` labels.
- Share: separate light panel + download button only (no on-page C+ visual).

### Pain points

| Area | Evidence | Viewport impact |
|------|----------|-----------------|
| Side-by-side hero | Always horizontal flex; 128px portrait steals ~half of ~320–386px | Classic compressed desktop; name block squeezed |
| Visual language | Light SaaS profile vs Studio/Share Kit arena | Public page feels like a different product from the card users export |
| Attribute module | Card + tiny uppercase labels | Reads as desktop form on mobile; not a dedicated stacked hero |
| Tablet | Same composition scaled up | No intermediate portrait/name rebalance |
| Footer URL / disclaimer | Live on PNG + Studio preview; webpage share section has prose only | Webpage footer wrapping N/A for C+ chrome until web composition lands |

### Privacy / contracts (must preserve)

- Frozen 12-field projection only; no private BGMI Player ID.
- Ownership badge from separate public reader.
- PNG export stays 1080×1080 via Share Kit — **separate presentation target**.

---

## 4. Global navigation & footer

### Header (`site-header-shell.tsx`)

- Desktop nav `hidden lg:flex`; mobile Menu/Close `lg:hidden` with stacked panel — **does not squeeze desktop links into a narrow bar**.
- Touch targets ≥44px; destinations and auth state preserved.
- Sticky header `z-40` — fine; Studio sticky preview sits below when signed-in.

### Footer (`site-footer.tsx`)

- Stacks to one column under `md`; link list vertical with 44px targets.
- Long disclaimer wraps via normal flow + `min-w-0`.
- **Minor:** dense link list is tall on mobile but readable; no horizontal overflow expected.

**Verdict:** Chrome mostly passes P19 rules; only verify after profile/studio changes that sticky header + new heroes don’t cause overflow.

---

## 5. Share Kit (regression boundary)

| Check | Status |
|-------|--------|
| Fixed 1080×1080 | Confirmed `SHARE_CARD_SIZE` |
| Player path `render-player.ts` (C+) | Unchanged by this audit |
| Tool/team legacy path | Out of scope |
| Live CSS preview ≠ PNG | Documented; PNG must not become “responsive” |

---

## 6. Viewport matrix (expected behavior today)

| Viewport | Studio | Public profile |
|----------|--------|----------------|
| 1440×900 | Two-col + sticky preview; strong arena identity | Wide light profile; side-by-side hero OK visually but off-brand vs C+ |
| 1024×768 | Two-col at `lg` edge; sticky may feel tight vertically | Same light layout |
| 768×1024 | Single column; collapsible preview; no tablet design | Side-by-side hero still; attrs 2-col |
| 430×932 / 390×844 / 375×812 | Collapsed preview; section-nav scroll; truncated names | Compressed hero; light cards |
| 320×720 | Highest risk: nav rail + 2-col preview attrs + 128px public avatar | Overflow risk if any child lacks `min-w-0` (public hero most likely) |

---

## 7. Severity-ranked findings

1. **P0 — Public profile hero** always side-by-side with fixed 128px portrait; no mobile stacked composition; light theme vs FRAGIX arena.
2. **P0 — Live preview (Studio)** keeps desktop C+ side-by-side + 4-col attrs on narrow widths; values truncate.
3. **P1 — No tablet intermediate** for either surface (768–1023).
4. **P1 — Identity header** truncates display name/handle instead of safe wrap.
5. **P2 — Section nav** horizontal scroll eats vertical space; needs wrap or denser-but-wrapping pattern without losing destinations.
6. **P2 — Sticky preview** should respect short viewports (`@media (min-height: …)` or similar).
7. **P3 — Nav/footer** largely OK; re-QA only.

---

## 8. Implementation implications (Phase 1–2 — not started)

**Do**

- Mobile-first reusable layout primitives for studio panels / public hero / attribute grids.
- Studio: keep `lg` two-column; improve collapsed preview CTA; stack or reflow live-preview hero under ~sm; wrap long names; soften section nav height.
- Public: dedicated stacked mobile hero; tablet rebalance; bring webpage closer to Competitive Arena / C+ **composition** without touching PNG renderer.
- `min-width: 0`, fluid type with clamps, no horizontal page scroll.

**Do not**

- Change server actions, Zod, RLS, privacy, ownership eligibility, or Share Kit canvas composition/size.
- Add features or migrations.
- Make the 1080 PNG responsive.

---

## 9. Phase 0 exit

| Deliverable | Status |
|-------------|--------|
| Breakpoints / fixed widths / grids / overflow / sticky / type / images / touch / wrapping / forms / share preview | Documented above |
| Code change | **None** |
| Commit / push / deploy | **None** |
| Dirty worktree | Preserved (`2809761` + prior untracked P14/P15/P17/P18 artifacts) |

**Next milestone:** Phase 1 responsive design rules → Phase 2 implementation (after this audit stands).
