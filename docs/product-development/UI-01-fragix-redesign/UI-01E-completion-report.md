# UI-01E — Automatic Tournament Slugs + Super Admin Moderation Redesign

**Branch:** `feat/organiser-verification-discord`  
**HEAD:** `536bf12a5af51f58fbc6fb9725b3371b888b83b2`  
**Status:** Complete (uncommitted). UI-01B/C/D preserved. No commit/push/deploy.

## 1. Preflight Git baseline

| Check | Result |
| --- | --- |
| Branch | `feat/organiser-verification-discord` |
| HEAD | `536bf12` (matches expected) |
| Dirty tree | UI-01B/C/D + unrelated P14–P21 docs/evidence preserved |
| Actions taken | No reset/stash/checkout/amend; no `git add .` |

## 2. Files changed and purpose

### Slug generation (UI-01E-B)
- `src/features/tournaments/domain/slug.ts` — title→slug normalize + collision candidates.
- `src/features/tournaments/domain/slug.test.ts` — normalization / suffix tests.
- `src/app/workspace/organizer/_lib/forms.ts` — derive slug from title when omitted.
- `src/features/tournaments/server/tournament-moderation.ts` — create retry loop on `slug already exists`.
- `src/app/workspace/organizer/tournaments/_components/tournament-draft-form.tsx` — live URL preview; no editable slug.
- `src/app/workspace/organizer/tournaments/_components/tournament-edit-form.tsx` — read-only public URL + stability copy.

### Moderation redesign (UI-01E-C)
- `src/features/tournaments/domain/moderation.ts` — queue item fields extended from existing tournament row.
- `src/app/workspace/moderation/tournaments/page.tsx` — pending count, empty/error chrome.
- `src/app/workspace/moderation/tournaments/_components/tournament-review-card.tsx` — sectioned review + confirm publish + human history.
- `src/app/workspace/moderation/tournaments/actions.ts` — human decision/status success copy.
- Tests: `tournament-review-ui.test.tsx`, updates to `p27-2-ui-moderation.test.ts`, form UI test.

### Evidence
- `docs/product-development/UI-01-fragix-redesign/evidence/ui01e-*.png`
- `docs/product-development/UI-01-fragix-redesign/evidence/capture-ui01e.mjs`

## 3. Slug generation algorithm and collision handling

1. Strip `₹` / U+20B9.
2. NFKD + remove combining marks; lowercase; trim.
3. Replace non `[a-z0-9]` runs with `-`; collapse/trim hyphens.
4. Clip to 80 chars; empty/punctuation-only → `tournament`.
5. Create still calls existing `create_tournament_draft(p_slug, …)`.
6. On `slug already exists`, retry with `-2` … `-20` (`tournamentSlugCandidate`), truncating base to keep max length.
7. DB unique constraint remains the source of truth for concurrent races.

## 4. Existing slug / URL stability

- Update Zod omits slug; RPC has no `p_slug`; DB trigger still enforces immutability.
- Edit UI shows `/tournaments/{slug}` read-only; title edits do not rename.
- Withdraw/resubmit does not change slug.
- Auto-slug applies to **new** creates only.

## 5. Moderation UX changes

- Arena queue header with pending-review count; empty and unavailable states.
- Review card sections: overview, organiser, schedule, prize/entry, registration, description, decision.
- Approve requires explicit confirmation step; return-for-changes remains a direct submit with required reason.
- Decision history uses `moderationDecisionLabelOrFallback` + lifecycle presentation helpers (no raw `publish` keys).
- Copy reinforces organiser verification ≠ tournament approval.

## 6. Security / authorization preservation

- `requireSuperAdmin` still gates queue + decide wrapper.
- Mutations still via `decideTournamentModerationAction` → `decideTournamentModeration` RPC only.
- Reason length 5–500 unchanged; self-approval still DB-enforced.
- No browser-side DML; no service-role in routes.

## 7. RPC / schema / lifecycle / flags

| Contract | Status |
| --- | --- |
| RPC signatures | Unchanged (`p_slug` still required; app supplies/retries) |
| Schema / migrations / RLS | Unchanged |
| Lifecycle transitions | Unchanged |
| `ORGANIZER_WRITES_ENABLED` | `false` |
| `TOURNAMENT_WRITES_ENABLED` | `false` |
| `MODERATION_WRITES_ENABLED` | `false` |
| `TOURNAMENT_MODERATED_PUBLISHING_ENABLED` | `true` |

## 8. Tests / typecheck / lint / build

| Check | Result |
| --- | --- |
| Focused Vitest (slug, presentation, p27-2 UI, form UI, moderation UI, routes) | **68 passed** |
| `tsc --noEmit` | Pass |
| `npm run lint` | **0 errors** (63 pre-existing docs warnings) |
| `npm run build` | Pass |

## 9. Screenshots and viewports

Under `docs/product-development/UI-01-fragix-redesign/evidence/`:

- `ui01e-moderation-queue-desktop-1440.png`
- `ui01e-moderation-queue-mobile-390.png`
- `ui01e-review-desktop-1440.png` / `ui01e-review-mobile-390.png`
- `ui01e-history-desktop-1440.png`
- `ui01e-slug-preview-desktop-1440.png` / `ui01e-slug-preview-mobile-390.png`
- `ui01e-moderation-tablet-768.png` / `ui01e-moderation-mobile-360.png`

**Auth limitation:** No Super Admin session in the capture environment. Moderation screenshots show the authenticated gate / denied state, not a live queue with submissions. Slug-preview routes similarly show organiser gate (sign-in / choose organiser). Filled create preview and populated review cards were verified via unit/static tests and code review.

## 10. Known issues / remaining wording

- Reviewer history shows “Reviewed by Super Admin” rather than a person name (RPC exposes `reviewer_id` only; no name join without schema/RPC change).
- Submission version remains visible as operational context (humanized as “Submission N”).
- Tournament URL still uses hyphenated slug values in mono preview — intentional contract display, not a form field.

## 11. Final Git status

- Branch: `feat/organiser-verification-discord`
- HEAD: `536bf12`
- Working tree dirty with UI-01B–E + unrelated files; nothing staged/committed/pushed/deployed.

**Stop for review. Do not proceed to UI-01F.**
