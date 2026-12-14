# UI-01F — Accessibility audit

Date: 2026-12-01  
Scope: Homepage, tournament discovery, player spotlight, nav/footer, and code review of organiser + Super Admin moderation surfaces.  
Target: WCAG 2.2 AA where practical.

## Method

- Production browser accessibility snapshot (`micronestmicrotoolsesports.vercel.app`).
- Playwright viewport captures with `prefers-reduced-motion: reduce`.
- Static code review of spotlight carousel, header/footer, moderation/organiser forms.
- Automated checks: broken images, missing `alt`, unnamed buttons, landmark presence, overflow.

## Findings

| ID | Severity | Surface | Finding | Status |
| --- | --- | --- | --- | --- |
| A1 | Pass | Home / global | Single `h1` on homepage; section `h2`/`h3` hierarchy intact | Pass |
| A2 | Pass | Home | Landmarks present: banner, main, contentinfo, multiple nav regions | Pass |
| A3 | Pass | Logo | `alt=""` when adjacent visible “FRAGIX” text labels the brand (decorative) | Pass |
| A4 | Pass | Logo | Production logos load (`naturalWidth=2000`, no broken images) | Pass |
| A5 | Pass | Spotlight | Empty state copy + CTAs (“Create player profile”, “Discover players”) have accessible names | Pass |
| A6 | Pass | Spotlight | Multi-player mode: `aria-roledescription="carousel"`, labelled prev/next, tablist indicators, `aria-live` slide announcements, pause control | Pass (unit + code) |
| A7 | Pass | Spotlight | `prefers-reduced-motion` disables autoplay; hover/focus pauses rotation | Pass (code) |
| A8 | Pass | Controls | Automated scan: `buttonsWithoutName = 0` on homepage | Pass |
| A9 | Pass | Touch | Primary CTAs and carousel controls use `min-h-[44px]` / `min-w-[44px]` | Pass |
| A10 | Pass | Focus | Interactive marketing/chrome uses `focus-visible:outline-*` rings | Pass (code/visual) |
| A11 | Pass | Status | Tournament/moderation badges use text labels + tone (not colour alone) | Pass (code) |
| A12 | Low | Auth surfaces | Organiser workspace / moderation queue not live keyboard-tested in this pass (auth-gated). Covered by UI-01D/E evidence + code review of labels/`role="alert"`/`role="status"` | Residual |
| A13 | Low | Dialogs | Super Admin confirm-publish group uses `role="group"`; full dialog focus-trap not re-exercised live | Residual |
| A14 | Info | Contrast | White / saffron on arena and white CTAs on saffron follow documented AA notes in `globals.css` | Pass with documented large-text caveats |

## Carousel / reduced motion

- Auto-rotate interval: 6000 ms (within 5–7 s).
- Pause on hover, focus, and explicit Pause control.
- Reduced-motion media query skips interval setup.

## Screen reader notes

- Empty spotlight is announced via heading “Be the first player featured on FRAGIX.”
- Active slide uses polite live region: “Showing {name}… Slide N of M.”
- Skip link “Skip to content” present on production homepage.

## Verdict

Public marketing surfaces meet practical WCAG 2.2 AA expectations for this release. Remaining items are auth-gated live keyboard/dialog verification, not blocking public acceptance.
