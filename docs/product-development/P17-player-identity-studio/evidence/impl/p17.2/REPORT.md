# P17.2 — Hydration repair + temporary normal-user E2E

**HEAD:** `333a13089354be853a8abc96dd452e259be5d724` (`main` = `origin/main`)  
**No commits / pushes / deploys / migrations / RLS changes.**

---

## 1. Hydration root cause and fix

### Root cause (P17.1 overlay)

Playwright (clean Chromium, no Cursor instrumentation) against authenticated `/settings/profile` recorded **0** hydration console errors and **0** issue badges.

The Cursor IDE browser injects `data-cursor-ref="…"` attributes into the live DOM for MCP element refs. React’s hydration diff then reports those attributes as server/client mismatches and attributes the nearest component (historically `SiteFooter`, `DangerZoneSection`, `game-details-section`). **That overlay is an automation artifact, not a product hydration failure.**

### Defensive product fixes still shipped (real SSR/CSR risks)

| Issue | Fix |
|---|---|
| `SiteFooter` used `new Date().getFullYear()` during render | Stable `siteConfig.copyrightYear` (2026) |
| Ownership timestamps used `Intl.DateTimeFormat(undefined, …)` | Fixed `en-IN` + `timeZone: "UTC"` via exported `formatSubmittedAt` |
| Danger-zone checkbox label text node awkwardness (`/>I`) | Wrap confirmation copy in `<span>` |

### Regression coverage

- `src/components/marketing/marketing.test.tsx` — footer copyright stable; no `Date`/`getFullYear` in footer source
- `src/app/settings/profile/_components/studio/hydration-safe.test.ts` — fixed locale/zone; forbids `DateTimeFormat(undefined)`

**Hydration (real browser):** **PASS**  
**Cursor-browser overlay:** **NOT A PRODUCT DEFECT** (document as automation false positive)

---

## 2. Files changed

- `src/config/site.ts` — `copyrightYear`
- `src/components/shared/site-footer.tsx` — stable year
- `src/app/settings/profile/_components/bgmi-ownership-verification-section.tsx` — stable date format
- `src/app/settings/profile/_components/danger-zone-section.tsx` — label text nodes
- `src/components/marketing/marketing.test.tsx` — regression
- `src/app/settings/profile/_components/studio/hydration-safe.test.ts` — new
- Evidence / harness under `docs/product-development/P17-player-identity-studio/evidence/impl/p17.2/` (uncommitted)
- Prior uncommitted P17 studio work preserved

---

## 3. Temporary accounts

| Field | Value |
|---|---|
| Auth UUID | `48de886c-3295-43d5-81e9-8726162a4b31` |
| Profile UUID | same as Auth UUID (`player_profiles.user_id`) |
| Email | `p172mx0ofkjc_player@micronest-esports.invalid` |
| Handle | `p172mx0ofkjcpl` |
| Storage | `48de886c-3295-43d5-81e9-8726162a4b31/avatar.png` |
| Platform admin? | **No** |
| Ownership cases | **None** |

Creation method: Supabase Admin `createUser` with `email_confirm: true` (authorized test-only; UI signup email confirmation not available for `.invalid`). Credentials never printed.

Permanent account `kaushalbhat0@gmail.com` / `@kaushal1701` was **not** used as a test subject and was not modified.

---

## 4. Normal-player workflow results

| Area | Verdict |
|---|---|
| Login | **PASS** |
| Session persistence | **PASS** |
| Logout (Playwright Account menu) | **BLOCKED** (control not found in that pass; account later deleted) |
| Signup UI | **NOT TESTED** (admin.createUser used instead) |
| Onboarding | **PASS** |
| Profile edit (name/bio/country) | **PASS** |
| Avatar upload + persistence | **PASS** |
| BGMI IGN/role/region/modes/availability | **PASS** |
| Private Player ID save | **PASS** |

Source: `workflow-results.json`.

---

## 5. Avatar and share-card results

| Check | Verdict |
|---|---|
| Live card preview | **PASS** |
| Avatar on share card | **PASS** (solid crimson test PNG rendered in portrait slot) |
| Copy public profile URL | **PASS** → `/players/p172mx0ofkjcpl` |
| Export PNG 1080×1080 | **PASS** (`temp-sharekit-export.png`) |
| Private Player ID absent from live card + PNG | **PASS** |

---

## 6. Security / access-control results

| Check | Verdict |
|---|---|
| Temp user denied moderation approve controls | **PASS** |
| Public profile does not expose Player ID `00998877` | **PASS** |
| Directory remains ownership-gated while discoverable + incomplete ownership | **PASS** (handle not listed) |
| Sharing ownership-ungated | **PASS** (export + copy worked without approval) |
| Temp user not in `platform_admins` | **PASS** |
| Anonymous moderation has no Approve | **PASS** |

No fake ownership evidence submitted.

---

## 7. Responsive and accessibility results

| Viewport | Overflow | Hydration console |
|---|---|---|
| 1440×900 | **PASS** | **PASS** (0) |
| 1024×768 | **PASS** | **PASS** |
| 390×844 | **PASS** | **PASS** |
| 375×812 | **PASS** | **PASS** |

Unlabeled inputs: **PASS** (0). Focus-visible classes remain on studio controls. Playwright issue badge: **PASS** (0).

---

## 8. Temporary account cleanup evidence

Exact-UUID cleanup only (no domain-wide deletes; audit triggers untouched).

| Check | Result |
|---|---|
| Auth deleted | **PASS** (`User not found`) |
| Profile / handle / games / cases gone | **PASS** |
| Storage prefix empty | **PASS** |
| Public `/players/p172mx0ofkjcpl` | **PASS** (404) |
| Permanent `@kaushal1701` profile intact | **PASS** |
| Permanent `platform_admins` grant intact | **PASS** |

---

## 9. Permanent super-admin verification

| Check | Verdict |
|---|---|
| Moderation queue loads for existing session | **PASS** (`BGMI ownership review`, empty queue) |
| No approve/reject performed | **PASS** (none pending; none attempted) |
| Anonymous Approve denied | **PASS** |
| Profile / permissions unmodified | **PASS** |

---

## 10. Quality gates + Git status

| Gate | Result |
|---|---|
| Typecheck | **PASS** |
| Lint | **PASS** (0 errors; existing warning noise in untracked stitch scripts) |
| Unit tests | **PASS** (1107) |
| Build | **PASS** |
| Commits / push / deploy | **None** |

```
## main...origin/main
HEAD 333a13089354be853a8abc96dd452e259be5d724
 M (P17 studio + P17.2 hydration fixes)
?? docs/product-development/P14-D14-onboarding-acceptance/
?? docs/product-development/P17-player-identity-studio/
?? src/app/settings/profile/_components/studio/
```

---

## Scorecard

| Area | Verdict |
|---|---|
| Real hydration (Playwright) | **PASS** |
| Cursor overlay false positive | Explained |
| Temp-user workflows | **PASS** (logout **BLOCKED**; signup UI **NOT TESTED**) |
| Share Kit + avatar | **PASS** |
| Security | **PASS** |
| Responsive / a11y | **PASS** |
| Cleanup | **PASS** |
| Permanent admin | **PASS** |
| Overall | **PASS** with noted BLOCKED/NOT TESTED items |
