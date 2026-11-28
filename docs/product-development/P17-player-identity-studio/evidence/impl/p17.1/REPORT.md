# P17.1 — Authenticated visual / interaction QA report

**Route:** `http://localhost:3017/settings/profile`  
**Session:** Kaushal G Bhat / `@kaushal1701` (operator-signed-in)  
**Git HEAD:** `333a13089354be853a8abc96dd452e259be5d724` (`main` = `origin/main`)  
**Scope:** Read-only audit. No profile saves, uploads, consent toggles, ownership uploads, deletes, commits, pushes, deploys, or DB mutations.

---

## 1. Screenshots (four viewports)

| Viewport | Viewport shot | Full-page |
|---|---|---|
| 1440×900 | `auth-1440x900-viewport.png` | `auth-1440x900-full.png` (+ `auth-1440x900-sticky-actions.png`) |
| 1024×768 | `auth-1024x768-viewport.png` | `auth-1024x768-full.png` |
| 390×844 | `auth-390x844-viewport.png` | `auth-390x844-full.png` (+ live-card expand / CSS preview) |
| 375×812 | `auth-375x812-viewport.png` | `auth-375x812-full.png` |

Share Kit export capture: `auth-sharekit-export.png` (`player-kaushal1701.png`).

**Verdict:** **PASS**

---

## 2. Desktop visual QA

Dark Competitive Arena chrome (arena surfaces, crimson accents ≤ decorative/CTA), Identity Studio header, completeness **3 / 4** with “not verification” copy, sticky live-card aside with **Copy profile link** + **Export PNG**, section stack (personal → avatar → game → private ID disclosure → ownership → discovery → visibility → account).

Observed account state (read-only): incomplete (missing avatar/bio), IGN `DaZzL3R.fTw`, consent opted out, ownership blocked until Player ID saved, Enable discoverability disabled.

**Verdict:** **PASS**

---

## 3. Mobile visual QA

390 / 375 stack correctly: MENU chrome, completeness meter, **Live player card** collapsed behind Show/Hide, horizontal section nav (Identity / Game / Discovery / Trust / Account). Expanding live card reveals CSS preview + actions. Trust hash `#bgmi-ownership-verification` resolves to ownership region.

**Verdict:** **PASS**

---

## 4. CSS preview vs Share Kit PNG

| Check | CSS live preview | Export PNG (`auth-sharekit-export.png`) |
|---|---|---|
| Public name / handle / BGMI | Present | Present |
| IGN `DaZzL3R.fTw` | Present | Present |
| Monogram `KA` (no avatar) | Present | Present |
| Private Player ID / evidence | Absent from card | Absent |
| Layout | Compact studio card (crimson top rule) | Full 1080² Share Kit (logo header, meta rows, footer URL) |

Public projection fields match. Layout difference is intentional (preview ≠ full canvas export).

**Verdict:** **PASS** (parity of public fields; not pixel-identical layout)

---

## 5. Interaction results

| Action | Result |
|---|---|
| Mobile Show / Hide live card | Works (expanded → Copy / Export visible) |
| Export PNG | Works — status “PNG downloaded.”; blob captured to evidence |
| Copy profile link | Control present; clipboard read blocked by unfocused automation document (not a product defect) |
| Section nav → Trust | Hash `#bgmi-ownership-verification`; ownership region present |
| Enable discoverability | Disabled while incomplete — expected |
| Saves / uploads / consent / delete | **NOT TESTED** (forbidden by QA scope) |

**Verdict:** **PASS** (safe interactions only)

---

## 6. Accessibility results

| Check | Result |
|---|---|
| Skip link `#main-content` | Present |
| Form controls labeled | 0 unlabeled inputs found |
| Live card privacy copy | Present; no private ID on card |
| Touch targets | Studio controls use `min-h-[44px]` |
| `focus-visible:outline-*` | Present on studio classes / buttons |
| Dev hydration overlay | **FAIL** — Next.js issues badge / hydration mismatch (reported against `SiteFooter` / previously `DangerZoneSection` during session). Dev-only noise; blocks clean a11y observation. |

**Verdict:** **FAIL** (hydration overlay); structural labeling/skip/privacy otherwise **PASS**

---

## 7. Playwright results

Existing `e2e/p15-e2e-acceptance.spec.ts` anonymous settings test expects heading **/profile settings/i** and `#bgmi-ownership-verification` count `0`. Authenticated Identity Studio has no dedicated Playwright suite. Running e2e was skipped to avoid clobbering the operator session / writing into P15 evidence.

**Verdict:** **BLOCKED** (no safe authenticated studio e2e; legacy anon heading assertion likely stale after P17 rename — flag for follow-up, not executed here)

---

## 8. Design defects

| Sev | Defect | Evidence |
|---|---|---|
| Medium | React hydration error overlay in `next dev` on `/settings/profile` | Issues badge; stack cited `SiteFooter` / `DangerZoneSection` |
| Low | CSS live card is a compact approximation of Share Kit (expected) | `auth-390x844-css-preview.png` vs `auth-sharekit-export.png` |
| Low (e2e debt) | Anon Playwright still looks for “Profile settings” heading | `e2e/p15-e2e-acceptance.spec.ts` — **NOT RUN** |

No product-truth privacy leak on the live card / export PNG.

---

## 9. Profile data unchanged

Display name remained **Kaushal G Bhat**, handle **@kaushal1701**, IGN **DaZzL3R.fTw**, bio empty, Player ID unset, consent opted out. No save/upload/consent/ownership/delete actions performed.

**Confirmed.**

---

## 10. No DB / Git / deploy mutations

No commits, pushes, deployments, or database mutations. HEAD remains `333a130`.

**Confirmed.**

---

## 11. Final Git status

```
## main...origin/main
 M src/app/globals.css
 M src/app/settings/profile/** (P17 restyle, uncommitted)
?? docs/product-development/P14-D14-onboarding-acceptance/
?? docs/product-development/P17-player-identity-studio/
?? src/app/settings/profile/_components/studio/
```

---

## Area scorecard

| Area | Verdict |
|---|---|
| Auth session / studio load | **PASS** |
| Desktop visual | **PASS** |
| Mobile visual | **PASS** |
| CSS vs Share Kit PNG | **PASS** |
| Safe interactions | **PASS** |
| Accessibility | **FAIL** (dev hydration overlay) |
| Playwright | **BLOCKED** |
| Mutations / Git / deploy | **PASS** (none performed) |

**Overall:** **FAIL** — gated by the Next.js hydration overlay in authenticated `next dev`. Visual/product-truth/privacy checks otherwise pass. Fix hydration separately before treating a11y as clean.
