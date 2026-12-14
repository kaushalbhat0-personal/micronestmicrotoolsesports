# UI-01F — Final acceptance report

Date: 2026-12-01  
Branch: `feat/organiser-verification-discord`  
Local HEAD at audit: `d95433094c862c2b6265bfde37f492fc571b082a`  
Brief expected HEAD note: brief cited `d1512a4`; production and branch tip include follow-up `d954330` (`.vercelignore` public PNG allowlist).

## Production deployment

| Check | Result |
| --- | --- |
| Deployed alias | `https://micronestmicrotoolsesports.vercel.app` |
| Deployment ID | `dpl_2L3YJ4Z7jPp9CEcCMwP2sCwnGzEC` |
| Deployed ref | `main` |
| Deployed SHA | `d95433094c862c2b6265bfde37f492fc571b082a` |
| Ready state | READY |
| `/assets/Logo/fragix-logo.png` | **HTTP 200**, `Content-Type: image/png`, length `2093774` |
| Header logo | Renders (Playwright + browser evidence) |
| Hero logo | Renders |
| Broken images | None on homepage audit |

## 1. Responsive QA

Viewports tested on production: **1440 / 1024 / 768 / 390 / 360**.

Routes captured: `/`, `/tournaments`, `/players`, `/organizers`, `/login`.

| Surface | Overflow | Notes |
| --- | --- | --- |
| Homepage | 0 px all viewports | Hero stacks cleanly; spotlight empty state readable at 360 |
| Tournament discovery | 0 px | Empty published list honest; filters usable |
| Players directory | 0 px | Consent-first empty/list layout holds |
| Organisers directory | 0 px | OK |
| Login | 0 px | OK |
| Nav / footer | 0 px | Mobile menu + footer links intact |

Evidence: `evidence/ui01f-*.png`, `evidence/ui01f-capture-report.json`, `evidence/capture-ui01f.mjs`.

Auth-gated organiser workspace / create-edit / Super Admin moderation were not re-captured live in this pass. Prior UI-01D/E evidence remains authoritative for those layouts; code review confirms sectioned forms, 44px targets, and status messaging.

## 2. Accessibility

See `UI-01F-accessibility-audit.md`.

Summary: homepage landmarks, heading hierarchy, named controls, logo decorative `alt`, spotlight empty CTAs, carousel a11y contracts, reduced-motion, and focus-visible patterns pass for public surfaces. Residual: live keyboard pass on auth-gated moderation/organiser dialogs.

## 3. Brand consistency

| Token | Expected | Runtime |
| --- | --- | --- |
| Saffron | `#FF9933` | `--color-accent-600` |
| White | `#FFFFFF` | paper / primary foreground |
| India green | `#138808` | `--color-success` |
| Navy | `#000080` | `--color-navy-800` |
| Arena | `#0A0E14` | `--` / `arena-950` |

- Official logo artwork unchanged; served via space-free `/assets/Logo/fragix-logo.png`.
- Status differentiation: success (green), warning (amber), danger (rose), accent (saffron), info (navy) via `Badge` tones + text labels.
- Green reserved for success/verified/approved — not used to invent tournament approval.
- **Fix applied locally (uncommitted):** `game-identity-panel.tsx` gradient replaced legacy `rgba(244,88,0…)` with accent CSS variables for tricolour consistency.

## 4. Product behaviour on production

| Check | Result |
| --- | --- |
| Verified-player spotlight | Empty state: “Be the first player featured on FRAGIX.” |
| Fictional demos | Not present (no “Fictional showcase” / demo-players) |
| Spotlight CTAs | Create player profile + Discover players |
| Public tournaments | Published-only empty copy when none listed |
| Feature flags / RPC contracts | Unchanged in this QA pass (no schema/flag edits) |

## 5. Regression

| Gate | Result |
| --- | --- |
| Unit tests | **1325 passed** / 151 files |
| TypeScript | **pass** |
| Lint | **0 errors** (warnings only in docs scripts / pre-existing) |
| Production build | **pass** |

No changes to authentication, organiser verification RPCs, tournament moderation lifecycle, slug immutability, external registration links, public visibility rules, feature flags, or database contracts in this QA pass.

## 6. Findings by severity

| Severity | ID | Finding | Action |
| --- | --- | --- | --- |
| Critical | — | None | — |
| High | — | None (logo 404 resolved by `d954330` `.vercelignore` allowlist) | Verified on production |
| Medium | — | None blocking | — |
| Low | F1 | Auth-gated organiser/moderation not live-screenshot in UI-01F | Accept residual; use UI-01D/E evidence |
| Low | F2 | Dialog focus-trap not re-proved live for moderation confirms | Accept residual |
| Low | F3 | Tournament game-identity panel used legacy orange RGB in gradient | Fixed locally (uncommitted) |
| Info | F4 | Brief expected HEAD `d1512a4`; deploy SHA is `d954330` | Documented |

## 7. Evidence index

- `evidence/capture-ui01f.mjs`
- `evidence/ui01f-capture-report.json`
- `evidence/ui01f-home-{1440,1024,768,390,360}.png`
- `evidence/ui01f-tournaments-*.png`
- `evidence/ui01f-players-*.png`
- `evidence/ui01f-organizers-*.png`
- `evidence/ui01f-login-*.png`
- `evidence/ui01f-home-logo-header-hero-1440.png`
- `evidence/ui01f-home-footer-1440.png`
- `evidence/ui01f-prod-home-recheck-1440.png`
- `UI-01F-accessibility-audit.md`
- Prior: UI-01D/E organiser + moderation screenshots

## 8. Git protection

- No commit / push / deploy performed for UI-01F evidence.
- Unrelated P14–P23 / launch-readiness dirty files preserved.
- Local uncommitted QA-only change: `game-identity-panel.tsx` accent gradient (optional to include in a later commit).

## 9. Acceptance verdict

**PASS for public UI-01B–E surfaces on production (`d954330`)**, with documented low-severity residual items limited to auth-gated live keyboard/dialog re-verification and one uncommitted brand-token polish.

Stopped for review.
