# Organiser Dashboard Spec (P27 design — not implemented)

## 1. Current workspace (verified)

Existing routes under American spelling path `/workspace/organizer`:

| Route | Today |
|---|---|
| `/workspace/organizer` | List managed organisers; writes disabled banner |
| `/workspace/organizer/tournaments?organizer=` | Managed tournament list |
| `/workspace/organizer/tournaments/new` | Draft form (gated) |
| `/workspace/organizer/tournaments/[id]/edit` | Edit form (gated) |

Missing entirely: registrations inbox, insights, organiser profile editor persistence, settings, pending-task overview.

## 2. Recommended route map

Keep `/workspace/organizer` as the workspace root (avoid breaking P22/P23 links). British copy “Organiser” in UI; path remains `organizer`.

```
/workspace/organizer                         Overview
/workspace/organizer/tournaments             All tournaments
/workspace/organizer/tournaments/new         Create
/workspace/organizer/tournaments/[id]        Tournament ops hub
/workspace/organizer/tournaments/[id]/edit  Edit (draft/unpublished only)
/workspace/organizer/tournaments/[id]/registrations
/workspace/organizer/registrations           Cross-tournament inbox
/workspace/organizer/registrations/[applicationId]
/workspace/organizer/insights                Consent-limited metrics
/workspace/organizer/profile                 Public identity editor
/workspace/organizer/settings                Preferences (members later)
```

Public (unchanged conventions):

```
/tournaments
/tournaments/[slug]          Public competition page + native Register CTA
/organizers
/organizers/[slug]
```

## 3. Section wireframes (text)

### Overview

**One job:** show actionable organiser work.  
Hierarchy: Organiser switcher → KPI strip (drafts, open regs, pending apps) → task list → recent activity.  
Empty: CTA “Create your first tournament” + link to directory.  
No fake stats.

### Tournaments

Table/list: title, game, lifecycle, dates, registration window, pending count.  
Actions: Create, Edit (when allowed), Submit, Unpublish, Preview public page, Copy share link.  
Create flow: multi-step form (identity → schedule → registration config → rules → review). Mobile-first single column.

### Registrations

Filters: tournament, status (`submitted|approved|rejected|withdrawn`).  
Row: applicant (player or team), submitted_at, status.  
Detail: allowed identity fields, roster snapshot, decision actions (Approve/Reject + reason).  
Clear empty/loading/error/success states; confirm destructive rejects.

### Insights

Only P26-consent-backed aggregates: page views, CTA starts, successful submits, share clicks.  
Disclaimer: consent-limited; share click ≠ completed share; submit ≠ approval.  
No raw event browser for organisers.

### Profile

Name, description, region, type, games, website, socials.  
Trust state read-only. Logo deferred until media contract approved.

### Settings

Notification preferences (future), default timezone, copy of membership role.  
Member/role management: **out of v1** unless owner invite workflow is approved (currently NOT IMPLEMENTED).

## 4. Public tournament page hierarchy

1. Competition hero: game + title + status badge (no fake traction).  
2. Schedule / format / region / fee / prize (honest empties).  
3. Eligibility & rules.  
4. Slots & registration window (when capacity exists).  
5. Primary CTA: Register on FRAGIX (auth-aware).  
6. Share actions: Copy link, WhatsApp prefilled text with official URL only.  
7. Organiser card.  
8. Trust note (no endorsement claim).

## 5. Permissions (workspace)

| Role | Overview | Create/edit drafts | Submit | Unpublish | Review registrations | Profile edit | Members |
|---|---|---|---|---|---|---|---|
| owner | yes | yes | yes | yes | yes | yes | future only |
| admin | yes | yes | yes | yes | yes | yes | no |
| editor | yes | yes | yes | no* | read-only proposed | no | no |

\*Align unpublish with existing domain: owner/admin (+ moderator). Confirm editor policy before coding.

Server authorization: derive organiser from membership via session; never trust body `organizerId` alone (mirror `requireOrganizationContext` pattern → `requireOrganizerContext(organizerId|slug)`).

## 6. Component architecture (reuse)

- Feature: `src/features/organizers/` (workspace shell, profile)  
- Feature: `src/features/tournaments/` (public + managed tournament)  
- Feature (new): `src/features/tournament-registration/`  
- UI primitives: existing `src/components/ui/`  
- Arena tokens via Tailwind/`globals.css`  
- Analytics: `PageViewTracker` + `track()` from product-analytics  

App routes stay orchestration-only.
