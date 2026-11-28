# P21 — Design decisions

## Brand lock

Competitive Arena remains the single system:

- Carbon (`arena-950`), paper, steel, restrained crimson (`accent-600`).
- Oswald display + Geist sans.
- Sharp geometry (0 radius on marketing via `.marketing-sharp`; directories move toward square cards).

Rejected external “gaming purple / neon” suggestions from generic design tooling — conflicts with FRAGIX brand rules.

## Shared primitives added

| Primitive | Purpose |
|-----------|---------|
| `DirectoryPageShell` | Canonical `max-w-6xl` page padding |
| `DirectoryHero` | Arena directory hero (eyebrow + H1 + lede) |
| `InvalidFiltersBanner` | Shared invalid query status |
| `DirectoryEmptyPanel` | Shared empty panel (available for results) |
| `AuthPageShell` | Signup / login / forgot-password frame |
| `FRAGIX_CONTENT_WIDTH` | Shared width constant used by `Container` |

## Responsive standard

| Breakpoint | Expectation |
|------------|-------------|
| 320–430 | Single column; CTAs stack full-width; heroes readable; no overflow |
| 768 | Filters/grid begin multi-column where already designed |
| 1024–1440 | `max-w-6xl` content aligns with sticky header; marketing section rhythm |

## Homepage

1. Brand-first hero retained.
2. Trust markers reduced to three factual guarantees.
3. Tools section uses `tone="arena"` for mid-page rhythm.
4. Organizers added to discovery pathways.
5. Tournament specimens reduced; per-card directory links removed (section CTA remains).
6. Closing CTA width aligned to chrome while copy stays centered.

## Non-goals

- No schema/RLS/RPC/ownership changes.
- No Share Kit PNG redesign.
- No fabricated stats or testimonials.
- No remount of stale roadmap strip.
