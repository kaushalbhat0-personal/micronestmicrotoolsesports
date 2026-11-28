# P17 — Player Identity Studio (Screen 01)

Google Stitch UI/UX redesign of FRAGIX `/settings/profile` into a premium, gaming-native **Player Identity Studio**.

**Scope:** visual + interaction redesign only. No new product capabilities.

## Deliverables

| # | Deliverable | Path |
|---|---|---|
| 1 | Desktop screen | `evidence/desktop-truth.png` + `stitch/desktop-truth.html` |
| 2 | Mobile screen | `evidence/mobile-truth.png` + `stitch/mobile-truth.html` |
| 3 | Component / interaction states | `evidence/component-states.png` + `02-component-states.md` |
| 4 | Design tokens & typography | `DESIGN.md` |
| 5 | Design rationale | `01-design-rationale.md` |
| 6 | Implementation DESIGN.md | `DESIGN.md` |
| — | Stitch falsehood audit | `03-stitch-audit.md` |

## Stitch

- Project: **FRAGIX — Player Identity Studio** `288037310388152669`
- System: Competitive Arena — Identity Studio `assets/2097637075696646739`
- Open: https://stitch.withgoogle.com

## Architecture (preserved modules)

1. Identity header + completeness  
2. Live player-card preview (Share Kit fields only)  
3. Personal identity (details + avatar)  
4. Game identity BGMI (chips) + private Player ID disclosure  
5. Player discovery (consent + eligibility + game visibility)  
6. BGMI ownership trust states  
7. Account controls (handle + danger zone)

## Next step (implementation — not this package)

Compose `page.tsx` shell + restyle existing `_components/*` against `DESIGN.md`, using truth-pass screens as visual QA. Strip items in `03-stitch-audit.md`.
