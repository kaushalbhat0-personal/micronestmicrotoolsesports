# UI-01D — Organiser Workspace & Tournament Form Redesign

**Branch:** `feat/organiser-verification-discord`  
**HEAD:** `536bf12a5af51f58fbc6fb9725b3371b888b83b2`  
**Status:** Complete (uncommitted). UI-01B/UI-01C changes preserved. No commit/push/deploy.

## 1. Files changed (purpose by group)

### Presentation / conversion
- `src/features/tournaments/domain/presentation.ts` — `wallTimeToIsoInstant`, `isoInstantToWallParts` (IST-aware wall ↔ timestamptz).
- `src/features/tournaments/domain/presentation.test.ts` — datetime round-trip + IST offset tests.
- `src/app/workspace/organizer/_lib/forms.ts` — accepts `startsDate`/`startsTime` + `entryFeeRupees` (legacy ISO/minor still accepted).

### Shared form UI
- `src/app/workspace/organizer/tournaments/_components/tournament-form-fields.tsx` — section chrome, date/time, ₹ fields, region/format/timezone selectors.
- `src/app/workspace/organizer/tournaments/_components/tournament-draft-form.tsx` — 6-section create form, human labels.
- `src/app/workspace/organizer/tournaments/_components/tournament-edit-form.tsx` — sectioned edit + wall/rupee defaults.
- `src/app/workspace/organizer/tournaments/_components/tournament-lifecycle-actions.tsx` — arena-styled submit/withdraw.
- `src/app/workspace/organizer/tournaments/_components/tournament-form-ui.test.tsx` — wording + state presentation tests.

### Workspace chrome
- `src/app/workspace/organizer/_components/workspace-shell.tsx` — graphite shell + page header.
- `src/app/workspace/organizer/_components/workspace-nav.tsx` — active tab + mobile scroll.
- `src/app/workspace/organizer/_components/workspace-states.tsx` — empty/loading/error/sign-in arena states.
- `src/app/workspace/organizer/_components/verification-section.tsx` — arena verification panel (no publishing implication).
- `src/app/workspace/organizer/page.tsx` — workspace overview redesign + trust labels.
- `src/app/workspace/organizer/tournaments/page.tsx` — list/status cards + human lifecycle badges.
- `src/app/workspace/organizer/tournaments/new/page.tsx` / `[id]/edit/page.tsx` — shell + wall/rupee initial values.

### Tests / evidence
- `src/features/tournaments/tests/p27-2-ui-moderation.test.ts` — wall/rupee boundary + label wiring.
- `docs/product-development/UI-01-fragix-redesign/evidence/ui01d-*.png` + `capture-ui01d.mjs`.

## 2. Date/time conversion design

- UI collects **local date** (`YYYY-MM-DD`) + **time** (`HH:MM`) + IANA timezone (default `Asia/Kolkata`, labeled **India Standard Time (IST)**).
- At the form boundary, `wallTimeToIsoInstant` converts wall clock → UTC ISO instant using iterative offset matching (does **not** treat wall time as UTC).
- Edit pages use `isoInstantToWallParts` so stored timestamptz displays correctly in the tournament timezone.
- Legacy `startsAt`/`endsAt` ISO fields remain accepted for existing tests/callers.
- Start/end order validation and optional registration-closes null semantics are unchanged at Zod/RPC.

## 3. Rupee conversion design

- UI fields `entryFeeRupees` / `prizePoolRupees` with `₹` prefix; Indian grouping accepted on parse.
- `parseRupeesToMinor` uses integer arithmetic only (whole × 100 + frac); empty → omit/null; `0` → free entry.
- `minorToRupeeInput` feeds edit defaults; storage remains integer minor units via existing RPCs.
- Legacy `entryFeeMinor` / `prizePoolMinor` still accepted.

## 4. RPC / schema / lifecycle / security

Unchanged: create/update/submit/withdraw RPC contracts, Zod domain constraints (presentation-compatible refinements only), ownership/membership checks, lifecycle transitions, moderation rules, public visibility, feature flags. Mutations still go through authenticated server actions → RPC wrappers only.

## 5. Verification results

| Check | Result |
| --- | --- |
| Focused Vitest (presentation, p27-2 UI, form UI, routes) | 42 passed |
| `tsc --noEmit` | Pass |
| `npm run lint` | 0 errors (pre-existing docs warnings only) |
| `npm run build` | Pass |

## 6. Screenshots

Under `docs/product-development/UI-01-fragix-redesign/evidence/`:

- `ui01d-organizer-desktop-1440.png`
- `ui01d-organizer-mobile-390.png`
- `ui01d-organizer-tablet-768.png`
- `ui01d-organizer-laptop-1024.png`
- `ui01d-organizer-mobile-360.png`
- `ui01d-create-desktop-1440.png` / `ui01d-create-mobile-390.png` (gate: choose organiser / sign-in)
- `ui01d-edit-desktop-1440.png` / `ui01d-edit-mobile-390.png` (list gate while anonymous)

**Limitation:** No authenticated organiser session in the capture environment, so full create/edit field sections were verified via unit/static tests and code review rather than live filled-form screenshots.

## 7. Feature flags (unchanged)

- `ORGANIZER_WRITES_ENABLED` = false
- `TOURNAMENT_WRITES_ENABLED` = false
- `MODERATION_WRITES_ENABLED` = false
- `TOURNAMENT_MODERATED_PUBLISHING_ENABLED` = true

## 8. Git

- Branch: `feat/organiser-verification-discord`
- HEAD: `536bf12`
- Working tree remains dirty with UI-01B/C/D + pre-existing unrelated files. Nothing committed.

## 9. Remaining notes

- Tournament URL slug still collected (human label “Tournament URL”); value remains lowercase hyphenated slug for the existing contract.
- Timezone selector keeps non-IST options (capability preserved) while defaulting to IST.
- Super Admin moderation UI deferred to UI-01E.
