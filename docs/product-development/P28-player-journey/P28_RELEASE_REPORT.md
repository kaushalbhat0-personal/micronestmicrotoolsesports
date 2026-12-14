# P28 — FRAGIX Release Report

**Date:** 2026-12-07  
**Repository:** `kaushalbhat0-personal/micronestmicrotoolsesports`  
**Working branch:** `feat/organiser-verification-discord`  
**Release target:** `origin/main`  
**Production:** `https://micronestmicrotoolsesports.vercel.app`

Personal identifiers, credentials, tokens, cookies, and private evidence are omitted.

---

## 1. Status summary

| Gate | Status |
|---|---|
| 1. Commit | **PASS** |
| 2. Push / merge to main | **PASS** |
| 3. Vercel deployment | **PASS** |
| 4. Production smoke testing | **PASS** |

---

## 2. Commit

| Item | Value |
|---|---|
| SHA | `d229155e351d983a22a9d75cbcb8627155d1e3aa` |
| Message | `feat(fragix): separate player and organiser portals` |
| Parent | `d95433094c862c2b6265bfde37f492fc571b082a` |
| Files | 172 |
| Diff | 3574 insertions, 146 deletions |

The commit contains only reviewed P28.2–P28.5 source, tests, reports, and public evidence. Unrelated P14–P23, UI-01F, launch-readiness, and the unrelated `game-identity-panel.tsx` work remained unstaged. `.env.local`, credentials, tokens, and browser state were not included.

No database migration, feature-flag change, RLS weakening, or authorization change was included. Organiser verification and tournament moderation routes were preserved.

---

## 3. Push / merge to main

`origin/main` and the feature branch were both at `d95433094c862c2b6265bfde37f492fc571b082a` before the release commit. The feature branch contained no unrelated commits ahead of `origin/main`.

GitHub reported `main` as unprotected. A pull request was not required.

| Step | Result |
|---|---|
| Push feature branch | `d954330..d229155` to `origin/feat/organiser-verification-discord` |
| Integrate into main | Fast-forward `git push origin HEAD:main` |
| Force-push | Not used |
| PR | Not created; not required |

After push:

| Ref | SHA |
|---|---|
| `origin/main` | `d229155e351d983a22a9d75cbcb8627155d1e3aa` |
| `main` | `d229155e351d983a22a9d75cbcb8627155d1e3aa` |
| `origin/feat/organiser-verification-discord` | `d229155e351d983a22a9d75cbcb8627155d1e3aa` |
| Current HEAD | `d229155e351d983a22a9d75cbcb8627155d1e3aa` |

Local `main` was fast-forwarded without checking it out. Unrelated dirty working-tree files were preserved.

---

## 4. Tests and results

Run before the release commit:

| Command | Result |
|---|---|
| `npx tsc --noEmit` | Exit 0 |
| `npm run lint` | Exit 0. 0 errors. 66 pre-existing docs-script warnings. |
| `npm test` | 153 files, 1340 tests passed |
| `npm run build` | Exit 0. Route table includes `/login/organiser` and `/workspace/player`. |

Staged-diff checks:

- `git diff --cached --check` reported only markdown trailing whitespace in existing P28 reports.
- Cached secret scan found no credentials, service-role material, or private keys.
- Staged names did not include P15–P23, UI-01, launch-readiness, `.env`, or migrations.

---

## 5. Vercel deployment

Vercel detected the new `main` commit through the existing Git integration.

| Item | Value |
|---|---|
| Deployment ID | `dpl_C4XmQfDrTakFoYdvWkKdAkm6VYF3` |
| Deployment URL | `https://micronestmicrotoolsesports-cnv6v1at3-kaushal-bhats-projects.vercel.app` |
| Production alias | `https://micronestmicrotoolsesports.vercel.app` |
| Inspector | `https://vercel.com/kaushal-bhats-projects/micronestmicrotoolsesports/C4XmQfDrTakFoYdvWkKdAkm6VYF3` |
| Git SHA | `d229155e351d983a22a9d75cbcb8627155d1e3aa` |
| Git ref | `main` |
| Target | production |
| State | **READY** |
| Source | git |

Push success alone was not treated as deployment success. Production smoke testing started only after this deployment reached READY and was aliased to the production host.

---

## 6. Production smoke test results

Authorized test accounts were loaded from gitignored local env. Credentials were not printed or written here. No profile mutation, verification decision, or moderation decision was submitted.

| Check | Result |
|---|---|
| Homepage loads | PASS. Title `Where Competition Connects`. Hero, marketing CTAs, and player spotlight rendered. |
| Player spotlight | PASS. Featured ownership-reviewed directory player loaded. |
| Player directory | PASS. `/players` loaded. Showing 1 public profile. Directory avatar rendered square. |
| Join FRAGIX as a player | PASS. Landed `/signup?intent=player`. |
| Organise a tournament | PASS. Landed `/signup?intent=organiser&next=%2Fonboarding%2Forganiser`. |
| Organiser sign in marketing entry | PASS. Landed `/login/organiser`. |
| Player sign-in page | PASS. `/login` is the player portal sign-in. |
| Player sign-in landing | PASS. Landed `/workspace/player`. Player home visible. |
| Player navigation | PASS. Account menu: Player home, Team workspace, Profile settings, Sign out. No organiser workspace. |
| Player Control Center | PASS. `/workspace/admin` denied for the player account. |
| Organiser sign-in landing | PASS. Landed `/workspace/organizer`. Organiser workspace, verification status, and Manage tournaments visible. |
| Organiser navigation | PASS. Account menu: Organiser workspace, Account, Sign out. No player home. |
| Organiser Control Center | PASS. `/workspace/admin` denied for the organiser account. |
| Super Admin landing | PASS. Landed `/workspace/player` because this Super Admin has a player profile. |
| Super Admin Control Center | PASS. Account menu includes Control Center. `/workspace/admin` Overview loaded. Organiser verification and tournament review queues opened read-only. |
| Anonymous Control Center | PASS. `/workspace/admin` shows the Super Admin sign-in prompt. Metrics were not shown. |

No approve, reject, revoke, or account-change action was performed.

---

## 7. Remaining limitations

1. Dual-purpose player-plus-organiser workspace switching remains unsupported. Generic and player sign-in route a player identity to `/workspace/player`. Organiser sign-in still lands `/workspace/organizer`.
2. A player-only account that types `/workspace/organizer` can still see the existing empty organiser activation page. Authenticated player navigation no longer links there, and organiser tournament management is not granted.
3. Super Admin with a player profile still lands on player home. Control Center remains available from the account menu.
4. Anonymous `/workspace/admin` still renders the Control Center shell with a sign-in prompt. Operational metrics stay gated.
5. This release report was written after the production deploy and is not part of commit `d229155`.
6. Future organisation and brand portals remain unimplemented by design.

---

## 8. Exact files included

```text
docs/product-development/P28-player-journey/P28_1_AUTHENTICATED_WALKTHROUGH.md
docs/product-development/P28-player-journey/P28_2_PLAYER_EXPERIENCE_REPORT.md
docs/product-development/P28-player-journey/P28_3_PLAYER_E2E_VERIFICATION.md
docs/product-development/P28-player-journey/P28_4_RELEASE_READINESS.md
docs/product-development/P28-player-journey/P28_5_SEPARATE_PORTAL_EXPERIENCE.md
docs/product-development/P28-player-journey/P28_PLAYER_WORKFLOW_AUDIT.md
docs/product-development/P28-player-journey/evidence/p28-capture-notes.json
docs/product-development/P28-player-journey/evidence/p28-home-1024.png
docs/product-development/P28-player-journey/evidence/p28-home-1440.png
docs/product-development/P28-player-journey/evidence/p28-home-360.png
docs/product-development/P28-player-journey/evidence/p28-home-390.png
docs/product-development/P28-player-journey/evidence/p28-login-1024.png
docs/product-development/P28-player-journey/evidence/p28-login-1440.png
docs/product-development/P28-player-journey/evidence/p28-login-360.png
docs/product-development/P28-player-journey/evidence/p28-login-390.png
docs/product-development/P28-player-journey/evidence/p28-onboarding-1024.png
docs/product-development/P28-player-journey/evidence/p28-onboarding-1440.png
docs/product-development/P28-player-journey/evidence/p28-onboarding-360.png
docs/product-development/P28-player-journey/evidence/p28-onboarding-390.png
docs/product-development/P28-player-journey/evidence/p28-players-1024.png
docs/product-development/P28-player-journey/evidence/p28-players-1440.png
docs/product-development/P28-player-journey/evidence/p28-players-360.png
docs/product-development/P28-player-journey/evidence/p28-players-390.png
docs/product-development/P28-player-journey/evidence/p28-profile-missing-1024.png
docs/product-development/P28-player-journey/evidence/p28-profile-missing-1440.png
docs/product-development/P28-player-journey/evidence/p28-profile-missing-360.png
docs/product-development/P28-player-journey/evidence/p28-profile-missing-390.png
docs/product-development/P28-player-journey/evidence/p28-settings-1024.png
docs/product-development/P28-player-journey/evidence/p28-settings-1440.png
docs/product-development/P28-player-journey/evidence/p28-settings-360.png
docs/product-development/P28-player-journey/evidence/p28-settings-390.png
docs/product-development/P28-player-journey/evidence/p28-signup-player-1024.png
docs/product-development/P28-player-journey/evidence/p28-signup-player-1440.png
docs/product-development/P28-player-journey/evidence/p28-signup-player-360.png
docs/product-development/P28-player-journey/evidence/p28-signup-player-390.png
docs/product-development/P28-player-journey/evidence/p28-teams-1024.png
docs/product-development/P28-player-journey/evidence/p28-teams-1440.png
docs/product-development/P28-player-journey/evidence/p28-teams-360.png
docs/product-development/P28-player-journey/evidence/p28-teams-390.png
docs/product-development/P28-player-journey/evidence/p28-tournaments-1024.png
docs/product-development/P28-player-journey/evidence/p28-tournaments-1440.png
docs/product-development/P28-player-journey/evidence/p28-tournaments-360.png
docs/product-development/P28-player-journey/evidence/p28-tournaments-390.png
docs/product-development/P28-player-journey/evidence/p28-workspace-1024.png
docs/product-development/P28-player-journey/evidence/p28-workspace-1440.png
docs/product-development/P28-player-journey/evidence/p28-workspace-360.png
docs/product-development/P28-player-journey/evidence/p28-workspace-390.png
docs/product-development/P28-player-journey/evidence/p28-workspace-teams-1024.png
docs/product-development/P28-player-journey/evidence/p28-workspace-teams-1440.png
docs/product-development/P28-player-journey/evidence/p28-workspace-teams-360.png
docs/product-development/P28-player-journey/evidence/p28-workspace-teams-390.png
docs/product-development/P28-player-journey/evidence/p28.1/p28-1-dashboard-1440.png
docs/product-development/P28-player-journey/evidence/p28.1/p28-1-home-anon-1440.png
docs/product-development/P28-player-journey/evidence/p28.1/p28-1-nav-1440.png
docs/product-development/P28-player-journey/evidence/p28.1/p28-1-players-anon-1440.png
docs/product-development/P28-player-journey/evidence/p28.1/p28-1-settings-redacted-1440.png
docs/product-development/P28-player-journey/evidence/p28.2/after-home-1024.png
docs/product-development/P28-player-journey/evidence/p28.2/after-home-1440.png
docs/product-development/P28-player-journey/evidence/p28.2/after-home-360-viewport.png
docs/product-development/P28-player-journey/evidence/p28.2/after-home-360.png
docs/product-development/P28-player-journey/evidence/p28.2/after-home-390-viewport.png
docs/product-development/P28-player-journey/evidence/p28.2/after-home-390.png
docs/product-development/P28-player-journey/evidence/p28.2/after-home-768.png
docs/product-development/P28-player-journey/evidence/p28.2/after-organiser-landing-1440.png
docs/product-development/P28-player-journey/evidence/p28.2/after-organiser-settings-1440.png
docs/product-development/P28-player-journey/evidence/p28.2/after-organiser-workspace-1440.png
docs/product-development/P28-player-journey/evidence/p28.2/after-player-home-anon-1024.png
docs/product-development/P28-player-journey/evidence/p28.2/after-player-home-anon-1440.png
docs/product-development/P28-player-journey/evidence/p28.2/after-player-home-anon-360.png
docs/product-development/P28-player-journey/evidence/p28.2/after-player-home-anon-390.png
docs/product-development/P28-player-journey/evidence/p28.2/after-player-home-anon-768.png
docs/product-development/P28-player-journey/evidence/p28.2/after-players-1024.png
docs/product-development/P28-player-journey/evidence/p28.2/after-players-1440.png
docs/product-development/P28-player-journey/evidence/p28.2/after-players-360.png
docs/product-development/P28-player-journey/evidence/p28.2/after-players-390.png
docs/product-development/P28-player-journey/evidence/p28.2/after-players-768.png
docs/product-development/P28-player-journey/evidence/p28.2/after-profile-1024.png
docs/product-development/P28-player-journey/evidence/p28.2/after-profile-1440.png
docs/product-development/P28-player-journey/evidence/p28.2/after-profile-360-viewport.png
docs/product-development/P28-player-journey/evidence/p28.2/after-profile-360.png
docs/product-development/P28-player-journey/evidence/p28.2/after-profile-390-viewport.png
docs/product-development/P28-player-journey/evidence/p28.2/after-profile-390.png
docs/product-development/P28-player-journey/evidence/p28.2/after-profile-768.png
docs/product-development/P28-player-journey/evidence/p28.2/after-settings-anon-1024.png
docs/product-development/P28-player-journey/evidence/p28.2/after-settings-anon-1440.png
docs/product-development/P28-player-journey/evidence/p28.2/after-settings-anon-360.png
docs/product-development/P28-player-journey/evidence/p28.2/after-settings-anon-390.png
docs/product-development/P28-player-journey/evidence/p28.2/after-settings-anon-768.png
docs/product-development/P28-player-journey/evidence/p28.2/before-home-hero.png
docs/product-development/P28-player-journey/evidence/p28.2/before-public-profile.png
docs/product-development/P28-player-journey/evidence/p28.2/p28-2-capture-notes.json
docs/product-development/P28-player-journey/evidence/p28.3/anon-home-1024.png
docs/product-development/P28-player-journey/evidence/p28.3/anon-home-1440.png
docs/product-development/P28-player-journey/evidence/p28.3/anon-home-360.png
docs/product-development/P28-player-journey/evidence/p28.3/anon-home-390.png
docs/product-development/P28-player-journey/evidence/p28.3/anon-home-768.png
docs/product-development/P28-player-journey/evidence/p28.3/anon-players-1024.png
docs/product-development/P28-player-journey/evidence/p28.3/anon-players-1440.png
docs/product-development/P28-player-journey/evidence/p28.3/anon-players-360.png
docs/product-development/P28-player-journey/evidence/p28.3/anon-players-390.png
docs/product-development/P28-player-journey/evidence/p28.3/anon-players-768.png
docs/product-development/P28-player-journey/evidence/p28.3/anon-profile-1024.png
docs/product-development/P28-player-journey/evidence/p28.3/anon-profile-1440.png
docs/product-development/P28-player-journey/evidence/p28.3/anon-profile-360.png
docs/product-development/P28-player-journey/evidence/p28.3/anon-profile-390.png
docs/product-development/P28-player-journey/evidence/p28.3/anon-profile-768.png
docs/product-development/P28-player-journey/evidence/p28.3/organiser-admin-denied-1440.png
docs/product-development/P28-player-journey/evidence/p28.3/organiser-landing-1440.png
docs/product-development/P28-player-journey/evidence/p28.3/organiser-review-denied-1440.png
docs/product-development/P28-player-journey/evidence/p28.3/p28-3-notes.json
docs/product-development/P28-player-journey/evidence/p28.3/p28-3-player-walkthrough.json
docs/product-development/P28-player-journey/evidence/p28.3/player-home-1024.png
docs/product-development/P28-player-journey/evidence/p28.3/player-home-1440.png
docs/product-development/P28-player-journey/evidence/p28.3/player-home-360.png
docs/product-development/P28-player-journey/evidence/p28.3/player-home-390.png
docs/product-development/P28-player-journey/evidence/p28.3/player-home-768.png
docs/product-development/P28-player-journey/evidence/p28.3/player-settings-1024.png
docs/product-development/P28-player-journey/evidence/p28.3/player-settings-1440.png
docs/product-development/P28-player-journey/evidence/p28.3/player-settings-360.png
docs/product-development/P28-player-journey/evidence/p28.3/player-settings-390.png
docs/product-development/P28-player-journey/evidence/p28.3/player-settings-768.png
docs/product-development/P28-player-journey/evidence/p28.4/anon-directory-1440.png
docs/product-development/P28-player-journey/evidence/p28.4/organiser-home-1440.png
docs/product-development/P28-player-journey/evidence/p28.4/p28-4-notes.json
docs/product-development/P28-player-journey/evidence/p28.4/player-home-1440.png
docs/product-development/P28-player-journey/evidence/p28.4/superadmin-control-center-1440.png
docs/product-development/P28-player-journey/evidence/p28.4/superadmin-organiser-verification-1440.png
docs/product-development/P28-player-journey/evidence/p28.4/superadmin-ownership-queue-1440.png
docs/product-development/P28-player-journey/evidence/p28.4/superadmin-player-home-1440.png
docs/product-development/P28-player-journey/evidence/p28.4/superadmin-tournament-reviews-1440.png
src/app/_components/home-player-spotlight.tsx
src/app/globals.css
src/app/login/login-form.tsx
src/app/login/organiser/page.tsx
src/app/login/page.tsx
src/app/onboarding/organiser/page.tsx
src/app/players/_components/components.test.tsx
src/app/players/_components/player-avatar.tsx
src/app/players/_components/player-card.tsx
src/app/players/_components/profile-sections.tsx
src/app/settings/profile/_components/avatar-section.tsx
src/app/settings/profile/_components/bgmi-ownership-verification-section.tsx
src/app/settings/profile/_components/studio/form-accordion.test.tsx
src/app/settings/profile/_components/studio/form-accordion.tsx
src/app/settings/profile/_components/studio/identity-header.tsx
src/app/settings/profile/_components/studio/live-card-preview.tsx
src/app/settings/profile/page.tsx
src/app/signup/page.tsx
src/app/workspace/moderation/bgmi-ownership/_components/review-case-card.tsx
src/app/workspace/organizer/_components/workspace-states.tsx
src/app/workspace/page.tsx
src/app/workspace/player/page.tsx
src/app/workspace/teams/page.tsx
src/components/marketing/arena-hero.tsx
src/components/marketing/audience-pathways.tsx
src/components/marketing/closing-cta.tsx
src/components/marketing/marketing.test.tsx
src/components/marketing/organiser-pathway.tsx
src/components/marketing/tournament-showcase.tsx
src/components/marketing/verified-player-spotlight.test.tsx
src/components/marketing/verified-player-spotlight.tsx
src/components/shared/evidence-image-preview.tsx
src/components/shared/site-footer.tsx
src/components/shared/site-header-shell.tsx
src/components/shared/site-header.test.tsx
src/components/shared/site-header.tsx
src/features/account-identity/domain/capabilities.test.ts
src/features/account-identity/domain/capabilities.ts
src/features/account-identity/tests/separate-portals.test.ts
src/features/player-profile/tests/avatar-evidence-separation.test.tsx
src/lib/auth/redirect.test.ts
src/lib/auth/redirect.ts
```

---

## 9. Final verdict

**PASS**

The verified P28 player experience and separate player/organiser portals are on `origin/main` at `d229155e351d983a22a9d75cbcb8627155d1e3aa`. Production is READY for that SHA. Smoke testing confirmed the requested player, organiser, marketing, directory, spotlight, and Super Admin journeys without mutating accounts or moderation state.
