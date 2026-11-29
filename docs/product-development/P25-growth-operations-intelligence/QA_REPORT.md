# P25 — QA report

## Commands

| Command | Result |
|---------|--------|
| `npm run typecheck` | PASS |
| `npm run lint` | PASS (0 errors; pre-existing docs warnings) |
| `npm test` | PASS — **1175** tests / 131 files |
| `npm run build` | PASS (`/workspace/admin/growth` listed) |
| Playwright `e2e/p25-growth-intelligence.spec.ts` + `e2e/p24-admin-control-center.spec.ts` | PASS — **11/11** on local prod `:3035` |

## Coverage added

- `growth-math.test.ts` — windows, rates, ages, C1A eligibility mirror
- `growth-intelligence.test.ts` — super-admin gate, funnel, consent≠eligibility, no private ID leakage
- Admin routes audit includes growth page
- Playwright anonymous growth gate + invalid window

## Browser

| Scenario | Status |
|----------|--------|
| Anonymous `/workspace/admin/growth` | PASS |
| Invalid `?window=` | PASS |
| Authenticated Control Center visual QA | **NOT TESTED** (no authorized session) |

## Known limitations

- Completeness / eligibility / roster distincts bounded at 5000 rows
- Authenticated dense UI / viewport overflow for Growth: NOT TESTED
