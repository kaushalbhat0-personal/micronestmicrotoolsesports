# P23 — Test and release report

## Gates (pre-commit)

| Gate | Result |
|------|--------|
| `npm run typecheck` | Pass |
| `npm run lint` | Pass (0 errors; pre-existing docs warnings) |
| `npm test` | Pass — 124 files / 1149 tests |
| `npm run build` | Pass |
| Playwright `home` + `players` + `teams` | Pass — 12/12 against fresh `:3033` |

## Critical fix during gates

`countActiveFilters` initially lived in a `"use client"` module and was called from Server Components → HTTP 500 on directory pages. Moved to `src/components/shared/count-active-filters.ts` (server-safe).

## Viewports

| Width | Evidence |
|-------|----------|
| 390 | Playwright filter disclosure (players, teams, tournaments) |
| Desktop default | Playwright home/players/teams |
| 320 / 768 / 1024 / 1280 / 1440 authenticated | NOT TESTED (no authorized session) |

## Authenticated visual QA

NOT TESTED — no production data mutation; workspace covered by unit tests + static review.

## Release

Filled after push/deploy:

- Starting SHA: `601c324bf79c7fdb20b9995f581740305f57c27c`
- Final SHA:
- Message: `feat(product): complete player and team experience`
- Vercel deployment:
