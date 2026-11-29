# QA report — P25.1

## Quality gates

| Gate | Result |
|---|---|
| TypeScript `tsc --noEmit` | PASS |
| ESLint | PASS (0 errors; pre-existing docs script warnings only) |
| Unit suite (`npm test`) | PASS — 131 files / 1175 tests |
| Playwright `e2e/home.spec.ts` | PASS — 3/3 against `http://localhost:3036` |
| Production build (`npm run build`) | PASS |

## Viewport overflow (local production server `:3036`)

Routes: `/`, `/about`, `/players`, `/tournaments`, `/campaigns/bgmi-season`

| Width | Overflow-X |
|---|---|
| 1440 | PASS (none) |
| 1024 | PASS (none) |
| 768 | PASS (none) |
| 390 | PASS (none) |
| 375 | PASS (none) |
| 320 | PASS (none) |

## Homepage checks

| Check | Result |
|---|---|
| Hero hierarchy (brand + tagline + H1 + CTAs) | PASS |
| CTA clarity (Join as a player / Host a tournament / Explore tournaments) | PASS |
| Carousel next/prev + pagination | PASS |
| Fictional profile disclosure | PASS |
| No autoplay | PASS (unchanged) |
| Reduced-motion classes present | PASS |
| Navigation Discover labels | PASS |
| Honest tournament empty state | PASS |
| Heading hierarchy | PASS |
| Focus-visible styles on CTAs / carousel | PASS |
| Footer + mobile nav | PASS |

## Authenticated flows

NOT TESTED — no authorized authenticated session in this milestone.

## Browser MCP

Local homepage snapshot at mobile viewport confirmed brand-led hero and primary CTA. Full multi-viewport overflow verified via Playwright script (not MCP Emulation alone).
