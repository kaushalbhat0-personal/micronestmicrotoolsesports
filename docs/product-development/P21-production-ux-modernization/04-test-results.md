# P21 — Test results

## Automated gates

| Gate | Result |
|------|--------|
| Typecheck | PASS |
| Lint | PASS (0 errors; pre-existing docs warnings) |
| Unit suite | **1129 passed** / 121 files |
| Production build | PASS |
| Playwright `e2e/home.spec.ts` + `e2e/players.spec.ts` | **9 passed** against `next start` :3021 |

Note: stale Turbopack HMR on long-lived `:3017` failed client hydration for filter disclosure; production build served via `:3021` confirmed the control works.

## Viewport overflow (production build)

Script: `evidence/capture-viewports.mjs` → `evidence/overflow-report.json`

Routes: `/`, `/players`, `/teams`, `/tournaments`, `/news`, `/tools`, `/login`, `/about`  
Widths: 320, 375, 390, 430, 768, 1024, 1280, 1440  

Initial capture found a 3px overflow on `/login` at 320px; fixed via `AuthPageShell` `overflow-x-clip` / `min-w-0` and full-width auth inputs. Re-checked: `/login` @320 → `overflow: false`.

## Share Kit / ownership

Unit coverage retained: `share-kit.test.ts`, `bgmi-ownership-ui.test.tsx`, `bgmi-player-id-privacy.test.ts`, evidence upload form tests — all green in the full suite.

## Authenticated visual gaps

Identity Studio accordion / ownership evidence picker — **NOT re-verified in browser** this milestone (no authorized session). Prior P20 unit + production smoke remain the last auth visual baseline.
