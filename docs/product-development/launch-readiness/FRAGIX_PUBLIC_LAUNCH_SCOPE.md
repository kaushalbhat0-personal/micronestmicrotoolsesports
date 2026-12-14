# FRAGIX Public Launch Scope

**Date:** 2026-11-30  
**Companion:** `FRAGIX_LAUNCH_READINESS_AUDIT.md`  
**Positioning for initial traction:** Credible BGMI-first network for **players** and **organiser identities** — not yet a full tournament ops platform.

---

## 1. Visible at launch (public)

### Always visible

| Surface | Purpose |
|---|---|
| `/` Home | Brand, player + organiser pathways (after CTA honesty cleanup) |
| `/about` | Trust / independence / BGMI disclaimer |
| `/signup`, `/login` | Account creation / session |
| `/players`, `/players/[handle]` | Player discovery + public cards |
| `/teams`, `/teams/[slug]` | Team discovery + public profiles |
| `/organizers`, `/organizers/[slug]` | Organiser discovery |
| `/tournaments`, `/tournaments/[slug]` | Tournament discovery + **external** registration handoff |
| `/tools` + 3 runners | Prize Pool Splitter, Roster & Slot Builder, Tie-Break Qualifier |
| `/campaigns/bgmi-season` | Player card acquisition |
| `/settings/profile`, `/settings/analytics` | Identity studio + consent |
| `/onboarding/profile`, `/onboarding/organiser` | Persona onboarding |

### Visible when signed in

| Surface | Purpose |
|---|---|
| `/workspace/teams*` | Create/manage team, add roster members (limited) |
| `/workspace/organizer` | Organiser overview / multi-selector |
| Account menu links to workspaces + profile |

### Keep gated (not for public consumers)

| Surface | Audience |
|---|---|
| `/workspace/admin*` | Platform super-admin only |
| `/workspace/moderation/bgmi-ownership` | Super-admin ownership review |

---

## 2. Hidden or de-emphasized at launch

| Surface | Reason | Safe hide method |
|---|---|---|
| `/news`, `/news/[slug]` | No CMS backend | Remove from header/footer primary nav; optional deferred landing |
| `/workspace/articles*` | No publish path | Leave unlinked; signed-in URL may  still exist but not marketed |
| `/workspace/organizer/tournaments*` | Writes disabled | Already “forthcoming” in nav; block deep marketing; optional redirect to overview |
| `/workspace/moderation` (non-ownership) | Inert shells for any authed user | Super-admin gate or unlink |
| `/organizations*`, `/brands*` | Launch exclusion | Already deferred via `PUBLIC_ORG_BRAND_DISCOVERY_ENABLED=false` |
| Discord / social community CTAs | No verified destination | Keep omitted |
| Team “Apply” CTAs | Persistence missing | Hide control |
| Native registration inbox | Does not exist | Do not surface |

---

## 3. Deferred capabilities (post-traction)

- Organisation & brand discovery  
- Native tournament registration (submit / decide / withdraw)  
- Tournament draft persistence + moderated publish  
- Advanced roster ops (remove, captain, ownership transfer)  
- Team applications marketplace  
- Editorial CMS / news publishing  
- Community Discord bridge  
- Sponsor marketplace / social feed  
- Broad SEO indexing of directories (currently mostly noindex)

---

## 4. Intended public user journeys (honest)

### Player (supported now)

1. Land on FRAGIX → understand BGMI-first network.  
2. Sign up (player intent) → create profile.  
3. Optionally complete BGMI ownership review path for directory eligibility.  
4. Become discoverable when gates satisfied.  
5. Share player card (PNG / URL).  
6. Browse tournaments; register **off-platform** via external URL when provided.  
7. Browse / create / join teams within current roster limits.  
8. Use planning tools.

### Organiser (supported now — identity only)

1. Land on FRAGIX → organiser pathway.  
2. Sign up (organiser intent) → create organiser via P27.1.  
3. Access membership-scoped workspace.  
4. Keep public organiser profile discoverable.  
5. **Not yet:** persist tournament drafts, publish listings, or native registrations.

### Organiser (future — after P27.2+ write enablement)

5. Create tournament draft with external registration URL.  
6. Submit for moderated publish.  
7. Share FRAGIX tournament URL.  
8. Collect participants via external form until native registration ships.

---

## 5. Messaging constraints (must match product)

**Allowed claims**

- Create a competitive player identity and share a card.  
- Discover players, teams, organisers, and tournaments on FRAGIX.  
- Create an organiser workspace and become its owner.  
- Use free planning tools for prize pools, rosters, and tie-breaks.  
- Tournament listings are self-declared; FRAGIX does not host brackets or escrow.

**Forbidden claims until writes/publish are live**

- “Host a tournament on FRAGIX” as an available action.  
- “Publish your competition today.”  
- “Register for tournaments inside FRAGIX” (native).  
- “Apply to teams” as a working product action.  
- Org/brand discovery, Discord community, or live newsroom unless shipped.

---

## 6. Interim registration policy

**Confirmed:** Tournament participation handoff is **external HTTPS registration URLs only**.

This remains the approved interim until native registration schema/RLS/UX (P27.3+) exists. Public tournament pages must continue to label external handoff clearly.

---

## 7. Success definition for “public launch”

Launch is successful when:

1. New players can complete signup → profile → share card without dead ends.  
2. New organisers can complete signup → organiser create → workspace without being promised publish.  
3. Primary nav contains only surfaces that deliver or honestly defer.  
4. No security regressions to P26/P27.1 controls.  
5. Empty states (tournaments/players/news) do not look like broken product.
