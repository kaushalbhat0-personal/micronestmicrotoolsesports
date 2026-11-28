# 04 — P17 Implementation notes

## Design reconciliation

| Source | Observation | Implementation decision |
|---|---|---|
| Desktop truth PNG | Partial light chrome drift | **Dark arena for desktop + mobile** |
| Mobile truth / states board | Dark Competitive Arena | Adopted |
| Share preview in some Stitch frames | Paper-white card | **Share Kit dark canvas fields** via `LiveCardPreview` + `buildPlayerShareSpec` |
| Completeness including ownership | Stitch falsehood | Completeness = 4 canonical checks only |
| Country “national circuit” | Stitch falsehood | ISO alpha-2 only |
| Secondary role / stats / tiers | Unsupported | Omitted |

Tokens: existing `arena-*` / `accent-*` / `paper` / `steel-*` plus new `success` / `warning` / `danger` for dark-surface AA status text.

## Functional mapping

| Studio module | Implementation |
|---|---|
| Identity header | `studio/identity-header.tsx` |
| Live card | `studio/live-card-preview.tsx` → Share Kit spec + copy/export |
| Personal | `profile-details-section.tsx` + `avatar-section.tsx` |
| Game BGMI | `game-details-section.tsx` (chip radios/checkboxes) |
| Private ID | `bgmi-player-id-section.tsx` (disclosure) |
| Discovery | `discoverability-section.tsx` (+ ownership eligibility pill) |
| Game visibility | `game-visibility-section.tsx` |
| Ownership | `bgmi-ownership-verification-section.tsx` (same actions/states) |
| Account | `handle-section.tsx` + `danger-zone-section.tsx` |
| Shell | `page.tsx` two-column layout |

## Product-truth / security

- No new fields, migrations, or eligibility logic changes.
- Completeness rule unchanged.
- Consent not cleared by ownership state.
- Preview / PNG uses public share projection only (no Player ID / evidence).
- `#bgmi-ownership-verification` id preserved for e2e selectors.
