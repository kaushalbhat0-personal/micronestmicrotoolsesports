# P28.3 — Player Authentication Recovery & End-to-End Verification

**Date:** 2026-12-07  
**Mode:** Diagnosis and verification. No commit, push, or deploy.  
**Branch:** `feat/organiser-verification-discord`  
**HEAD:** `d95433094c862c2b6265bfde37f492fc571b082a`  
**Production:** `https://micronestmicrotoolsesports.vercel.app` (unchanged)  
**Local QA:** `http://localhost:3000`  
**Dirty tree:** P28.2 changes and unrelated dirty files were preserved.

Personal identifiers, credentials, tokens, cookies, and private evidence are omitted.

---

## 1. Verdict

**CONDITIONAL PASS**

Player authentication is recovered. The first stored player password was wrong. After the owner corrected the gitignored credential, the designated player account signed in successfully against the Esports project. The authenticated player walkthrough then completed read-only.

Local player home, profile editor, public discovery, spotlight avatar selection, evidence non-exposure, and player-only routing all verified. Dual-purpose and Super Admin live sessions were still unavailable. Production still serves the previous deploy.

---

## 2. Authentication diagnosis

Credentials were loaded from gitignored `.env.local`. They were not printed, copied into this report, or written into screenshots. `.env` does not hold the P28 test-account keys.

### First attempt

| Check | Result |
|---|---|
| Player email present and well-formed | Yes |
| Player password present | Yes |
| Stored credential formatting defects | No |
| Local/public Supabase URL project | Esports `knniommcyyhbyiwljisk` |
| Production homepage references the same project | Yes |
| LMS project used | No |
| Auth settings reachable | HTTP 200 |
| Email confirmation required for new signups | No. `mailer_autoconfirm` is true. |
| Player password grant | HTTP 400, `invalid_credentials` |
| Organiser password grant on the same project | HTTP 200. Account confirmed, not banned. |
| Local and production login forms | Generic credential error. Session not created. |

Classification of the first failure:

| Candidate cause | Finding |
|---|---|
| Invalid credentials | Confirmed on the first stored password. |
| Unconfirmed email | Not indicated. |
| Missing or inactive account | Unproven at that point. |
| Wrong Supabase project/configuration | Ruled out. |
| Application login/session defect | Not indicated. Organiser login succeeded through the same form and project. |

### Recovery

The owner confirmed the player password and asked for the gitignored value to be updated for future use. `.env.local` was updated. The Supabase account password was not changed.

| Check | Result |
|---|---|
| Retry password grant | HTTP 200 |
| Access token issued | Yes |
| Account confirmed | Yes |
| Account banned | No |
| Local login form | HTTP 200 against the Esports project |
| Post-login destination | `/workspace`, then `/workspace/player` |

The earlier `invalid_credentials` result was a stored-password mismatch, not an application login defect.

No replacement account was created. No Auth setting change was performed.

---

## 3. Player login result

**Player login succeeded** after the stored password correction.

The session is a player-only account:

| Fact | Result |
|---|---|
| Player profile exists | Yes |
| Profile complete | Yes |
| Avatar present | Yes |
| Discoverability enabled | Yes |
| BGMI game profile exists | Yes |
| IGN present | Yes |
| BGMI Player ID present | Yes |
| BGMI game visible | Yes |
| Ownership case | Approved |
| Organiser membership | None |
| Team membership | None |

---

## 4. Player walkthrough results

Isolated browser context. No save, update, delete, upload, approve, submit, join, or leave action was performed.

| Surface | Observation |
|---|---|
| Post-login destination | `/workspace` resolved to `/workspace/player`. |
| Player home | Completion, discoverability, BGMI identity, and ownership status are visible. Links exist for profile edit, public profile, teams, tournaments, and tools. |
| Player profile editor | Identity studio loaded. Identity, Game, Discovery, Trust, and Account sections are open. |
| Personal identity | Display name, bio, and country controls are present. |
| Avatar presentation | Square public portrait. Copy states the avatar is not BGMI ownership evidence. |
| BGMI game identity | Game section is present, including IGN. |
| BGMI Player ID | Player ID controls are present. The value is not recorded here. |
| Ownership verification status | Reviewed / approved. Approved owner view shows status copy and does not render an evidence image. |
| Player discovery settings | Discoverability controls are present and currently opted in. |
| Game visibility settings | Visibility controls are present. The BGMI game is visible. |
| Public profile preview | Live card preview is public-only and states that private Player ID and ownership evidence never appear there. Public profile link is available. |
| Team discovery | `/teams` loaded. Team workspace is reachable and empty of managed teams. |
| Tournament discovery | `/tournaments` loaded. |
| Competitive tools | `/tools` loaded. |
| Account settings | Handle and danger-zone controls are present. |
| Logout | Sign out is available in the account menu. It was not clicked. |
| Organiser activation | Player home offers “Activate organiser workspace”. Direct `/workspace/organizer` shows “No organiser profiles yet” and Create organiser. |

Responsive player-home and settings captures at 1440, 1024, 768, 390, and 360 recorded no horizontal overflow.

---

## 5. Public discovery and spotlight

Anonymous isolated context, local build:

| Surface | Result |
|---|---|
| Homepage spotlight | Features the currently eligible directory player. Uses the public avatar, not evidence. |
| Player directory | Returns the eligible public profile. |
| Public profile | Loads. Avatar and ownership-reviewed status are separate. |
| Avatar source | `public-avatars` only. |
| Evidence exposure | Public HTML does not contain `private-verification` or an evidence storage URL. |
| Anonymous header | Log in / Sign up. No player home. No organiser workspace. |

Avatar geometry after the narrow fix:

| Surface | Measured box | Square |
|---|---|---|
| Directory card | 56×56 | Yes |
| Public profile | 158×158 | Yes |
| Homepage spotlight | 368×368 | Yes |

The directory defect was reproducible before the fix: the same public avatar rendered at 56×230 because the flex card stretched the image. `PlayerAvatar` now keeps a square, self-aligned portrait.

The signed-in player’s public directory presence matches the authenticated discoverability, visibility, and approved ownership state.

---

## 6. Account routing matrix

| Account type | Expected destination | This phase |
|---|---|---|
| Player only | `/workspace/player` | Verified live. |
| Organiser only | `/workspace/organizer` | Verified live earlier in this phase. |
| Dual-purpose | `/workspace` chooser | Unit tests pass. No dual-purpose live session available. |
| Super Admin | Existing Control Center when no player/organiser identity | Unit tests pass. No Super Admin live session available. |
| Incomplete onboarding | `/onboarding/profile` | Unit tests pass. This player profile is already complete. |

Player-only live checks:

| Route / surface | Result |
|---|---|
| `/workspace` | `/workspace/player` |
| `/workspace/player` | Player home |
| `/workspace/teams` | Team workspace |
| `/workspace/organizer` | Empty activation state, not a managed organiser profile |
| Account menu | Player home, Team workspace, Profile settings, Sign out. Organiser workspace hidden. Control Center hidden. |
| `/workspace/admin` | Not allowed. Limited to platform super-admins. |
| `/workspace/moderation/bgmi-ownership` | Not allowed. Limited to platform super-admins. |
| `/onboarding/profile` | Complete-profile state |

Organiser-only live checks remain as previously recorded: organiser landing, hidden player/team nav, and redirected player/team routes.

---

## 7. Security observations

- No service-role client was used.
- No privileged Auth admin lookup was used.
- The account password in Supabase was not changed. Only the gitignored stored test credential was corrected.
- Public projection still exposes `avatar_url` and does not expose evidence paths.
- Public HTML does not include evidence storage URLs.
- Super Admin review remains behind `requireSuperAdmin()`. The player account cannot open the queue or Control Center.
- Player-only navigation does not expose organiser workspace or Control Center.
- Direct organiser workspace access for this player-only account is an empty activation page, not another organiser’s data.
- Credentials stayed in gitignored `.env.local`.

Approved owner settings currently show verification status without an inline evidence image. Super Admin full-size evidence review remains the authorized review path and was not opened in a Super Admin session.

---

## 8. Narrow fix made in this phase

P28.2 implementation was otherwise left unchanged.

Verified defect: public directory avatars were stretched by the card flex layout.

Files changed:

- `src/app/players/_components/player-avatar.tsx`
- `src/app/players/_components/player-card.tsx`
- `src/app/players/_components/components.test.tsx`

No storage, RLS, approval, or avatar/evidence field change was made.

---

## 9. Quality checks

| Command | Result |
|---|---|
| `npm run typecheck` | Exit 0 |
| `npm run lint` | Exit 0. 0 errors, 66 pre-existing warnings in unrelated docs scripts |
| `npm test` | 152 files, 1334 tests, all passed |
| `npm run build` | Exit 0. `/workspace/player` present |

Responsive QA at 1440, 1024, 768, 390, and 360 covered anonymous public pages and the signed-in player home/settings. No horizontal overflow was recorded.

Evidence folder: `docs/product-development/P28-player-journey/evidence/p28.3/`

| File | Content |
|---|---|
| `anon-home-*.png` | Anonymous homepage spotlight |
| `anon-players-*.png` | Directory card with square public avatar |
| `anon-profile-*.png` | Public profile with square avatar and separate ownership status |
| `player-home-*.png` | Signed-in player home |
| `player-settings-*.png` | Signed-in identity studio |
| `organiser-landing-1440.png` | Organiser-only landing workspace |
| `organiser-admin-denied-1440.png` | Organiser Control Center denial |
| `organiser-review-denied-1440.png` | Organiser ownership-review denial |
| `p28-3-notes.json` | Sanitized auth recovery notes |
| `p28-3-player-walkthrough.json` | Sanitized player walkthrough booleans |

Login screenshots were not saved.

---

## 10. Remaining blockers

1. Dual-purpose and Super Admin live sessions were not available.
2. Live Super Admin evidence review UI was not opened.
3. Production still serves the previous deploy. This phase did not deploy.
4. Approved owner settings show status only; they do not currently render the stored evidence image inline.

---

## 11. Actions not performed

- No commit, push, or deploy
- No database mutation, migration, or RLS change
- No service-role read or write
- No Supabase password reset
- No profile, avatar, evidence, approval, or discoverability mutation
- Unrelated dirty files were preserved
