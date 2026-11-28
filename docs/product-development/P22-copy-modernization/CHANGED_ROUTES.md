# P22.2 — Changed routes / surfaces

Copy-only presentation changes. Routes and SEO behavior unchanged except wording in page bodies/metadata descriptions where noted.

## Marketing / public

| Route / surface | Change |
|-----------------|--------|
| `/` | Hero sample showcase, pathways, tournaments, editorial, tools, closing CTA |
| `/about` | Audience + availability wording polish |
| `/campaigns/bgmi-season` | Sample card disclosure |
| Footer (global) | Availability + trademark disclaimer polish |
| `/organizations`, `/organizations/[slug]` | Deferred shell lede |
| `/brands`, `/brands/[slug]` | Deferred shell lede |
| `/tournaments` (results empty) | Empty-state sentence |
| `/tools/[slug]` (unavailable runner) | Runner empty copy |
| `/players` (avatar a11y) | Default avatar label |
| `/teams/[slug]` | Public roster privacy note |
| Org/brand profile sections | Recruitment/sponsorship notes (when discovery enabled) |

## Workspace (presentation)

| Surface | Change |
|---------|--------|
| Team permission note | “not available yet” |
| `/workspace/articles` | Publishing status wording |

## Shared components

- `demo-player-showcase.tsx`, `demo-players.ts`
- `tournament-showcase.tsx`, `editorial-guides.tsx`, `ecosystem.tsx`, `roadmap-strip.tsx`
- `audience-pathways.tsx`, `closing-cta.tsx`, `tools-showcase.tsx`, `arena-hero.tsx`
- `launch-deferred.tsx`, `site-footer.tsx`
- Campaign `specimen-card.tsx`

## Tests updated

- `demo-players.test.ts`, `demo-player-showcase.test.tsx`, `marketing.test.tsx`
- `e2e/home.spec.ts`
- Campaign, teams, orgs, brands, players, workspace permission component tests
