# P28.4 — FRAGIX Account Matrix & Release Readiness

**Date:** 2026-12-07  
**Mode:** Verification and release audit. No commit, push, deploy, database mutation, or real-account change.  
**Branch:** `feat/organiser-verification-discord`  
**HEAD:** `d95433094c862c2b6265bfde37f492fc571b082a`  
**Production:** `https://micronestmicrotoolsesports.vercel.app` (unchanged)  
**Local QA:** `http://localhost:3000`  
**Esports project:** `knniommcyyhbyiwljisk`  
**Dirty tree:** Existing P28 work and unrelated dirty files were preserved.

Personal identifiers, credentials, tokens, cookies, and private evidence are omitted.

---

## 1. Verdict

**CONDITIONAL PASS**

Player-only, organiser-only, and Super Admin sessions all authenticated against the Esports project. Capability routing, workspace navigation, Super Admin Control Center access, and the requested regressions held on the local tree. Typecheck, lint, the unit lane, and the production build all completed.

A live dual-purpose account was not available among the authorized test accounts. Production still serves the previous deploy. No approve, reject, revoke, or account-mutation action was performed.

---

## 2. Prior P28 work inspected

| Phase | Result carried into this audit |
|---|---|
| P28 audit | Player journey existed. Directory/spotlight were empty in that production snapshot. Authenticated player dashboard then landed on team workspace. |
| P28.1 | Read-only walkthrough. Player login first failed with `invalid_credentials`. |
| P28.2 | Capability routing, player home, profile-studio usability, avatar/evidence separation, and spotlight avatar selection were implemented locally. |
| P28.3 | Stored player password was corrected by the owner. Authenticated player E2E completed. Directory avatar stretch was a narrow local fix. Dual-purpose and Super Admin live sessions were still open. |

P28.1 through P28.3 documents and evidence were left in place. This phase added account-matrix captures and this report.

---

## 3. Account matrix

Authorized accounts were loaded from gitignored `.env.local`. Credentials were not printed, committed, or written into this report. No new account was created. No password, membership, profile, or verification state was changed.

| Account | Login | Player profile | Organiser membership | Super Admin | Dual-purpose |
|---|---|---|---|---|---|
| Player-only test account | Yes | Yes | 0 | No | No |
| Organiser-only test account | Yes | No | 1 | No | No |
| Super Admin account | Yes | Yes | 0 | Yes | No |
| Dual-purpose player + organiser | Not available | — | — | — | Live gap |

### Player-only

| Check | Result |
|---|---|
| Post-login destination | `/workspace` then `/workspace/player` |
| Player home | Loaded. Completion, discoverability, BGMI identity, and ownership status are visible. |
| Navigation | Player home and Team workspace. No organiser workspace. No Control Center. |
| Direct `/workspace/organizer` | Empty activation state: no organiser profiles yet. |
| Direct `/workspace/admin` | Denied. |
| Player capability loss | None observed. |

### Organiser-only

| Check | Result |
|---|---|
| Post-login destination | `/workspace/organizer` |
| Organiser workspace | Loaded with membership-backed organiser identity. |
| Navigation | Organiser workspace. Player home and Team workspace hidden. No Control Center. |
| Direct `/workspace/player` | Redirected to `/workspace/organizer`. |
| Direct `/workspace/teams` | Redirected to `/workspace/organizer`. |
| Direct `/workspace/admin` | Denied. |
| Organiser capability loss | None observed. Organiser verification remained Verified. |

### Dual-purpose

No authorized existing dual-purpose account was available. The player-only account has a player profile and no organiser membership. The organiser-only account has organiser membership and no player profile. The Super Admin account has a player profile and no organiser membership.

Live verification of chooser landing, both navigation entries, and dual direct-route authorization therefore remains a gap. This phase did not manufacture a dual-purpose account by adding membership or a player profile to a real account.

Code and unit coverage still exist:

- `isDualPurpose()` is true when player or team identity coexists with organiser membership.
- `primaryWorkspaceHref()` returns `/workspace` for that combination.
- `/workspace` renders the chooser with Player home, Team workspace, and Organiser workspace.
- Capability tests assert the dual-purpose chooser destination.

### Super Admin

The Super Admin account also has a player profile. Routing therefore follows player identity first, which is the current P28.2 rule: Control Center is the default only when no player or organiser identity exists.

| Check | Result |
|---|---|
| Post-login destination | `/workspace` then `/workspace/player` |
| Player home | Loaded. Account menu still exposes Player home, Team workspace, and Control Center. |
| Control Center | `/workspace/admin` loaded Overview with server-derived metrics. |
| Ownership review | `/workspace/moderation/bgmi-ownership` loaded. Queue currently empty. |
| Organiser verification review | `/workspace/moderation/organizers` loaded. Pending queue empty. One verified organiser is listed for revocation review. |
| Tournament moderation | `/workspace/moderation/tournaments` loaded. No pending submissions. |
| Direct organiser workspace | Empty activation state, because this Super Admin has no organiser membership. |
| Approve / reject / revoke | Buttons were counted and not clicked. |

---

## 4. Regression checks

| Check | Result |
|---|---|
| Player-only experience | Intact. Player home, settings, team workspace, and organiser-activation empty state remain available. |
| Organiser-only experience | Intact. Organiser workspace remains the landing surface. Player and team routes redirect away. |
| Player avatar vs BGMI evidence | Settings avatar copy states the public portrait is not used for BGMI ownership evidence. Preview copy states private Player ID and ownership evidence never appear there. |
| Evidence privacy | Anonymous homepage, directory, and signed-in player settings HTML contained no `private-verification` path. The approved player owner view did not render an evidence image. |
| Public directory avatars | Measured 56×56. Square. Public avatar source only. |
| Spotlight avatars | Homepage featured avatar measured 368×368. Square. Public avatar source only. |
| Organiser verification behaviour | Organiser workspace still shows verification status and the rule that verification does not unlock tournament publishing. Super Admin review page still states self-review is blocked. |
| Tournament moderation behaviour | Review page loaded behind the existing Super Admin gate. Empty pending state was honest. No decision was submitted. |

---

## 5. Super Admin safeguards

| Safeguard | Evidence |
|---|---|
| Route guard | Control Center pages use `gateAdminPage()` / `requireSuperAdmin()`. Moderation pages call `requireSuperAdmin()` before queue load. Player-only and organiser-only sessions were denied `/workspace/admin`. |
| Authority source | `is_super_admin()` is session-derived. Header and workspace routing do not trust a client flag. |
| Self-approval, ownership | SQL `decide_player_bgmi_ownership_case` still raises `cannot review own case`. Reviewer signed-URL mint refuses when `player_id` equals the Super Admin user id. Live own-case review was not exercisable: this Super Admin has no submitted ownership case, and the pending queue was empty. |
| Self-approval, organiser verification | Page copy states self-review is blocked. SQL still contains `cannot review own case`. No revoke or review decision was submitted. |
| Self-approval, tournament review | Page copy states self-approval is blocked in the database. No pending tournament was waiting. No decision was submitted. |
| Evidence signed URLs | Reviewer mint still requires Super Admin first, then service-role mint. Player and public surfaces did not expose those URLs. |

---

## 6. Repository and release audit

### Dirty tree

The worktree remains dirty. Unrelated P14–P23, UI-01F, and launch-readiness files were not staged, discarded, or overwritten.

### Environment

| Item | Result |
|---|---|
| Tracked env example change | None |
| `.env` / `.env.local` | Gitignored |
| `.env.local` P28 keys | Six QA credential keys only. Values omitted. |
| Feature flags in env | None. Flags are source constants. |

### Feature flags

| Flag | Value | Change in P28 |
|---|---|---|
| `ORGANIZER_VERIFICATION_ENABLED` | `true` | None |
| `ORGANIZER_SELF_CREATE_ENABLED` | `true` | None |
| `ORGANIZER_WRITES_ENABLED` | `false` | None |
| `TOURNAMENT_WRITES_ENABLED` | `false` | None |
| `TOURNAMENT_MODERATED_PUBLISHING_ENABLED` | `true` | None |
| `MODERATION_WRITES_ENABLED` | `false` | None |

### Database

No P28 migration exists. `git status` showed no change under `supabase/migrations`. This phase did not list, apply, reset, or otherwise mutate remote schema. Remote migration application status was not queried.

### Quality

| Command | Result |
|---|---|
| `npm run typecheck` | Exit 0 |
| `npm run lint` | Exit 0. 0 errors. 66 pre-existing warnings in unrelated docs evidence scripts. |
| `npm run test` | 152 files, 1334 tests passed |
| `npm run build` | Exit 0. Production route table includes `/workspace/player`. |

---

## 7. Proposed release files

Include only P28 source and P28 documentation/evidence.

### Source

Modified:

- `src/app/_components/home-player-spotlight.tsx`
- `src/app/globals.css`
- `src/app/players/_components/components.test.tsx`
- `src/app/players/_components/player-avatar.tsx`
- `src/app/players/_components/player-card.tsx`
- `src/app/players/_components/profile-sections.tsx`
- `src/app/settings/profile/_components/avatar-section.tsx`
- `src/app/settings/profile/_components/bgmi-ownership-verification-section.tsx`
- `src/app/settings/profile/_components/studio/form-accordion.test.tsx`
- `src/app/settings/profile/_components/studio/form-accordion.tsx`
- `src/app/settings/profile/_components/studio/identity-header.tsx`
- `src/app/settings/profile/_components/studio/live-card-preview.tsx`
- `src/app/settings/profile/page.tsx`
- `src/app/workspace/moderation/bgmi-ownership/_components/review-case-card.tsx`
- `src/app/workspace/page.tsx`
- `src/app/workspace/teams/page.tsx`
- `src/components/marketing/marketing.test.tsx`
- `src/components/marketing/verified-player-spotlight.tsx`
- `src/components/shared/site-header-shell.tsx`
- `src/components/shared/site-header.test.tsx`
- `src/components/shared/site-header.tsx`
- `src/features/account-identity/domain/capabilities.test.ts`
- `src/features/account-identity/domain/capabilities.ts`
- `src/lib/auth/redirect.test.ts`
- `src/lib/auth/redirect.ts`

New:

- `src/app/workspace/player/page.tsx`
- `src/components/shared/evidence-image-preview.tsx`
- `src/features/player-profile/tests/avatar-evidence-separation.test.tsx`

### Documentation and evidence

- `docs/product-development/P28-player-journey/P28_PLAYER_WORKFLOW_AUDIT.md`
- `docs/product-development/P28-player-journey/P28_1_AUTHENTICATED_WALKTHROUGH.md`
- `docs/product-development/P28-player-journey/P28_2_PLAYER_EXPERIENCE_REPORT.md`
- `docs/product-development/P28-player-journey/P28_3_PLAYER_E2E_VERIFICATION.md`
- `docs/product-development/P28-player-journey/P28_4_RELEASE_READINESS.md`
- `docs/product-development/P28-player-journey/evidence/**`

P28 evidence screenshots contain authorized test-account display names and handles. They contain no credentials, tokens, or private evidence images.

---

## 8. Unrelated changes excluded

Do not include these in a P28 commit:

- Modified P15 share-kit and P15-M2 evidence images
- Modified `docs/product-development/P22-copy-modernization/TEST_AND_RELEASE_REPORT.md`
- Modified `docs/product-development/P23-player-team-experience/TEST_AND_RELEASE_REPORT.md`
- Modified `src/app/tournaments/_components/game-identity-panel.tsx` (token-only gradient)
- Untracked P14-D14, P17, P18, P19, P20, P21 evidence and reports
- Untracked UI-01F accessibility/acceptance files and screenshots
- Untracked `docs/product-development/launch-readiness/`
- Gitignored `.env.local` QA credentials

---

## 9. Security findings

| Finding | Severity | Notes |
|---|---|---|
| Super Admin guards remain session- and RPC-bound | Pass | Non-admin sessions were denied Control Center. |
| Public surfaces do not expose `private-verification` | Pass | Homepage, directory, and player settings HTML were checked. |
| Reviewer evidence URLs remain gated | Pass | Code still requires Super Admin before service-role mint. |
| Self-review bans remain in SQL and review operations | Pass | Live click-path was not exercised because no pending own-case existed. |
| Dual-purpose live authorization is unverified | Conditional | No authorized dual-purpose account exists. Do not create one by mutating a real account. |
| Locale hydration mismatch on organiser verification dates | Pre-existing observation | Dev overlay on organiser workspace and organiser verification review. Cause is `toLocaleString()` without a fixed locale. Files are outside the P28 diff. Pages remain usable. |
| Production still on HEAD deploy | Release condition | Local P28 changes are not live until an authorized deploy. |

No secret, service-role key, or credential value was written into this report or the sanitized P28.4 notes.

---

## 10. Remaining blockers and conditions

1. Live dual-purpose verification is still missing. An authorized existing dual-purpose account is required. Manufacturing one is out of scope.
2. Production has not received these changes. This phase did not deploy.
3. Dual-purpose chooser navigation and both direct workspace routes remain covered by code and unit tests only.
4. A future authorized commit must exclude the unrelated dirty files listed above.

These conditions keep the verdict at CONDITIONAL PASS rather than PASS.

---

## 11. Recommended commit scope

When an authorized commit is later requested, commit only:

1. The P28 source files in section 7.
2. The P28 reports and evidence in section 7.

Do not stage unrelated P14–P23, UI-01F, launch-readiness, tournament-token, or env files. Do not commit, push, or deploy as part of this phase.

Suggested message focus: ship player-home capability routing, avatar/evidence separation, and the P28 verification record.

---

## 12. Final decision

**CONDITIONAL PASS**

The local P28 tree is ready for a controlled, P28-only commit after an owner accepts the dual-purpose live gap and the undeployed production state. It is not a full PASS until a real dual-purpose account is verified without mutating existing accounts, and until an authorized deploy is requested.
