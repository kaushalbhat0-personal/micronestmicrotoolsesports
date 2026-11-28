# P21 — Audit findings

## Severity legend

- **P0** — Broken route, privacy leak, or a11y blocker
- **P1** — Visual system fracture that harms brand coherence
- **P2** — Density / rhythm / polish issues
- **P3** — Nice-to-have consistency

## Observed (code + production structure)

| Severity | Finding | Resolution in P21 |
|----------|---------|-------------------|
| P1 | Teams/orgs/brands used plain slate H1 shells while players/tournaments/news used arena heroes | Shared `DirectoryHero` applied |
| P1 | Header `max-w-6xl` vs marketing/directories `max-w-5xl` misalignment | Unified to `max-w-6xl` |
| P1 | `MarketingCTA` always `w-full` broke desktop CTA groups | `sm:w-auto` |
| P2 | Homepage density: 5 trust pills, 3 tournament specimens each with directory links, monotone paper rhythm | Thinned markers/specimens; arena tools band; sharp wrapper |
| P2 | Pathways omitted Organizers despite header Discover | Added Organizers pathway |
| P2 | Duplicate invalid-filter banners + hero markup across 8 directories | `InvalidFiltersBanner` + `DirectoryPageShell` |
| P2 | Auth pages lacked shared Competitive Arena chrome | `AuthPageShell` |
| P3 | Team/org/brand cards used soft `rounded-lg` vs sharp brand | Sharp paper cards |
| P3 | Unused marketing orphans (`roadmap-strip`, stale ecosystem) | Left unused; not remounted |

## Inferred risks (not fully browser-verified on every route)

- Filter forms on non-player directories still lack mobile disclosure (players only).
- Detail pages still split light (teams/orgs/brands) vs arena (players) — intentional for player identity; further unification deferred.
- Workspace moderation queue cards retain rounded chrome (disabled shell).

## Untested visually this milestone

- Authenticated Identity Studio accordion interactions (covered by prior P20 unit tests).
- Every width at 320–1440 on every route (representative widths captured in evidence where available).
