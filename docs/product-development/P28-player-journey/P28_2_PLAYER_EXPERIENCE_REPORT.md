# P28.2 — FRAGIX Player Experience & Profile UX Remediation

**Date:** 2026-12-07  
**Mode:** Implementation and verification. No commit, push, or deploy.  
**Branch:** `feat/organiser-verification-discord`  
**HEAD at start:** `d95433094c862c2b6265bfde37f492fc571b082a`  
**Production:** `https://micronestmicrotoolsesports.vercel.app` (unchanged; this work is local only)  
**Local QA:** `http://localhost:3000`  
**Dirty tree:** Unrelated modified docs/evidence and `src/app/tournaments/_components/game-identity-panel.tsx` were left untouched.

Personal identifiers, credentials, and private evidence are omitted.

---

## 1. Verdict

**CONDITIONAL PASS**

Capability routing, player home, profile-editor usability, public profile framing, spotlight avatar selection, and avatar/evidence separation are implemented and verified locally. The designated player account still cannot sign in, so the signed-in player editor and player home could not be exercised with that account. Super Admin evidence review was verified by code, authorization denial for a non-admin organiser, and unit tests; a live Super Admin session was not available. Production still serves the previous build because this phase did not deploy.

---

## 2. Root causes

| Issue | Root cause |
|---|---|
| Player-only accounts could see organiser workspace navigation | `showOrganiserWorkspace()` returned true for every signed-in account. Authentication was treated as enough to expose organiser entry points. |
| Post-login landing was the team workspace | `primaryWorkspaceHref()` sent any account with a player profile or team membership to `/workspace/teams`. Login already defaulted to `/workspace`, which then redirected using that helper. |
| Organiser-only accounts could open team/player workspace URLs | Team workspace only checked session, not identity. |
| Incomplete accounts landed on team workspace | Blank signed-in accounts were treated as team-workspace users. |
| Profile editor felt long and hard to scan | All five studio sections started collapsed. Mobile preview started collapsed below the header, but the closed accordion made the page feel like a stack of empty bars rather than a usable editor. |
| Public avatar looked like a FRAGIX logo in a square | The public avatar object is the player’s uploaded `public-avatars/{uid}/avatar.png`. Inspection found a **2000×2000 PNG** of the FRAGIX mark. It is not the BGMI evidence screenshot. Square `object-cover` displayed that uploaded file faithfully. |
| Evidence preview was hard to read | Owner and reviewer previews minted a signed URL, then offered only an “open preview” link. There was no inline landscape contain preview. |
| Spotlight empty copy could flash before the featured card | Homepage Suspense fallback previously rendered the empty “Be the first player featured” state. The resolved homepage now features the eligible directory player. |
| Unauthenticated settings had no Log in CTA | The signed-out settings gate rendered copy only. |

---

## 3. Avatar versus BGMI evidence

These are separate assets. They do **not** share a field, bucket, or rendering component.

| Concern | Player avatar | BGMI ownership evidence |
|---|---|---|
| Purpose | Public portrait | Private verification |
| Storage | `public-avatars` | `private-verification` |
| DB field | `player_profiles.avatar_path` | `player_bgmi_ownership_evidence.storage_path` |
| Public projection | `avatar_url` | Not present |
| Public render | `PlayerAvatar` / spotlight `avatar_url` | Never rendered |
| Crop | Square container, `object-cover`, aspect preserved | Landscape stage, `object-contain` |
| Approval effect | None | Changes verification status only |

Inspection of the currently public directory player:

- Public avatar path shape: relative `{uid}/avatar.png`
- Downloaded object: PNG, 2000×2000, aspect 1.0, 446,524 bytes, sRGB, alpha
- Visual content: FRAGIX mark uploaded as the avatar
- Public ownership status: reviewed badge only
- Public profile HTML contains the public avatar URL and the reviewed status. It does not contain `private-verification` or an evidence storage URL.

The supplied original BGMI screenshot is described as a 1600×720 landscape image. That file was not opened in this phase. Evidence remains private. Approval SQL `decide_player_bgmi_ownership_case` updates the ownership case and audit log only. It does not update `player_profiles`, `avatar_path`, or `public-avatars`.

Sanitize preserves landscape evidence dimensions. A 1600×720 fixture remained 1600×720 after re-encode.

---

## 4. Account capability and redirect matrix

Capabilities are derived from `player_profiles`, organiser memberships, and team memberships. Signup intent is not used. Super Admin is `is_super_admin()`.

| Account type | Nav | Post-login / `/workspace` | Direct route behaviour |
|---|---|---|---|
| Player only | Player home, Team workspace, Profile settings. Organiser workspace hidden. | `/workspace/player` | Organiser workspace remains reachable only as an activation path from player home, not as primary nav. |
| Organiser only | Organiser workspace, Account. Player home and Team workspace hidden. | `/workspace/organizer` | `/workspace/player` and `/workspace/teams` redirect to organiser workspace. |
| Dual-purpose | Both workspaces | `/workspace` chooser | Both workspaces remain available. |
| Super Admin with no player/organiser identity | Control Center | `/workspace/admin` | Existing admin gate remains. |
| Incomplete onboarding | No player or organiser workspace links | `/onboarding/profile` | Existing onboarding flow. |
| Anonymous | Log in / Sign up | `/workspace` → `/login?next=/workspace` | Protected pages keep their existing signed-out gates. |

Verified locally with the designated organiser account:

- Login landed on `/workspace`, then `/workspace/organizer`.
- Header showed Workspace, Account, and Organiser workspace.
- Player home and Team workspace were absent from organiser navigation.
- `/workspace/player` and `/workspace/teams` redirected to `/workspace/organizer`.
- `/settings/profile` showed the organiser account page and optional player activation.
- `/workspace/moderation/bgmi-ownership` returned “Not allowed. This queue is limited to platform super-admins.”

Player-only live login remains blocked by `invalid_credentials`.

---

## 5. Implementation summary

- Capability helpers now hide irrelevant workspaces and choose the landing route from membership facts.
- `/workspace/player` is the player home: completion, discoverability, BGMI identity status, ownership status, profile edit, public preview when discoverable, teams, tournaments, and existing tools.
- Dual-purpose accounts get a workspace chooser.
- Studio sections open by default so identity, game, discovery, trust, and account settings stay visible.
- Desktop editor/preview columns are more balanced. Sticky preview offset clears the site header.
- Avatar surfaces use a square frame, `object-cover`, and initials fallback.
- Evidence preview uses `EvidenceImagePreview`: landscape stage, `object-contain`, full-size signed-preview link.
- Public profile keeps the reviewed disclaimer and separate ownership status.
- Spotlight continues to use directory `avatar_url` only.
- Homepage Suspense fallback is a loading state, not the empty spotlight CTA.
- Unauthenticated settings now include a Log in CTA.

No RLS, storage policy, tournament moderation, or organiser-verification change was made. Existing uploaded avatar and evidence objects were not mutated.

---

## 6. Before / after screenshots

Evidence folder: `docs/product-development/P28-player-journey/evidence/p28.2/`

| File | What it shows |
|---|---|
| `before-public-profile.png` | Production public profile before local changes. Square avatar frame contains the uploaded FRAGIX mark. Reviewed status is separate. |
| `before-home-hero.png` | Production homepage hero before local after-captures. |
| `after-profile-1440.png` | Local public profile. Avatar remains the uploaded portrait. Ownership status is separate. Disclaimer retained. |
| `after-profile-360-viewport.png` | 360px public profile. Avatar, handle, status, and stats remain readable. |
| `after-home-1440.png` | Local homepage spotlight uses the directory avatar, not evidence. |
| `after-home-360-viewport.png` | 360px homepage spotlight card. |
| `after-players-1440.png` | Directory card uses the same public avatar. |
| `after-settings-anon-1440.png` | Signed-out settings now has a Log in CTA. |
| `after-organiser-settings-1440.png` | Organiser-only account settings. Player and team workspace links are absent. |
| `after-organiser-landing-1440.png` | Organiser login lands on `/workspace/organizer`. |
| `after-organiser-workspace-1440.png` | Organiser-only landing workspace. |
| `p28-2-capture-notes.json` | Viewport route and overflow notes. No horizontal overflow recorded. |

Authenticated player-editor screenshots are not included because the designated player login still fails.

---

## 7. Spotlight

- Eligibility remains `searchDirectory` / C1A. Homepage does not use `get_player_by_handle`.
- Current production and local homepage feature the one eligible directory player.
- Spotlight image source is `avatar_url` from the public projection.
- One-player state has no carousel chrome.
- Empty and multi-player states remain covered by existing spotlight unit tests.
- Ordering remains handle ASC, game_key ASC.
- No fictional players were added.

Losing eligibility still removes a player because the spotlight reads the same directory RPC. That removal path was not mutated in this phase.

---

## 8. Security verification

- No service-role client was used for QA.
- No real profile, avatar, evidence, approval, or discoverability mutation was performed.
- Evidence stays in `private-verification`. Anonymous and cross-user denial remains covered by existing storage tests and the storage foundation SQL.
- Public projection remains the frozen 12 columns. Evidence paths are not public.
- Super Admin review still requires `requireSuperAdmin()` and mints a short-lived signed URL only after that gate.
- Organiser account cannot open the ownership review queue.
- Direct organiser-only access to player/team workspace is redirected server-side.
- Credentials stayed in gitignored `.env.local` and were not written into this report.

---

## 9. Tests and exact results

| Command | Result |
|---|---|
| `npm run typecheck` | Exit 0 |
| `npm run lint` | Exit 0. 0 errors, 66 pre-existing warnings in unrelated docs scripts |
| `npm test` | 152 files, 1333 tests, all passed |
| `npm run build` | Exit 0. `/workspace/player` present in the route list |
| `npx vitest run src/features/player-profile/tests/avatar-evidence-separation.test.tsx` | 6/6 passed |

New separation tests prove:

- Approval SQL does not rewrite `avatar_path`
- 1600×720 evidence keeps its aspect ratio after sanitize
- Evidence preview markup uses landscape `object-contain`, not square `object-cover`
- Public profile and spotlight render `avatar_url` and do not expose evidence URLs
- Evidence storage is private; reviewer preview remains behind Super Admin authorization

Responsive QA locally at 1440, 1024, 768, 390, and 360: public home, directory, profile, signed-out settings, and signed-out player-home gate. No horizontal overflow was recorded.

---

## 10. Remaining limitations

1. Designated player credentials are still rejected. Signed-in player home, profile editor, avatar upload UI, and evidence preview could not be visually QA’d with that account.
2. Production is unchanged until a later authorized deploy.
3. Dual-purpose and Super Admin live sessions were not available.
4. Live Super Admin evidence review UI was not opened. Authorization denial and code/tests cover the gate; a Super Admin walkthrough remains outstanding.
5. The currently public avatar is the player’s uploaded FRAGIX mark. The product continues to show that chosen avatar. Replacing it would be an owner action, not an automatic evidence substitution.
6. Spotlight still returns at most 12 players in handle order.
7. A Next.js hydration overlay appeared in the local IDE browser on a Control Center denial page. It was not reproduced as a P28.2 functional failure and was not changed in this phase.
8. Player-only live header QA is blocked by the same login failure. Unit tests cover player-only navigation.

---

## 11. Actions not performed

- No commit, push, or deploy
- No database migration or RLS change
- No service-role reads or writes
- No evidence upload, preview mint against a real case, or approval change
- No password reset or replacement player signup
- No destructive Git commands
- Unrelated dirty files were preserved
