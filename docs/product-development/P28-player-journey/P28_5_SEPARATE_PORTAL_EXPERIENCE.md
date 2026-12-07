# P28.5 — FRAGIX Separate Portal Experience

**Date:** 2026-12-07  
**Mode:** Local implementation and verification. No commit, push, or deploy.  
**Branch:** `feat/organiser-verification-discord`  
**HEAD:** `d95433094c862c2b6265bfde37f492fc571b082a`  
**Production:** `https://micronestmicrotoolsesports.vercel.app` (unchanged)  
**Local QA:** `http://localhost:3000`  
**Dirty tree:** Unrelated dirty files were preserved.

Personal identifiers, credentials, tokens, and private evidence are omitted.

---

## 1. Product decision

FRAGIX now treats the public website as the marketing and discovery entry, with separate authenticated portals:

1. Player portal.
2. Tournament organiser portal.

Future portals, documented only:

3. Esports organisation portal.
4. Brand and sponsor portal.

The current product does not use a unified multi-workspace dashboard. Dual-purpose player-plus-organiser switching is intentionally unsupported for this release. Existing memberships were not merged or deleted.

---

## 2. Navigation changes

| Surface | Change |
|---|---|
| Player sign-in `/login` | Defaults to `/workspace/player`. |
| Organiser sign-in `/login/organiser` | New dedicated entry. Defaults to `/workspace/organizer`. |
| `/workspace` | Chooser removed. Redirects by capability. Player identity lands on player home. Organiser-only lands on organiser workspace. |
| Player account menu | Player home, Team workspace, profile settings. No organiser workspace. |
| Organiser account menu | Organiser workspace and Account. No player home or team workspace. |
| Player home | Organiser activation and organiser dashboard shortcuts removed. Player identity, teams, tournaments, and tools remain. |
| Organiser account settings | Optional player-identity activation removed. Organiser workspace remains. |
| Super Admin | Control Center remains in the account menu. |

Player and organiser portals stay separate even if a legacy account later holds both identities. Navigation no longer offers workspace switching.

---

## 3. Route and authorization verification

Authorization remains server-derived from profile, organiser membership, team membership, and `is_super_admin()`. No RLS, RPC, or verification logic changed.

| Check | Result |
|---|---|
| Player login | Landed `/workspace/player`. |
| Player `/workspace` | Redirected to `/workspace/player`. No loop. |
| Player navigation | No organiser workspace. No Control Center. |
| Player home | No organiser dashboard shortcut. |
| Player `/workspace/organizer` | Empty activation page only. No organiser dashboard. |
| Player `/workspace/organizer/tournaments` | No organiser tournament management. Empty or unavailable state. |
| Player `/workspace/admin` | Denied. |
| Organiser login | Landed `/workspace/organizer`. |
| Organiser `/workspace` | Redirected to `/workspace/organizer`. No loop. |
| Organiser navigation | Organiser workspace present. Player home and team workspace hidden. |
| Organiser `/workspace/player` | Redirected to `/workspace/organizer`. |
| Organiser `/workspace/admin` | Denied. |
| Super Admin login | Landed `/workspace/player` because this Super Admin has a player profile. |
| Super Admin Control Center | Account menu and `/workspace/admin` remained available. |

Player-only direct access to `/workspace/organizer` still shows the existing empty “No organiser profiles yet” page if the URL is typed. That page does not grant organiser dashboard, verification review, or tournament management. Membership-backed organiser routes remain gated by existing server checks.

---

## 4. Player and organiser sign-in results

Authorized test accounts were loaded from gitignored `.env.local`. Credentials were not printed or written into this report. No account, password, membership, or verification state was changed.

| Journey | Entry | Result |
|---|---|---|
| Player sign-in | `/login` | Player home. Player actions for profile, teams, tournaments, and tools remained. |
| Organiser sign-in | `/login/organiser` | Organiser workspace. Verification status and Manage tournaments remained visible. |
| Organiser onboarding | `/onboarding/organiser` | Loaded for the signed-in organiser. Unauthenticated onboarding now points to organiser sign-in. |
| Organiser verification | Organiser workspace | Existing verification section remained. No request, approve, reject, or revoke action was submitted. |
| Tournament management | Organiser workspace | Manage tournaments remained available. Moderation lifecycle was not changed. |

---

## 5. Marketing entry point verification

Anonymous homepage still advertises both current audiences and keeps organiser discovery.

| Entry | Destination |
|---|---|
| Join FRAGIX as a player | `/signup?intent=player` |
| Organise a tournament | `/signup?intent=organiser&next=/onboarding/organiser` |
| Organiser sign in | `/login/organiser` |
| Browse organisers | `/organizers` |

The organiser marketing section `#organisers` remains. No organisation or brand portal placeholders were added.

---

## 6. Future portals

Documented, not implemented:

- Esports organisation portal.
- Brand and sponsor portal.

No placeholder routes, dashboard links, or public discovery for those audiences were added. Public organisation and brand discovery remain deferred.

---

## 7. Tests and build

| Command | Result |
|---|---|
| `npm run typecheck` | Exit 0 |
| `npm run lint` | Exit 0. 0 errors. 66 pre-existing docs-script warnings. |
| `npm run test` | 153 files, 1340 tests passed |
| `npm run build` | Exit 0. Route table includes `/login/organiser` and `/workspace/player`. |

New coverage: `src/features/account-identity/tests/separate-portals.test.ts`.

---

## 8. Remaining limitations

1. Dual-purpose workspace switching is unsupported by product decision. Legacy accounts that later hold both identities are routed to the player portal from generic or player sign-in. Organiser sign-in still uses `/workspace/organizer`.
2. A player-only account that types `/workspace/organizer` can still see the empty organiser activation page. Authenticated player UI no longer links there.
3. Super Admin with a player profile still lands on player home. Control Center remains available from the account menu.
4. Production still serves the previous deploy. This phase did not deploy.
5. Future organisation and brand portals remain unimplemented by design.

---

## 9. Final verdict

**PASS**

Local implementation matches the separate-portal product decision. Player and organiser sign-in, navigation, marketing entries, Super Admin Control Center, and existing authorization held. Dual-purpose switching is documented as unsupported. No commit, push, deploy, schema change, or real-account mutation was performed.
