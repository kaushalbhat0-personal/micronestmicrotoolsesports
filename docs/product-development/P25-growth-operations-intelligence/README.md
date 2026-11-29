# P25 — Growth & Operations Intelligence

Growth intelligence workspace for FRAGIX super-admins, extending the P24 Control Center.

## Objective

Help administrators understand platform growth, player activation, public discovery readiness, verification backlog, team activity, and tournament-organiser activity using **real database counts only**.

## Delivered

| Area | Route / module | Status |
|------|----------------|--------|
| Growth overview | `/workspace/admin/growth` | Live |
| Activation funnel | same | Live |
| Discovery readiness | same | Live |
| Verification ops | same + link to ownership queue | Live |
| Teams & tournaments | same | Live |
| Operational attention | same | Live |
| Window filter | `?window=7\|30\|90\|all` | Live |
| Methodology / unavailable metrics | same | Live |

## Key files

- `src/server/admin/growth-math.ts` — pure window/rate/eligibility helpers
- `src/server/admin/growth-intelligence.ts` — authorized aggregates
- `src/app/workspace/admin/growth/page.tsx` — thin route
- `src/components/admin/growth-*.tsx`, `rate-metric-card.tsx`
- Nav: Control Center **Growth** item

## Release

See `RELEASE_REPORT.md` and `QA_REPORT.md`.
