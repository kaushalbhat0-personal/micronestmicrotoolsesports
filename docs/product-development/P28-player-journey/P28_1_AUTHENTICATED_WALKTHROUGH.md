# P28.1 — Authorized Read-Only Player Walkthrough

**Date:** 2026-12-07  
**Mode:** Read-only. No profile, discoverability, verification, team, or account mutations. No logout. No commit, push, or deploy.  
**Production:** `https://micronestmicrotoolsesports.vercel.app`  
**Branch:** `feat/organiser-verification-discord`  
**HEAD:** `d95433094c862c2b6265bfde37f492fc571b082a`  
**Credentials:** stored in gitignored `.env.local`. Not copied into this report, screenshots, or Git.

Personal identifiers are omitted.

---

## 1. Login result

The designated **player** account did **not** authenticate.

| Check | Result |
|---|---|
| `/login` opened in a fresh Playwright context | Yes |
| Email / password fields filled | Yes |
| Auth token request | HTTP 400 |
| Auth error | `invalid_credentials` / `Invalid login credentials` |
| UI error | “Could not sign in. Check your credentials and try again.” |
| Email-confirmation UI | Not shown |
| Post-login destination | Remained on `/login` |
| `/workspace` after failed login | Redirected to `/login?next=/workspace` |
| Browser console | `Failed to load resource: the server responded with a status of 400` |
| Failed network request | `https://knniommcyyhbyiwljisk.supabase.co/auth/v1/token` → 400 |

A separate isolated login of the designated **organiser** account succeeded (HTTP 200, landed on `/workspace`). That session was **not** used for the player dashboard walkthrough, because this phase is the player account.

**Implication:** authenticated player profile state, dashboard landing, and owner-only settings could not be inspected. The player walkthrough stopped at the login gate.

---

## 2. Account-state booleans

These values are **unknown** for the designated player account, because login failed. Unauthenticated pages cannot prove owner-scoped profile facts.

| Fact | Result |
|---|---|
| Player profile exists | Unknown |
| Profile complete | Unknown |
| BGMI game profile exists | Unknown |
| IGN present | Unknown |
| Discoverability enabled | Unknown |
| Ownership verification state | Unknown |
| Public directory eligibility | **Not eligible / not returned** (anonymous directory is empty) |

Private evidence files were not opened.

---

## 3. Landing route

Player post-login landing was **not observed**.

Observed unauthenticated behaviour after the failed login:

- `/workspace` → `/login?next=/workspace`
- This matches the anonymous P28 audit.

The successful organiser login landed on `/workspace` and was closed without further player-dashboard inspection.

---

## 4. Dashboard route map

Authenticated player navigation was not available. Routes below were opened in the **failed-login** Playwright context, so they reflect signed-out protection, not the signed-in player experience.

| Surface | Route | Loads? | Signed-out protection | Notes |
|---|---|---|---|---|
| Workspace entry | `/workspace` | Redirects | Yes, login gate | Could not observe capability landing |
| Team workspace | `/workspace/teams` | Yes | Sign-in prompt | Unauthenticated shell |
| Organiser workspace | `/workspace/organizer` | Yes | Sign-in prompt | Unauthenticated shell |
| Profile settings | `/settings/profile` | Yes | Sign-in copy, no Log in CTA | Same UX gap as P28 |
| Onboarding | `/onboarding/profile` | Yes | Log in CTA | Signed-out copy |
| Analytics preference | `/settings/analytics` | Yes | Public preference page | Not a player dashboard |
| Team discovery | `/teams` | Yes | Public | Empty production directory from P28 |
| Team creation | `/teams/new` | Yes | Login CTA on page | Not submitted |
| Tournament discovery | `/tournaments` | Yes | Public | Empty from P28 |
| Competitive tools | `/tools` | Yes | Public | Functional public tools |
| Player discovery | `/players` | Yes | Public | Empty |
| Moderation | `/workspace/moderation` | Yes | Sign-in prompt | Not a player capability |
| Admin | `/workspace/admin` | Yes | Sign-in prompt for anonymous | Title “Overview”; admin gate remains |
| Help / support | — | Absent | — | No player help route |
| Logout | Header account menu | Not available signed out | — | Not clicked |

---

## 5. Capability matrix

Because player login failed, “Working?” for signed-in capabilities is **not re-verified in this phase**.

| Capability | Exists? | Working in this walkthrough? | Permission enforced? | UX issue |
|---|---|---|---|---|
| Player login | Yes | **No** — designated player credentials rejected | Auth | Invalid credentials; generic error is correct, but the designated player account cannot enter the product |
| Email confirmation step | No live UI | N/A | Autoconfirm policy | Failure was invalid credentials, not a confirm-email screen |
| Player dashboard / home | Team workspace is the coded landing | Not observed | Session gate works | Still unknown for this account |
| Profile settings | Yes | Signed-out gate only | Session gate | Missing Log in CTA |
| Discoverability view | Yes | Not observed | Owner session | — |
| Ownership status view | Yes | Not observed | Owner session | — |
| Public directory | Yes | Empty | Public RPC | Player not listed |
| Homepage spotlight | Yes | Empty | Same directory path | Player not featured |
| Teams / tournaments / tools | Yes | Public pages load | Public / session as designed | Join/apply still not a live player action |
| Logout | Yes when signed in | Not observed for player | Session | Not clicked |

---

## 6. Discoverability and ownership state

Unknown for the designated player account. Login is required to read the identity studio.

Public evidence only:

- Directory empty
- Spotlight empty

That proves the account is **not currently returned** by public discovery. It does **not** prove which C1A gate is missing.

---

## 7. Public directory result

Anonymous context:

- `/players` loaded.
- Empty state: “Nothing here yet”.
- No public player cards.
- The real player profile route was **not** opened, because the player is not publicly discoverable in the directory and the handle was not used.

Directory empty copy still says “discoverable players will appear here,” which omits the ownership gate already documented in P28.

---

## 8. Homepage spotlight result

Anonymous homepage:

- Empty spotlight: “Be the first player featured on FRAGIX.”
- No featured player card.
- `Cache-Control: private, no-cache, no-store, max-age=0, must-revalidate`
- `x-vercel-cache: MISS`

Path remains:

```
Homepage → HomePlayerSpotlight → searchDirectory → search_player_directory
```

The directory does not return the real player, so the player does not qualify for the spotlight. An eligible player would still appear on the next uncached homepage request without redeploy. The 12-player alphabetical limit remains a later-scale risk, not the current empty-state cause.

The account was not mutated to simulate eligibility.

---

## 9. Console and network errors

| Source | Observation |
|---|---|
| Player login | Token endpoint 400 `invalid_credentials` |
| Console | Failed resource load, status 400 |
| Other walkthrough pages | No additional player-session errors, because no player session existed |

---

## 10. Screenshots

Evidence folder: `docs/product-development/P28-player-journey/evidence/p28.1/`

| File | Content |
|---|---|
| `p28-1-dashboard-1440.png` | Post-failure sign-in page. Not an authenticated dashboard. No credentials visible. |
| `p28-1-nav-1440.png` | Signed-out header after failed login. |
| `p28-1-settings-redacted-1440.png` | Signed-out settings gate. |
| `p28-1-home-anon-1440.png` | Empty homepage spotlight. |
| `p28-1-players-anon-1440.png` | Empty public directory. |

No email, IGN, Player ID, avatar, or evidence imagery is present.

---

## 11. UX defects ranked

### Critical

1. **Designated player account cannot sign in.** Production rejected the supplied player credentials with `invalid_credentials`. The authenticated player journey cannot start.

### High

2. **P28 authenticated player questions remain unanswered.** Profile, completeness, discoverability, and ownership state are still unknown for the designated player account.
3. **Public discovery and spotlight remain empty.** The first player is still not visible.

### Medium

4. Unauthenticated `/settings/profile` still has no Log in CTA.
5. Directory empty copy still understates eligibility.
6. No player help/support route if login or onboarding fails.

### Low

7. Login error copy is generic, which is correct for enumeration safety, but it does not distinguish a wrong password from an unregistered account. That is expected security behaviour.

---

## 12. Actions deliberately not performed

- No retry with guessed passwords
- No password reset
- No signup of a replacement player account
- No use of the organiser session as a substitute player walkthrough
- No service-role lookup of whether the player email exists
- No profile, avatar, discoverability, ownership, team, or consent mutations
- No logout of any pre-existing browser session
- No private evidence inspection
- No public profile probe by guessed handle
- No commit, push, or deploy

---

## 13. Next required decision

The player walkthrough is blocked until one of these happens:

1. The owner confirms or corrects the designated player credentials, then this read-only walkthrough is rerun.
2. The owner confirms that the first real player is actually the other supplied account, and authorizes a read-only walkthrough of that session instead.

**Stop for review.**
