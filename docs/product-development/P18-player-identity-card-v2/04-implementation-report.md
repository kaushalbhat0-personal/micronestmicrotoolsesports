# P18 — C+ Implementation Report

## 1. Verdict

**PASS** — Direction C+ player identity card is implemented in Share Kit Canvas + Identity Studio live preview. Tool/team cards keep the legacy layout. Public projection boundary preserved. No commit / push / deploy / DB changes.

## 2. Git baseline and final status

| Item | Value |
|---|---|
| Branch | `main` |
| Baseline HEAD | `fc4d83d` (`feat(profile): launch FRAGIX Player Identity Studio`) |
| Dirty work | Preserved (P15/P17 evidence + P18 docs) |
| Commit | **Not created** (per stop conditions) |

## 3. Files changed

### Source

| File | Change |
|---|---|
| `src/lib/share-kit/render.ts` | Dispatcher: player → C+, tool/team → legacy |
| `src/lib/share-kit/render-player.ts` | **New** — P18 C+ canvas layout |
| `src/lib/share-kit/render-tool.ts` | **New** — extracted legacy tool/team layout |
| `src/lib/share-kit/mark.ts` | **New** — shared mark / frame / brackets |
| `src/lib/share-kit/portrait.ts` | `sharePlayerPortraitSize()` = 320 |
| `src/lib/share-kit/fonts.ts` | Warm larger Oswald/Geist specs for C+ |
| `src/lib/share-kit/index.ts` | Export player portrait size |
| `src/lib/share-kit/share-kit.test.ts` | C+ privacy + omit-empty modules tests |
| `src/features/player-profile/share/player-card-model.ts` | Attribute rows only (handle/game in hero subtitle) |
| `src/features/player-profile/share/player-card-model.test.ts` | Assert no Handle/Game rows |
| `src/app/settings/profile/_components/studio/live-card-preview.tsx` | CSS C+ preview from `ShareCardSpec` |

### Docs / evidence

`docs/product-development/P18-player-identity-card-v2/` (design package + `04-implementation-report.md` + `evidence/impl/png/*` + studio harness screenshots).

## 4. Final composition (C+)

Canvas **1080×1080**, margin **56px**.

1. **Header** — FRAGIX mark + PLAYER IDENTITY + Global Esports Network; hairline rule; outer frame + corner brackets.
2. **Hero** — Portrait **left 320×320** (cover crop / monogram); display name dominant (Oswald ~64px); crimson rule; `@handle` + game chip from subtitle.
3. **Attributes** — Compact modules under hero (IGN + optional role / region / play modes / availability); omit empties; reflow columns; role gets crimson micro-accent.
4. **Footer** — Docked under attributes: FRAGIX + tagline, destination URL chip, disclaimer ≥15px.

## 5. Canvas renderer results

- Deterministic PNG via existing `renderShareCardBlob` + `image/png`.
- Avatar load before canvas create; CORS + safe URL rules unchanged; broken URL → monogram.
- Fonts via `ensureShareFonts` before measure/draw.
- Evidence: `evidence/impl/png/01`–`10` (including tool card regression `10-tool-card-unchanged.png`).

## 6. Identity Studio preview results

- Preview consumes `buildPlayerShareSpec` (same model as PNG).
- Portrait left, name right, attribute grid from `spec.rows`, footer URL + disclaimer.
- Deliberate differences vs PNG: scaled type, responsive 2→4 column attrs, no canvas text metrics, no radial wash.

## 7. Desktop / mobile visual evidence

| Asset | Notes |
|---|---|
| `evidence/impl/png/*.png` | Real Share Kit renderer outputs |
| `evidence/impl/studio/studio-1440.png` | CSS harness 1440 |
| `evidence/impl/studio/studio-1024.png` | CSS harness 1024 |
| `evidence/impl/studio/studio-390.png` | CSS harness 390 |
| `evidence/impl/studio/studio-375.png` | CSS harness 375 |

Authenticated `/settings/profile` screenshots were not captured in this pass (no login session). CSS harness mirrors the live preview component structure for viewport evidence.

## 8. Edge-case matrix

| Case | PNG | Result |
|---|---|---|
| Long display name + avatar | `01-long-name-avatar.png` | Wraps/truncates; exports |
| Short name + avatar | `02-short-name-avatar.png` | OK |
| No avatar → monogram | `03-no-avatar-monogram.png` | OK |
| Broken avatar URL | `04-broken-avatar-url.png` | Monogram; PNG OK |
| Missing region/modes | `05-missing-region-modes.png` | Columns collapse |
| Long IGN | `06-long-ign.png` | Truncates with ellipsis |
| Long handle | `07-long-handle.png` | Truncates |
| All optional fields | `08-all-optional-fields.png` | 5 modules incl. availability |
| Wide portrait aspect | `09-portrait-aspect-wide.png` | Cover crop |
| Tool card unchanged | `10-tool-card-unchanged.png` | Legacy layout |

## 9. Privacy verification

- No BGMI Player ID, evidence, email, UUIDs, or invented verification badges on canvas.
- Disclaimer branch preserved (`ownershipReviewed` eyebrow/disclaimer only).
- Share still works without ownership review.
- Unit assertions reject private substrings / empty module collapse.

## 10. Typecheck / lint / tests / build

| Gate | Result |
|---|---|
| `npm run typecheck` | PASS |
| `npm run lint` | PASS (0 errors; pre-existing docs console warnings) |
| `npm run test` (unit) | PASS — 118 files / 1109 tests |
| `npm run build` | PASS |

## 11. Remaining issues / limitations

- Authenticated Identity Studio page screenshots still pending a signed-in session.
- Availability still appears as a 5th module when populated (contract preservation); C brief listed four primary modules — acceptable collapse behavior.
- CSS preview is hierarchical parity, not pixel-identical to 1080 canvas.
- `render-bundle.js` is a generated evidence helper (esbuild IIFE); regenerate via `evidence/impl/bundle-renderer.mjs`.

## 12. Explicit confirmation

- **No commit**
- **No push**
- **No deploy**
- **No database / RLS / schema / auth / ownership logic changes**
