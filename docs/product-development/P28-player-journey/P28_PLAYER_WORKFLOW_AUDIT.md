# P28 — Real Player Journey & Dashboard Workflow Audit

**Date:** 2026-12-07  
**Mode:** Audit only. No code fixes, no DB mutations, no migrations, no RPC changes, no feature-flag changes, no real-account mutations, no commit/push/deploy.  
**Repository:** `kaushalbhat0-personal/micronestmicrotoolsesports`  
**Branch:** `feat/organiser-verification-discord`  
**Local HEAD:** `d95433094c862c2b6265bfde37f492fc571b082a` (`fix(deploy): ship public PNG logo assets to Vercel`)  
**Expected commit in the brief:** `d1512a46351f50cb8feb5a880b90d0f2e2278f4e` (spotlight work). That commit is an ancestor of local HEAD.  
**Production:** `https://micronestmicrotoolsesports.vercel.app` — Vercel production READY on `d95433094c862c2b6265bfde37f492fc571b082a` (previous production deploy was `d1512a46…`).  
**Dirty tree:** Preserved. Unrelated modified docs/evidence and `src/app/tournaments/_components/game-identity-panel.tsx` were left untouched.

This report separates **production observations** from **local/static code inspection**. Personal identifiers are omitted.

---

## 1. Executive verdict

**CONDITIONAL / NOT READY FOR A SELF-SERVE PLAYER DISCOVERY STORY.**

FRAGIX has a real, working player pipeline in code: signup → immediate session → onboarding → identity studio → consent → ownership review → public directory/spotlight. Production currently shows **zero** ownership-reviewed registry players. The homepage spotlight is the honest empty state. `/players` is empty. The first registered player is therefore **not** publicly returned by the directory RPC and **not** featured.

The authenticated dashboard for a player account is real, but it is not a player home. Capability routing sends accounts with a player profile to `/workspace/teams`. That is intentional in `primaryWorkspaceHref`, and it is a confusing first destination after login.

Authenticated account state (email confirmation, profile completeness, discoverability, ownership case status) could **not** be observed. The audit browser session was anonymous. No credentials were used. Service-role access was not used. The real account was not mutated.

Until the owner authorizes a read-only signed-in walkthrough, the exact missing C1A prerequisite cannot be named. Public evidence only proves that at least one directory-eligibility gate is currently unmet.

---

## 2. Real account’s non-identifying workflow state

| Question | Result | Evidence class |
|---|---|---|
| Registered and email-confirmed? | **Not directly observed.** Signup policy is frictionless: confirmation is disabled and a session is required immediately. Team create RPC still requires `email_confirmed_at`. Whether this specific account can sign in, and whether confirmation is set, needs an owner-authorized session. | Code + production auth pages |
| Player profile exists? | **Not observed.** Requires owner session or forbidden privileged reads. | Limitation |
| Profile complete? | **Not observed.** | Limitation |
| Game profile present? | **Not observed.** | Limitation |
| Discoverability enabled? | **Not observed.** Consent is owner-only. | Limitation |
| BGMI ownership pending / approved / rejected / not submitted? | **Not observed.** Private verification records were not queried. | Limitation |
| Eligible for public directory discovery? | **No, currently.** | Production RPC |
| Returned by public directory reader? | **No.** `search_player_directory` returned **0** rows. | Production RPC + `/players` |
| Eligible for homepage spotlight? | **No.** Homepage still shows “Be the first player featured on FRAGIX.” | Production homepage |

Public anonymous checks performed:

- `POST search_player_directory` with anon key against Esports project `knniommcyyhbyiwljisk`: HTTP 200, 0 rows.
- `/` HTML contains the empty spotlight copy and does not contain a featured player card.
- `/players` HTML contains “Nothing here yet”.
- Unknown handle `/players/not-a-real-handle-xyz` returns 404 with generic not-found copy.

Because the directory currently returns no players, the first registered user is **not** among public directory results. If that user were already complete, opted in, active, game-visible, and ownership-approved with a matching live Player ID, they would appear automatically. Their absence is therefore evidence that **at least one** of those gates is unmet. Which gate is unmet cannot be determined without an owner-authorized authenticated read.

A public profile URL can still exist for a complete + discoverable player **without** ownership approval, because `get_player_by_handle` is ownership-ungated. That possibility could not be tested: the real handle was not used, and handle guessing was not performed.

---

## 3. Signup-to-discovery journey map

Signup intent is **routing only**. It is parsed from `?intent=`, chooses the post-signup `next` path, and is never stored as a capability. Capabilities later come from `player_profiles` / organiser memberships / teams (`resolveAccountCapabilities`).

### Step 1 — Player signup

| Item | Finding |
|---|---|
| Route | `/signup` then `/signup?intent=player` |
| User-facing action | Choose Player, then create account |
| Required fields | Display name, email, password, confirm password |
| Validation | Client: display name 2–60, email pattern, password ≥ 8, passwords match. Supabase Auth remains the server authority. |
| Server action / RPC | Browser `supabase.auth.signUp`. Intent is not written to the database. |
| Success | Immediate session, redirect to `/onboarding/profile` unless a safe `next` is present |
| Failure | Generic errors; duplicate email points to login. Missing session after signup is treated as Auth config misalignment, not a verify-email UI. |
| Next expected action | Complete player profile |
| Understandable without developer help? | **Mostly yes.** Intent copy explicitly says routing, not privileges. Production signup player form is usable at 1440 / 1024 / 390 / 360. |

### Step 2 — Email verification

| Item | Finding |
|---|---|
| Route | None in the live player path. `/auth/callback` still exists for code exchange / recovery. |
| User-facing action | None on the frictionless path |
| Required fields | N/A |
| Validation | Signup form refuses to continue without a session |
| Server action / RPC | Supabase Auth autoconfirm (product policy in `signup-form.tsx`) |
| Success | User is signed in immediately |
| Failure | “Account created but sign-in did not complete…” |
| Next expected action | Onboarding |
| Understandable? | **Yes for this product policy**, because there is no inbox step. A first-time user who expects a verification email will not find one. |

### Step 3 — First login

| Item | Finding |
|---|---|
| Route | `/login`, default next `/workspace` |
| User-facing action | Email + password |
| Required fields | Email, password |
| Validation | Client email/password; failed login is generic |
| Server action / RPC | Browser `signInWithPassword`; cookies via SSR |
| Success | Redirect to allowlisted next; login default is capability-aware `/workspace` |
| Failure | “Could not sign in. Check your credentials and try again.” |
| Next expected action | `/workspace` → capability redirect |
| Understandable? | **Yes.** Login lede is slightly technical (“Sessions are stored in secure cookies for server actions.”). |

### Step 4 — Player profile creation

| Item | Finding |
|---|---|
| Route | `/onboarding/profile` |
| User-facing action | Submit handle, display name, optional country/bio, BGMI IGN, role, region, play modes |
| Required fields | Handle, display name, IGN. Country, bio, role, region, modes optional at this step. |
| Validation | Handle pattern `^[a-z0-9_]{3,20}$`; IGN 2–30; Zod + RPC checks |
| Server action / RPC | `completeProfileOnboardingAction` → `create_player_profile` then `createGameProfile`. Identity from session. Creation forces `is_discoverable = false`. |
| Success | Redirect to `/settings/profile` |
| Failure | Handle taken, already exists (resume path continues to game profile), validation, suspended, unauthenticated |
| Next expected action | Finish completeness (bio or avatar), then studio settings |
| Understandable? | **Mostly yes** once signed in. Unauthenticated visitors get a Log in CTA. Copy says verification is optional for sharing a public URL/PNG. That is true only after the profile is complete **and** discoverable. |

### Step 5 — Profile completion

| Item | Finding |
|---|---|
| Route | `/settings/profile` Identity studio; completeness also reflected on `/onboarding/profile` when already complete |
| User-facing action | Add bio and/or avatar; keep handle + display name + at least one game profile |
| Required for complete | Handle, display name, avatar **or** non-empty bio, ≥ 1 game profile (D-G1-08) |
| Validation | App helper `getProfileCompleteness`; SQL `player_profile_is_complete` |
| Server action / RPC | Profile/avatar/game updates on owner session |
| Success | Completeness “Complete”; discoverability can be enabled |
| Failure | Enable discoverability blocked until complete |
| Next expected action | Optional discovery opt-in and ownership submission |
| Understandable? | **Yes if the user opens settings.** There is no dedicated player dashboard checklist after onboarding. |

### Step 6 — Game profile setup

| Item | Finding |
|---|---|
| Route | Onboarding form, then `/settings/profile` Game section |
| User-facing action | IGN, role, region, play modes, availability; private BGMI Player ID |
| Required fields | Game profile with IGN for onboarding. Player ID required before ownership evidence. |
| Validation | BGMI vocabularies; private ID stays off public projection |
| Server action / RPC | `createGameProfile` / `updateGameProfile` / game-user-id update. Owner `auth.uid()`. |
| Success | Game section saved |
| Failure | Unsupported game, validation, missing player profile |
| Next expected action | Save Player ID, then ownership evidence |
| Understandable? | **Yes in studio.** Availability is not collected during onboarding, so first public cards may show “Not specified”. |

### Step 7 — BGMI ownership verification instructions

| Item | Finding |
|---|---|
| Route | `/settings/profile#bgmi-ownership-verification` (Trust section) |
| User-facing action | Read instructions: screenshots showing IGN + Player ID; JPEG/PNG/WebP; max 2 images |
| Required fields | Saved private Player ID |
| Validation | MIME/size limits; private storage |
| Server action / RPC | Owner-scoped ownership service; no public evidence URLs |
| Success | Ready / draft flow |
| Failure | No Player ID → “Add BGMI Player ID” |
| Next expected action | Start evidence submission |
| Understandable? | **Yes for a signed-in owner.** A player who only visits Workspace/Team workspace may never see this. |

### Step 8 — Verification submission

| Item | Finding |
|---|---|
| Route | Same Trust section |
| User-facing action | Start draft, upload 1–2 screenshots, confirm, submit for review |
| Required fields | Evidence + confirmation checkbox |
| Validation | Case must be draft; at least one image; confirm required |
| Server action / RPC | `createBgmiOwnershipDraftAction`, `uploadBgmiOwnershipEvidenceAction`, `submitBgmiOwnershipCaseAction`. Player ID captured server-side. |
| Success | `pending_review` |
| Failure | Rate limit, validation, forbidden, missing case |
| Next expected action | Wait for manual review; withdraw if needed |
| Understandable? | **Yes**, if the player reaches Trust. Manual review is explicit; no auto-approval. |

### Step 9 — Pending / rejected / approved states

| State | Player-facing behaviour |
|---|---|
| Draft | Evidence list, upload, submit, cancel draft |
| Pending review | Status, submitted time, withdraw |
| ID mismatch | Withdraw and restart |
| Withdrawn | Start a new submission |
| Rejected | Player-facing message if present; start a new submission |
| Approved | “BGMI ownership evidence reviewed”; changing Player ID invalidates public status |

These states exist in the studio UI. This audit did **not** open the real account’s current state.

### Step 10 — Discoverability opt-in

| Item | Finding |
|---|---|
| Route | `/settings/profile` Discovery section |
| User-facing action | Enable / disable discoverability; per-game visibility |
| Required to enable | Complete profile. Ownership is **not** required to store consent. |
| Validation | `set_player_discoverability`; enable fails if incomplete |
| Server action / RPC | `setDiscoverabilityAction` → `set_player_discoverability(auth.uid())` |
| Success | Consent saved. Directory appearance still needs ownership + visibility + active status. |
| Failure | Incomplete profile; missing profile; generic retry |
| Next expected action | If ownership is not approved, stay opted in but remain out of directory/spotlight |
| Understandable? | **Partially.** Studio lists Profile / Consent / Ownership. The enable success message still says the profile “can now appear in the public directory while your profile stays complete,” which omits the ownership gate. |

### Step 11 — Public profile availability

| Surface | Eligibility |
|---|---|
| Share PNG / live card | Owner studio; verification not required |
| Public URL `/players/[handle]` | Complete + `is_discoverable` + visible game profile + active account. **No ownership gate.** |
| `/players` directory | Above **plus** approved BGMI ownership whose claim still matches live `game_user_id` |
| Homepage spotlight | Same as directory, via `searchDirectory(..., { limit: 12, offset: 0 })` |

A player can therefore have a shareable public URL before they appear in discovery or the spotlight. Directory copy explains this better than footer copy.

---

## 4. Player dashboard route map

### Capability routing (confirmed)

```
/workspace
  unauthenticated → /login?next=/workspace
  signed in → resolveAccountCapabilities()
    no player profile, no organiser membership → /onboarding/profile
    player profile or managed teams → /workspace/teams
    organiser-only (no player profile, no managed teams) → /workspace/organizer
```

`/workspace/teams` as the player landing route is **intentional** in `src/features/account-identity/domain/capabilities.ts` and the P0-5 tests. It is **not** a player overview. A first-time player with a profile and no teams lands on “No teams yet.”

Header “Workspace” uses the same primary href. Account menu then offers Team workspace, Organiser workspace, Profile settings, and logout.

### Player-facing inventory

| Section | Route | Exists? | Notes |
|---|---|---|---|
| Player profile overview | `/settings/profile` | Yes | Identity studio, not a workspace dashboard |
| Edit profile | `/settings/profile` Identity | Yes | Display name, bio, country |
| Game identity / IGN | `/settings/profile` Game | Yes | IGN + private Player ID |
| Roles / play modes | Onboarding + Game section | Yes | BGMI vocabularies |
| Region / availability | Game section | Yes | Availability editable in studio, not onboarding |
| Avatar | Identity section | Yes | Upload/remove |
| Public profile preview | Live player card | Yes | Card + copy link + PNG export. Copy link 404s until public URL is actually available. |
| Discoverability | Discovery section | Yes | Completeness-gated enable; ownership shown separately |
| Ownership status | Trust section | Yes | Private evidence; owner-only |
| Team membership / discovery | `/teams`, `/teams/[slug]`, `/workspace/teams` | Partial | Public directory + managed-team workspace. Join-by-application is UI-only / not submitted. |
| Team creation | `/teams/new` | Yes, gated | Soft completeness gate; RPC hard-gates active + email confirmed |
| Tournament discovery | `/tournaments` | Yes | Public directory; production currently empty |
| Saved / bookmarked tournaments | — | Absent | No route or action found |
| Competitive tools | `/tools` and three tool pages | Yes | Browser-only, no account required |
| Account settings | `/settings/profile`, `/settings/analytics` | Yes | No separate password/email settings page found |
| Help / support | — | Absent | Footer has no contact/help. “Contact support” appears only in error strings. |
| Logout | `POST /logout` | Yes | Header account menu when signed in |

Unauthenticated production routing observed:

- `/workspace` → `/login?next=/workspace`
- `/workspace/teams` stays on page with sign-in prompt
- `/onboarding/profile` and `/settings/profile` show sign-in copy

---

## 5. Capability matrix

Legend: **Functional** = implemented and working in production or confirmed by live unauth behaviour plus code. **Gated** = implemented but blocked by auth, completeness, ownership, or role. **UI-only** = presentational, no write path. **Absent** = no player-facing route/action.

| Capability | Exists? | Working? | Permission enforced? | UX issue |
|---|---|---|---|---|
| Player signup | Yes | Yes (form live) | Auth + validation | Intent is routing-only; copy is honest |
| Email verification step | No live UI | N/A | Autoconfirm policy | Users expecting email confirmation get none |
| First login | Yes | Yes | Cookie session | Login lede is technical |
| Player profile creation | Yes | Code path live; real account not exercised | Session + RLS + `create_player_profile` | Onboarding does not collect avatar/availability |
| Profile completion | Yes | Studio exists; real state unobserved | Owner RLS | No post-login checklist |
| Game profile / IGN / role / region / availability | Yes | Studio exists | Owner session | Availability missing from first-run form |
| Avatar management | Yes | Studio exists | Owner session + storage policy | Not exercised; mutation forbidden this audit |
| Public profile preview | Yes | Studio preview exists | Owner-only studio | Copy-link can advertise a URL that still 404s |
| Discoverability controls | Yes | Gated | `set_player_discoverability` + completeness | Success copy omits ownership |
| Ownership verification | Yes | Gated | Owner RPCs; evidence private | Buried in studio Trust, not workspace |
| Public directory listing | Yes | Working empty state | C1A RPC | Empty copy says “discoverable players” |
| Homepage spotlight | Yes | Working empty state | Same directory RPC | Empty until first eligible player |
| Public player profile | Yes | 404-equivalence works | `get_player_by_handle` | Real user profile not inspectable without handle + public eligibility |
| Team workspace | Yes | Unauth prompt works | Session + team RLS | Default player home; empty for new players |
| Team creation | Yes | Gated | Completeness soft gate + `create_team` | New player may not find it from workspace empty state except via Create a team |
| Team discovery | Yes | Empty production directory | Public team RPCs | Join/apply is not a live write |
| Team join / applications | UI-only | No application write | N/A | Forms state that no application is submitted |
| Tournament discovery | Yes | Empty production directory | Public tournament reader | No save/bookmark |
| Saved tournaments | Absent | — | — | — |
| Competitive tools | Yes | Public pages live | No account required | Not linked from a player dashboard |
| Account settings | Partial | Profile + analytics | Session | No help/support; limited account settings |
| Help / support | Absent | — | — | Dead-end if onboarding stalls |
| Logout | Yes | Header when signed in | Session sign-out | Not exercised this audit |
| Organiser workspace | Yes | Available to signed-in users | Membership for management | Extra nav for player-only accounts |
| Moderation shells | Yes | Some queues super-admin gated; index still opens for signed-in users | Mixed | Non-admin players can open inert moderation index |
| Admin Control Center | Yes | Super-admin gate | `requireSuperAdmin` | Not a player capability |

**Implemented and functional (public/unauth confirmed):** signup form, login form, onboarding gate, settings gate, directory empty state, spotlight empty state, team/tournament empty directories, tools, 404 profile, logout route existence, workspace redirect.

**Implemented but gated:** profile studio, avatar, discoverability, ownership, team create, team workspace data, organiser workspace.

**UI-only / nonfunctional:** team application form/status; some moderation queue shells; news/article authoring remains a disabled shell.

**Planned / absent:** saved tournaments, player help/support, dedicated player dashboard, live team applications, organisation/brand discovery.

---

## 6. Public profile audit

The real user’s public profile was **not inspected**.

Reasons:

1. The public directory currently returns no players.
2. The real handle was not used, to avoid exposing identifiers and to avoid probing a possibly private profile.
3. The instruction is to inspect the real public profile **only if it is already publicly discoverable**.

Anonymous independent checks that **were** performed:

- Directory page is public and empty.
- Unknown/private-equivalent handle returns HTTP 404.
- Not-found copy: “This profile does not exist or is not public. Private, suspended and removed profiles look exactly like this.”
- Not-found page is usable at 1440 / 1024 / 390 / 360.
- Public profile route is `force-dynamic` and reads only `get_player_by_handle` plus a narrow public ownership badge RPC.
- Frozen projection columns: `handle`, `display_name`, `avatar_url`, `bio`, `country_code`, `game_key`, `game_name`, `ign`, `primary_role`, `play_modes`, `region_code`, `availability`.
- Avatar uses the public URL or initials fallback (`PlayerAvatar`).
- Profiles default to `noindex`.

What remains unverified until a public handle exists: live role/region/availability rendering, real avatar, badge, share card, and mobile public-profile layout for the first player.

---

## 7. Homepage spotlight eligibility and automatic appearance

### Data path (confirmed)

```
Homepage `/`
  → HomePlayerSpotlight
    → searchDirectory(session/anon server client, { limit: 12, offset: 0 })
      → RPC search_player_directory
        → frozen 12-column public projection
          → VerifiedPlayerSpotlightView
```

`HomePlayerSpotlight` does **not** call `get_player_by_handle` and does **not** query ownership tables. Spotlight mapping forwards handle, display name, avatar URL, game, role, and region only.

### Eligibility rules (database, not UI copy)

From `20261128000006_fragix_c1a_registry_ownership_eligibility.sql`, a row is returned only when all are true:

1. `player_profiles.is_discoverable = true`
2. `player_profile_is_complete(user_id)` — handle, display name, avatar or bio, ≥ 1 game profile
3. `player_bgmi_ownership_registry_eligible(user_id)` — approved case, claimed Player ID present, live BGMI `game_user_id` still matches the claim
4. `player_game_profiles.is_visible = true`
5. `app_users.status = 'active'`
6. `games.is_active = true`

Active/eligible player status is the `app_users.status = 'active'` gate. Completeness, consent, and approved matching ownership are all required. UI copy on the homepage empty state matches this. Footer copy does not: “Only players who choose to be discoverable appear in player discovery.”

### Privacy of the spotlight

Confirmed in code:

- Uses directory reader allowlist; extra keys including a future `game_user_id` leak fail closed.
- Does not expose ownership evidence, case status internals, email, or user ids.
- Appearance in registry search is treated as the proof; no verification flags are added in spotlight config.
- Avatar uses resolved public storage URL or two-letter initials.
- Cards link to `/players/{handle}`.
- Empty/error paths fail closed to the empty state; demo players are not invented.

Production currently shows the empty state, so a non-eligible player is **not** being shown.

### Automatic appearance

| Check | Finding |
|---|---|
| Homepage rendering | Dynamic. Production `Cache-Control: private, no-cache, no-store, max-age=0, must-revalidate`. `x-vercel-cache: MISS`. |
| Caching | Root layout reads cookies via `SiteHeader` / analytics consent, so `/` is not a static cached homepage. |
| Directory ordering | RPC `order by pp.handle asc, pgp.game_key asc` — alphabetical, not newest-first. |
| Spotlight limit | 12 |
| Exclusion by ordering | With 0 current eligible players, the first eligible player **will** appear. After more than 12 eligible rows, a newly eligible player whose handle sorts after the first 12 handles can be omitted from the homepage even though they remain in `/players`. |
| Revalidation / redeploy | Not required for the first eligible player, given no-store dynamic rendering. Consent/profile actions revalidate `/players` and `/settings/profile`, not `/`. Because `/` is uncached, the next homepage request should pick up new RPC results. |
| Empty → card transition | Code path is automatic: `players.length === 0` empty state; otherwise first card. Production currently remains empty because the RPC is empty. |

**Current production result:** empty spotlight is correct. The first real user is not eligible under the live directory RPC.

### Safe test plan after owner authorization

Do not change the real account until the owner approves. Then, read-only first:

1. Owner signs in on their own device.
2. Auditor observes `/settings/profile` and records only booleans: profile exists, complete?, game profile?, discoverable?, ownership status enum, Player ID present? (not the ID value).
3. If any directory prerequisite is missing, stop and report the exact missing item.
4. If the owner later authorizes mutations, perform them **as the owner**, one step at a time: complete profile → opt in → submit ownership → wait for review → confirm `/players` and `/` without redeploy.
5. Re-check anonymous homepage and directory. Confirm no private fields appear.
6. If more than 12 eligible players later exist, re-test whether handle order hides a newly eligible player from the 12-card spotlight.

---

## 8. Security and privacy findings

Static inspection only. No destructive tests. No cross-account mutation. No service-role reads of user records.

| Control | Finding |
|---|---|
| Edit only own profile | Owner RLS: `player_profiles` select/insert/update `user_id = auth.uid()`. No anon table policies. |
| Cannot change another user’s profile | Updates bind to session user id. Server actions take no caller user id. |
| Ownership evidence private | Owner storage paths; public pages never list evidence. Reviewer signed URLs are super-admin gated after `requireSuperAdmin`. |
| Discoverability opt-in | Default false on create. Enable only through `set_player_discoverability`. Direct `is_discoverable` writes denied. |
| Public projection excludes private fields | Frozen 12 columns. Reader drops unknown keys. Share card forbids `game_user_id`, email, user id, verification flags. |
| Private / inactive / non-discoverable not exposed | Public RPCs require consent, completeness, visible game, active account. Handle lookup is 404-equivalent. |
| Server actions derive identity from session | `createClient()` + `auth.getUser()`. Settings/onboarding actions do not accept a target user id. |
| UI hiding is not the only boundary | RLS + RPC gates remain. Discoverability UI disable is additional, not the sole control. |
| No client privileged write | Player profile client is anon + RLS. Admin client is server-only and used by admin/analytics/review paths, not player self-serve pages. |
| Player pages do not import service role | Directory reader is anon-safe RPC-only. |

Residual / follow-up items (not proven exploits):

- `get_player_by_handle` remains ownership-ungated. A complete opted-in player can have a public URL before ownership approval. Directory and spotlight still require C1A. This is documented policy, but it is easy to misunderstand.
- Signed-in non-admin users can open `/workspace/moderation` and see an operational index. Tournament review itself calls `requireSuperAdmin`. The index is still a confusing and unnecessarily visible staff surface.
- `/settings/profile` unauthenticated state has no Log in button. That is a UX gap, not an authorization bypass.
- Destructive IDOR tests against the real account were not run.

---

## 9. Screenshots

Anonymous production captures. No personal information present. Stored under `docs/product-development/P28-player-journey/evidence/`.

Viewports: 1440×900, 1024×768, 390×844, 360×800. Capture notes: `p28-capture-notes.json`. No horizontal overflow on the captured pages (`overflowX: false` at every viewport).

Representative files:

| Surface | 1440 | 1024 | 390 | 360 |
|---|---|---|---|---|
| Homepage + empty spotlight | `p28-home-1440.png` | `p28-home-1024.png` | `p28-home-390.png` | `p28-home-360.png` |
| Player directory empty | `p28-players-1440.png` | `p28-players-1024.png` | `p28-players-390.png` | `p28-players-360.png` |
| Player signup | `p28-signup-player-1440.png` | `p28-signup-player-1024.png` | `p28-signup-player-390.png` | `p28-signup-player-360.png` |
| Login | `p28-login-1440.png` | `p28-login-1024.png` | `p28-login-390.png` | `p28-login-360.png` |
| `/workspace` unauth | `p28-workspace-1440.png` | `p28-workspace-1024.png` | `p28-workspace-390.png` | `p28-workspace-360.png` |
| Team workspace unauth | `p28-workspace-teams-1440.png` | `p28-workspace-teams-1024.png` | `p28-workspace-teams-390.png` | `p28-workspace-teams-360.png` |
| Onboarding unauth | `p28-onboarding-1440.png` | `p28-onboarding-1024.png` | `p28-onboarding-390.png` | `p28-onboarding-360.png` |
| Settings unauth | `p28-settings-1440.png` | `p28-settings-1024.png` | `p28-settings-390.png` | `p28-settings-360.png` |
| Public profile 404 | `p28-profile-missing-1440.png` | `p28-profile-missing-1024.png` | `p28-profile-missing-390.png` | `p28-profile-missing-360.png` |
| Teams directory | `p28-teams-1440.png` | `p28-teams-1024.png` | `p28-teams-390.png` | `p28-teams-360.png` |
| Tournaments directory | `p28-tournaments-1440.png` | `p28-tournaments-1024.png` | `p28-tournaments-390.png` | `p28-tournaments-360.png` |

Authenticated dashboard, profile editor, verification status, signed-in team workspace, and a live public player profile were **not** screenshotted. No authorized session was available.

Visual notes from anonymous captures:

- Homepage spotlight empty state is clear at desktop and stacks under the hero on 390/360.
- Mobile spotlight CTAs sit below the first viewport; the empty-state heading is visible, the buttons require a short scroll.
- Directory filters collapse behind “Show filters” on mobile.
- Signup form remains usable on 360.
- Login 360 password “Show” control stays on-row.
- Analytics consent banner occupies a large share of the first mobile viewport on several pages.

---

## 10. Bugs ranked

### Critical

None confirmed on the public production path. No spotlight leak, no directory leak, no anonymous workspace data exposure.

### High

1. **First player cannot complete the discovery story without developer context.** Public production currently has no eligible registry player. The authenticated remaining gates for the real account are unknown because no owner session was available. Until that walkthrough happens, launch messaging that a real player is live on FRAGIX would be false.
2. **Player post-login landing is Team workspace, not a player home.** After signup, onboarding sends the player to settings. After later login, `/workspace` sends a player with a profile to `/workspace/teams`. A new player with no teams sees an empty team manager. Profile, discovery, and ownership next steps are easy to miss.

### Medium

3. **Eligibility copy is inconsistent.** Homepage empty state lists profile + opt-in + ownership. Directory lede mentions verified status; directory empty state says “discoverable players will appear here.” Footer says discoverability alone. Discoverability success copy omits ownership. `canOptIntoDiscoverability` still says verification is not required.
4. **Unauthenticated `/settings/profile` has no Log in CTA.** The page says “Sign in to manage your player identity studio” and stops.
5. **Onboarding unauth copy oversimplifies public URL sharing.** “Verification is optional and never required to share your public profile URL or PNG” omits completeness + discoverability.
6. **No player help/support surface.** If signup, evidence upload, or review stalls, the product has no contact route.
7. **Team join is not a real player action.** Application UI states that no application is submitted. A player cannot join a team from discovery.
8. **Ownership and discovery live only in the identity studio.** Team workspace does not surface verification status or next steps.
9. **Spotlight limit + handle order.** Automatic appearance works for the first eligible player. After the registry grows past 12, newest eligible players can be excluded from the homepage by alphabetical handle order.
10. **Mobile first viewport is crowded by the analytics banner** on directory, login, workspace, and 404 pages.

### Low

11. Duplicate “Team workspace” headings on the unauthenticated workspace page.
12. Login/onboarding ledes use implementation language (“secure cookies”, “server actions”).
13. Country field asks for an ISO code rather than a country picker.
14. Signed-in non-admin players can open the moderation index.
15. Live card “Copy profile link” does not warn that the URL 404s until the profile is publicly available.
16. `/workspace/teams` unauth signup link uses `next=/workspace/teams`, which is allowlisted, but `/workspace` itself is the post-login default.

---

## 11. Recommended implementation sequence

Audit-only recommendations. No work was started.

1. **Owner-authorized read-only signed-in walkthrough** of the real account. Record only non-identifying booleans. Do not mutate.
2. **Player home after login.** Keep capability routing, but give players a dashboard that shows profile completeness, discovery eligibility, ownership status, next CTA, and teams.
3. **Align eligibility copy** across homepage, directory, footer, onboarding, and discoverability success.
4. **Add a Log in CTA** on unauthenticated settings.
5. **Surface the discovery checklist** after onboarding and from Team workspace empty state.
6. **Add help/support.**
7. **After owner-approved eligibility changes,** re-run the automatic spotlight test without redeploy, then anonymous public-profile QA.
8. **Later:** newest-or-rotating spotlight selection if the registry exceeds 12; saved tournaments; real team applications.

---

## 12. Tests not performed because they require account-owner approval

- Sign in as the real user
- Observe email-confirmed state, profile existence, completeness, game profile, discoverability, ownership case status
- Open the signed-in player dashboard, profile editor, verification UI, or team workspace
- Toggle discoverability or game visibility
- Upload/delete avatar
- Submit, withdraw, or preview ownership evidence
- Approve/reject verification
- Create, join, or leave a team
- Change profile visibility
- Open the real public profile, because it is not currently directory-discoverable and the handle was not used
- Any mutation of the real account
- Service-role inspection of `auth.users`, ownership cases, or evidence
- Cross-account IDOR attempts against the real profile
- Password reset / logout of the real session

---

## Method notes

- Skills used: architecture, security, supabase, nextjs, reverse-engineering, ui-ux, postgres-rls (read-only), playwright (anonymous production capture).
- Production anonymous HTTP + Playwright screenshots.
- Public RPC `search_player_directory` with the Esports anon key. Secrets were not printed.
- Local source and migrations were read. Dirty worktree was preserved.
- No commit, push, deploy, migration, or production write.

**Stop for review.**
