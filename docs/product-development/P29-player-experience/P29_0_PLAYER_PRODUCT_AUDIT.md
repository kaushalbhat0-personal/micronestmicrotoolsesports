# P29.0 — FRAGIX Player Product Audit & Journey Assessment

**Date:** 2026-12-07  
**Mode:** Audit only. No source, schema, RLS, flag, account, commit, push, or deploy change.  
**Repository:** `kaushalbhat0-personal/micronestmicrotoolsesports`  
**Branch:** `feat/organiser-verification-discord`  
**HEAD / production SHA:** `d229155e351d983a22a9d75cbcb8627155d1e3aa`  
**Production:** `https://micronestmicrotoolsesports.vercel.app`  
**Stack observed:** Next.js 16.4.6, React 19.3.1, TypeScript, Tailwind v4, Supabase SSR.

Personal identifiers, credentials, tokens, cookies, and private evidence are omitted. Authorized test sessions were used read-only. No profile, image, team, registration, discoverability, or moderation mutation was performed.

This report separates **confirmed code**, **production observation**, and **unconfirmed live Auth/SMTP** behavior.

---

## 1. Executive summary

FRAGIX now has a working **player identity product** and a separate **organiser portal**. A competitive BGMI player can register, sign in, complete a profile, manage IGN / private Player ID / avatar, submit private ownership evidence, share a player card, create a team, and use three browser tools.

FRAGIX is **not yet a useful competitive network** for most players. On production today:

- `/players` is empty (`NOTHING HERE YET`).
- Homepage spotlight is the empty state.
- `/teams` has no public teams.
- `/tournaments` has no published listings.
- The authorized player account is complete and ownership-reviewed, but **not discoverable**. Its public handle URL currently 404s.
- There is no join/recruit flow, no native tournament registration, and no player notifications.

The identity loop works. Discovery, networking, and competition participation do not yet give a player a reason to return after the first profile setup.

**Audit verdict: CONDITIONAL.** Identity and portal separation are real. Player usefulness beyond self-serve profile management is incomplete.

---

## 2. Existing player product inventory

### Product architecture

| Surface | Route | Audience |
|---|---|---|
| Public marketing / discovery | `/`, `/players`, `/teams`, `/tournaments`, `/organizers`, `/tools`, `/news` | Anyone |
| Player sign-in | `/login` | Players |
| Organiser sign-in | `/login/organiser` | Tournament organisers |
| Player home | `/workspace/player` | Accounts with a player profile |
| Team workspace | `/workspace/teams*` | Player or team members |
| Organiser workspace | `/workspace/organizer*` | Organiser membership; not a player-nav item |
| Super Admin Control Center | `/workspace/admin*` | Super Admin only |
| Identity studio | `/settings/profile` | Signed-in owners |

Capabilities come from `player_profiles`, organiser membership, and team membership. Signup intent is routing only (`src/features/account-identity/domain/capabilities.ts`, `src/features/account-identity/server/resolve-capabilities.ts`). Dual-purpose switching is intentionally unsupported.

### Feature flags / launch switches (source constants)

| Switch | Value | Player effect |
|---|---|---|
| `PUBLIC_ORG_BRAND_DISCOVERY_ENABLED` | `false` (`src/config/launch.ts`) | Org/brand discovery hidden |
| `WORKSPACE_WRITES_ENABLED` | `true` (`src/features/teams/domain/workspace.ts`) | Team create/settings/roster writes available |
| `TOURNAMENT_WRITES_ENABLED` | `false` | Legacy unmoderated tournament writer off |
| `TOURNAMENT_MODERATED_PUBLISHING_ENABLED` | `true` | Organiser/moderation path, not a player write |
| `ORGANIZER_WRITES_ENABLED` | `false` | Organiser profile writes gated |
| `ORGANIZER_SELF_CREATE_ENABLED` | `true` | Organiser create path remains |
| `ORGANIZER_VERIFICATION_ENABLED` | `true` | Organiser verification, separate from player ownership |
| `MODERATION_WRITES_ENABLED` | `false` | Report writes gated |

Player profile writes are **not** behind a player write flag.

### What a player can actually do today

Confirmed in code and, where noted, on production:

1. Browse marketing, directories, organisers, tools, news.
2. Create an email/password account and receive an immediate session if Auth returns one.
3. Sign in at `/login` and land on `/workspace/player`.
4. Complete or resume player onboarding.
5. Edit display name, bio, country, IGN, role, region, modes, private Player ID, avatar, handle.
6. Toggle discoverability and per-game visibility.
7. Preview, copy, and export a player card PNG.
8. Submit / withdraw private BGMI ownership evidence and see review status.
9. Open team workspace, create a team, and (if captain/owner) add existing FRAGIX players.
10. Browse tournaments and, when a listing exists, leave FRAGIX through an organiser HTTPS URL.
11. Use Prize Pool Splitter, Roster & Slot Builder, and Tie-Break simulator.
12. Sign out.
13. Delete the **player profile** (not the login account).

A player cannot today: finish password recovery, confirm email as a product flow, join a team, apply to a recruiting team, natively register for a tournament, pay, see brackets/scores, or receive notifications.

---

## 3. Complete player journey map

```text
Marketing CTA
  -> /signup?intent=player
  -> immediate Auth session
  -> /onboarding/profile
  -> /settings/profile studio
  -> /workspace/player
       |-- identity / discovery / ownership
       |-- /workspace/teams  (empty for the test player)
       |-- /teams, /tournaments, /tools
  -> POST /logout -> /
```

### A. First visit and registration

| Step | Route / objects | Status | Evidence |
|---|---|---|---|
| Public player entry | `/`, hero, pathways, footer | VERIFIED | Production homepage shows `Join FRAGIX as a player` → `/signup?intent=player` |
| Header Sign up | `/signup` intent picker | VERIFIED | `/signup` is a two-step picker, not player-locked |
| Player signup form | `/signup?intent=player`, `signup-form.tsx` | VERIFIED UI; live create not re-run | Form loads. Signup was not submitted in this audit. |
| Email confirmation | none | NOT APPLICABLE / absent by design | `signup-form.tsx` requires immediate session. Local `supabase/config.toml` has confirmations off. Hosted Auth settings not re-probed. |
| Player login | `/login`, `login-form.tsx` | VERIFIED | Production player login landed `/workspace/player` |
| Organiser login isolation | `/login/organiser` | VERIFIED | Organiser login landed `/workspace/organizer` |
| Logout | `POST /logout` | VERIFIED in code | Header form posts to `/logout` (`src/app/logout/route.ts`) |
| Forgot password request | `/forgot-password` | PARTIAL | Request form loads. SMTP delivery not tested. |
| Set new password | no route | MISSING | `/reset-password` and `/update-password` 404. No `updateUser` password UI. Recovery redirect is `/settings/profile`. |
| Unauthenticated onboarding | `/onboarding/profile` | VERIFIED | Sign-in prompt |
| Signed-in onboarding for complete player | `/onboarding/profile` | VERIFIED | “You are ready to compete” plus settings / create team / discover players |
| Initial dashboard | `/workspace/player` | VERIFIED | Status cards + continue links |

Signup validation is client-side display name / email / password, with Supabase Auth as the server authority. Intent is never stored as a privilege.

### B. Player identity

Studio: `/settings/profile` (`page.tsx` + `_components/*` + `actions.ts`).

| Capability | Path | Status | Evidence |
|---|---|---|---|
| Profile details | `updateProfileDetailsAction` → owner UPDATE `player_profiles` | VERIFIED path; live save not exercised | Production studio showed display name, bio, country |
| Avatar | `uploadAvatarAction` / `removeAvatarAction` → `public-avatars` | VERIFIED path; upload not exercised | Studio copy: public portrait, not evidence |
| IGN / role / region / modes | `updateGameDetailsAction` → `player_game_profiles` | VERIFIED path | Player home showed saved IGN |
| Private BGMI Player ID | `updateBgmiPlayerIdAction` | VERIFIED path | Studio heading `BGMI PLAYER ID (private)` |
| Discoverability | `setDiscoverabilityAction` → `set_player_discoverability` | VERIFIED UI; mutation not exercised | Player home: `Not discoverable` |
| Per-game visibility | `setGameVisibilityAction` | VERIFIED UI | Studio heading `GAME VISIBILITY` |
| Handle change | `updateHandleAction` → `update_player_handle` | VERIFIED UI | 30-day cooldown in SQL |
| Live preview / PNG / copy URL | `LiveCardPreview` | VERIFIED UI | Studio `LIVE PLAYER CARD` |
| Ownership draft/upload/submit/withdraw | ownership actions → private bucket + RPCs | VERIFIED path; no new submission | Player home: `Ownership evidence reviewed` |
| Public ownership badge | `get_player_bgmi_ownership_public_status` | BLOCKED on production for this handle | Handle URL 404s while consent is off |
| Completeness | D-G1-08: handle + display name + avatar or bio + ≥1 game profile | VERIFIED | Player home `Complete` |

Discoverability enable is blocked in UI until complete (`discoverability-section.tsx`). Directory search additionally requires approved matching ownership (`20261128000006_fragix_c1a_registry_ownership_eligibility.sql`). Handle lookup requires discoverability + completeness, **not** ownership (`get_player_by_handle` in `20261128000001_p15_m2b1_discoverability_completeness.sql`).

### C. Player discovery

| Capability | Status | Evidence |
|---|---|---|
| Directory page + filters | VERIFIED UI / RPC path | `/players` loads search, game, region, role |
| Production directory results | empty | “NOTHING HERE YET” |
| Public profile | VERIFIED fail-closed | `/players/divinedeath170` → HTTP 404, same as unknown handle |
| Completeness gate | VERIFIED in SQL + UI | Completeness helper + public RPCs |
| Discovery eligibility | VERIFIED policy; currently unmet in live results | Needs complete + consent + approved matching ownership |
| Homepage spotlight | VERIFIED empty state | “BE THE FIRST PLAYER FEATURED ON FRAGIX.” Uses `searchDirectory`, same registry gate |

P28 production smoke earlier today showed one discoverable player and a featured spotlight. This P29 walk observed that same signed-in player as **not discoverable**, with empty directory and spotlight. This audit did not change consent. Current production discovery is empty.

### D–G summary

Teams, tournaments, tools, and dashboard are assessed in sections 5–7.

---

## 4. Feature status matrix with evidence

Classifications: VERIFIED, PARTIAL, UI ONLY, BLOCKED, MISSING, NOT APPLICABLE.

### Identity and account

| Feature | Class | Routes / objects | Evidence |
|---|---|---|---|
| Marketing player CTAs | VERIFIED | `/`, `arena-hero.tsx`, `site-footer.tsx` | Production homepage |
| Player signup | VERIFIED UI; create path confirmed in code | `/signup?intent=player`, `auth.signUp` | Live account creation not repeated |
| Email confirmation UX | NOT APPLICABLE | frictionless policy | No check-inbox screen |
| Player login | VERIFIED | `/login` → `/workspace/player` | Production session |
| Logout | VERIFIED | `/logout` | Code + header form |
| Password recovery complete | PARTIAL | `/forgot-password`, `/auth/callback` | Request exists; set-password page missing |
| OAuth | MISSING | none | Email/password only |
| Onboarding | VERIFIED | `/onboarding/profile`, `create_player_profile` | Complete-state screen on production |
| Player home | VERIFIED | `/workspace/player` | Production 1440 and 390 |
| Identity studio | VERIFIED UI | `/settings/profile` | Production studio sections present |
| Avatar upload | VERIFIED path | `public-avatars` | Not re-uploaded |
| Private Player ID | VERIFIED path | `game_user_id` | Studio + privacy tests |
| Ownership review lifecycle | VERIFIED path | cases/evidence RPCs, Super Admin queue | Status visible; no new submit |
| Discoverability toggle | VERIFIED UI | `set_player_discoverability` | Not toggled |
| Public profile when consented | BLOCKED on current production account | `/players/[handle]` | Current handle 404s |
| Directory search | VERIFIED empty | `search_player_directory` | Empty production results |
| Spotlight | VERIFIED empty | `home-player-spotlight.tsx` | Empty production hero |
| Whole-account deletion | MISSING | none | Profile delete only |
| Player notifications | MISSING | `/notifications` 404 | No inbox |

### Teams

| Feature | Class | Routes / objects | Evidence |
|---|---|---|---|
| Team directory | VERIFIED empty | `/teams`, `search_teams` | “NO TEAMS FOUND” |
| Public team profile | BLOCKED | `/teams/[slug]` | No public slug available |
| Create team form | VERIFIED UI / RPC path | `/teams/new`, `create_team` | Form loaded; submit not clicked |
| Team workspace empty state | VERIFIED | `/workspace/teams` | “No teams yet” + Create a team |
| Roster view / add | PARTIAL | `list_team_roster_public`, `add_team_roster_member` | Code path exists; test player has no team |
| Remove / leave / appoint / transfer | MISSING | no RPCs | Workspace comments + security tests |
| Recruitment apply | UI ONLY leftover; not live | `application-form.tsx` | Disabled form, tests only, About page “Planned” |
| Join team | MISSING | none | No player self-join |
| Public roster names | NOT APPLICABLE / private by design | `team-profile-sections.tsx` | Member names stay private |

### Tournaments

| Feature | Class | Routes / objects | Evidence |
|---|---|---|---|
| Tournament directory | VERIFIED empty | `/tournaments`, `search_tournaments` | “NO TOURNAMENTS LISTED YET” |
| Tournament detail | BLOCKED | `/tournaments/[slug]` | No published slug to open |
| Eligibility display | VERIFIED in code | `tournament-detail.tsx` | Display-only; no player eligibility engine |
| External registration handoff | VERIFIED in code | HTTPS URL + `isRegistrationOpen` | Not live-tested; no listing |
| Native registration | MISSING | reserved `micronest` never rendered | `registration.ts` |
| Payments | NOT APPLICABLE | none | Fee is listing metadata |
| Brackets / official scoring | NOT APPLICABLE | none | Simulator is not tournament ops |
| In-product tournament reports | MISSING / disabled | `MODERATION_WRITES_ENABLED=false` | Detail copy says report is unavailable |

### Tools and dashboard

| Feature | Class | Evidence |
|---|---|---|
| `/tools` catalogue | VERIFIED | Three available tools |
| Prize Pool Splitter | VERIFIED | Production calculate: ₹1,00,000 → 50/30/20 = ₹50,000 / ₹30,000 / ₹20,000 |
| Roster & Slot Builder | VERIFIED client tool; PARTIAL vs live roster | Runner loads; no FRAGIX roster import |
| Tie-Break simulator | VERIFIED runner load | Production page loads; calculate not re-run |
| Player dashboard | VERIFIED | Status + next links |
| Activity feed | MISSING | No player activity route |
| Dual portal switcher | NOT APPLICABLE | Intentionally unsupported |

### Mutation note

Create team, save settings, add roster member, submit ownership, and toggle discoverability were **not** executed against production accounts. Their classifications rest on wired server actions / RPCs, existing unit tests, and read-only production UI. Workflows that require mutation remain un-revalidated live in this audit.

---

## 5. Dashboard and responsive UX assessment

Route: `/workspace/player` (`src/app/workspace/player/page.tsx`).

### Information hierarchy

Strong for identity status:

1. Display name and handle.
2. Four status cards: completion, discoverability, BGMI IGN, ownership review.
3. Continue actions.

Weak for competitive next steps. After a complete profile, the dashboard still does not answer:

- Am I findable right now, and why not?
- Which team am I on?
- Which tournament can I enter this week?
- Did a captain add me, or did ownership review change?

On the test account, “Review discovery settings” is the only discovery-specific CTA. That is correct for the current consent state, but the empty public network is not explained.

### Useful actions

Present: edit profile, discovery settings or public profile, team workspace, discover teams, discover tournaments, tools.

Missing: inbox, invites, “your tournaments”, roster invites, ownership resubmit shortcut when rejected.

### Empty states

Honest. Team workspace says the player owns or manages no teams. Directories say nothing is listed. The product does not invent players or events.

### Navigation

Player menu on production: **Player home, Team workspace, Profile settings, Sign out**. Organiser workspace is absent. Organiser-only menu: **Organiser workspace, Account, Sign out**. `/workspace` redirected the player to `/workspace/player`.

`/workspace/player` signed out is a prompt, not a redirect. `/workspace` signed out redirects to login. That inconsistency is minor.

### Mobile

At 390px, player home stacks status cards and continue buttons in a single column. Header collapses to Menu. Controls remain large enough for touch. The analytics banner occupies the lower viewport after scroll; it does not block the first status cards.

### Does the dashboard help a player decide what to do next?

**Partially.** It helps finish identity and discovery consent. It does not yet help a player find teammates or competitions, because those public surfaces are empty and joining/registration workflows are missing.

---

## 6. Team and tournament workflow assessment

### Teams

Confirmed flow:

```text
/teams -> search_teams -> public cards
/teams/new -> TeamForm -> createTeamAction -> create_team
/workspace/teams -> listManagedTeams
/workspace/teams/[id]/roster -> list_team_roster_public
captain add -> search_fragix_players_for_roster + add_team_roster_member
```

Production player: no team, create form available, directory empty.

Player with no team can create a team. A player cannot join an existing team. A captain can add another FRAGIX account unilaterally. The added player has no invite/accept step and no notification. Public team pages show recruiting yes/no and member count only.

Create-team hard gates live in `create_team`: authenticated, active `app_users`, `email_confirmed_at`. UI also soft-gates incomplete profiles. Frictionless signup is documented as autoconfirming; hosted Auth confirmation policy was not re-probed.

### Tournaments

Confirmed flow:

```text
/tournaments -> search_tournaments (published only)
/tournaments/[slug] -> get_tournament_by_slug
registration CTA -> organiser HTTPS URL, new tab, no FRAGIX payment
```

Production directory is empty, so detail, schedule, eligibility, and handoff could not be opened live. Code still implements those fields. Native registration, payments, brackets, and official scoring are absent by design.

`TOURNAMENT_WRITES_ENABLED=false` does not block public reads of already-published listings. Empty production results are a content/publish state, not a missing directory page.

---

## 7. Competitive tools inventory

Registry: `src/features/tools/catalog.ts`. Runners: `src/app/tools/[slug]/page.tsx`. No DB, no entitlements, no persistence.

| Tool | Purpose | User | Inputs / outputs | Persistence | Functionality | Limitations | Mobile |
|---|---|---|---|---|---|---|---|
| Prize Pool Splitter `/tools/prize-pool-splitter` | Split a pool into position payouts | Organisers, managers, public visitors | Total + fixed/% rows → minor-unit payouts, remainder, copyable summary, PNG | Browser session only | VERIFIED on production calculate | Not payment/escrow | Stacked rows, 44px actions |
| Roster & Slot Builder `/tools/roster-slot-builder` | Plan BGMI starters/subs | Managers, coaches, organisers | Names/IDs/roles/slots → completeness and issues | Browser session only | Runner loads; engine is local | Not connected to `/workspace/teams` roster; BGMI only | Same responsive pattern; not re-measured on device |
| Tie-Break & Qualification Simulator `/tools/tiebreak-qualifier` | Rank teams and test cutoff | Organisers, teams | Criteria/weights/scores → standings, ties, qualified/out/contested | Browser session + in-page snapshots | Runner loads | Not official results; dense tables may be tight on small screens |

These tools are useful planning aids. They do not store a player’s competitive history.

---

## 8. Security findings

No policies were changed. Findings are from new-platform migrations and application gates. Live hosted apply was not re-queried with privileged SQL.

### Critical

None confirmed. No unauthenticated source path to private evidence, `game_user_id`, emails, or Super Admin mutations was found.

### High

1. **H1. Tournament PostgREST writes can bypass confirmed-organiser RPC gates.**  
   `create_tournament_draft` checks confirmed organiser trust. Base table grants/policies from `20261112000006_p9_tournament_link.sql` still allow member insert/update. Publish still needs Super Admin. Player impact: moderation queue abuse, not public draft leakage.

2. **H2. Roster search enumerates private player identity.**  
   `search_fragix_players_for_roster` returns `user_id`, handle, display name for any active profile, including non-discoverable players. LIKE wildcards are not escaped. `20261129000001_p22_team_roster_member_rpcs.sql`.

3. **H3. Ownership rate limit is application-path only.**  
   `assert_bgmi_ownership_rate_limit` accepts caller `p_limit` / window and is not enforced inside submit/withdraw RPCs. Direct PostgREST can skip or inflate the limit.

4. **H4. Public avatars are world-readable.**  
   `public-avatars` public read plus H2 `user_id` exposure can reveal portraits of non-discoverable players.

### Medium

1. Handle lookup is ownership-ungated by product split, but still requires consent. Guessable handles expose the frozen public projection.
2. `avatar_path` CHECK is UUID-shaped, not bound to `auth.uid()`. App writer canonicalizes; PostgREST is weaker.
3. Direct profile INSERT can set `is_discoverable=true`; public RPCs still hide incomplete/unapproved rows.
4. Captain add-to-roster is unilateral. No player consent.
5. Portal isolation is navigation-first. A player with no organiser membership who opens `/workspace/organizer` sees the empty create-organiser state. Production player session did this. Data still depends on membership for organiser dashboards.
6. Super Admin layout is a passthrough; pages call `gateAdminPage` / `requireSuperAdmin`. Player `/workspace/admin` showed **Not allowed**.
7. Public directory RPCs clamp page size, but there is no request-rate limiter.
8. `/workspace/moderation` signed-in shell is visible to any signed-in user; operational queues remain Super Admin.

### Low

- Evidence bucket still allows PDF at storage policy; app Zod is images-only.
- Several definers use `search_path = public` rather than `''`.
- Handle availability has no request throttle.
- Local Auth confirmations are disabled; hosted Auth not re-probed.
- Analytics ingest is rate-limited server-side.

### Positive controls

- Public player reads are RPC-masked, frozen 12 columns, no `game_user_id`.
- Evidence stays in `private-verification`; owner/admin signed URLs are short-lived.
- Team client DML is revoked; mutations are RPCs.
- Capabilities are server-derived. Open redirects are allowlisted in `safeNextPath`.
- Super Admin metrics are denied to the player account.

---

## 9. Critical gaps

These prevent FRAGIX from being useful to competitive BGMI players after signup:

1. **Public player discovery is empty.** A player cannot find other players today.
2. **Shareable profile depends on consent.** The reviewed test player’s handle 404s while undiscoverable. The studio can still offer a public URL that currently fails closed.
3. **No team join / invite / apply path.** Networking stops at “create your own team.”
4. **No published tournaments on production.** Players cannot inspect or register for a competition.
5. **Password recovery cannot be completed** inside the product.
6. **No player inbox.** Roster adds, ownership decisions, and future invites have nowhere to land.
7. **Captain-only roster add without consent** is the only membership write, and it is a security/consent gap.

Important usability gaps:

- Dashboard does not explain the empty competitive network.
- Header Sign up is not player-intent specific.
- Roster builder is disconnected from live team rosters.
- Tools are organiser/manager oriented more than daily player practice.
- `/workspace/player` signed-out prompt vs `/workspace` redirect inconsistency.

---

## 10. Prioritized product backlog

Priority is player value first, then security, feasibility, operating cost, and dependencies. Competing-platform features are not recommended unless they close a FRAGIX gap.

### P0 — make the existing player loop complete and safe

1. Password recovery: set-new-password page after `/auth/callback`.
2. Discovery honesty: dashboard and studio should say whether the public URL currently resolves, and why directory/spotlight are empty.
3. Harden roster search: discoverable or exact-handle only; escape LIKE; stop returning extra identifiers if not required.
4. Bind avatar path updates to the owner uid at SQL/storage boundary.
5. Enforce ownership rate limits inside DEFINER RPCs; ignore caller-supplied limits.
6. Redirect player-only accounts away from organiser create UX, without adding a dual switcher.

### P1 — give players a reason to return

1. Team invite / accept / leave / remove, with player consent.
2. Recruiting discovery: filter public recruiting teams; authenticated apply/accept.
3. Player inbox for roster invite, ownership decision, and later tournament status.
4. Captain/owner roster remove and leave-team.
5. Tournament listing operations: get at least one real published listing so discovery and external handoff can be used.

### P2 — competitive usefulness, still inside current scope

1. Connect Roster & Slot Builder to the signed-in player’s live roster as a planning import, not an official entry.
2. Tournament detail “save / share” and calendar add, still with external registration.
3. Ownership status next-action on player home when rejected or mismatched.
4. Optional native registration **only after** team consent membership exists. Do not start with payments.

### Not recommended now

- Unified workspace switcher.
- Dual-purpose account requirement.
- Payments, escrow, brackets, live scoring.
- Organisation and brand portals.
- Invented directory rows or fake tournaments.

---

## 11. Recommended P29 implementation sequence

1. **P29.1 Account recovery and session closure.** Set-new-password UI, expired-link handling, no Auth policy widening.
2. **P29.2 Discovery honesty and profile-link state.** Dashboard/studio copy and CTA when consent is off or public URL 404s. No silent discoverability mutation.
3. **P29.3 Player data-boundary hardening.** Roster search privacy, avatar path binding, RPC-enforced ownership rate limits.
4. **P29.4 Team membership consent.** Invite/accept/leave/remove. Keep public roster private.
5. **P29.5 Player inbox.** Ownership and team events only. No marketing feed.
6. **P29.6 Tournament participation readiness.** External handoff QA against real published listings; native registration remains a later scoped phase.
7. **P29.7 Tools-to-roster planning import.** Optional, after live rosters exist.

Do not start native registration, payments, or dual-portal switching in P29.

---

## 12. Explicit out-of-scope items

- Unified player/organiser switcher or dual-purpose requirement.
- Native tournament registration, payments, brackets, official scoring.
- Organisation and brand public discovery (`PUBLIC_ORG_BRAND_DISCOVERY_ENABLED=false`).
- OAuth / social login, unless recovery work later proves it necessary.
- Whole-account Auth deletion.
- Mini games.
- Changing RLS, flags, or production accounts in this audit.
- Commit, push, or deploy.

---

## 13. Final audit verdict

**CONDITIONAL**

FRAGIX P28 successfully shipped separate player and organiser portals. The player identity studio, ownership review loop, player home, team create path, public directories, and three tools are real.

The current player product is a **self-serve identity system with empty discovery and no join/compete loop**. A competitive BGMI player can build a profile and leave. They cannot yet find teammates, join a team, or enter a listed tournament on production.

P29 should finish account recovery, make discovery state honest, close player-privacy gaps, and add consented team membership before any larger competition system.

Stop. Awaiting review. No implementation in this phase.
