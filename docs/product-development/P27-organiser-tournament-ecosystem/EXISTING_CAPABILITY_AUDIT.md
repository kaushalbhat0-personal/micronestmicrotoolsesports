# Existing Capability Audit — Organiser & Tournament

Status key: **IMPLEMENTED AND VERIFIED** | **IMPLEMENTED BUT INCOMPLETE** | **UI ONLY** | **BACKEND ONLY** | **NOT IMPLEMENTED** | **BLOCKED**

Evidence is from runtime code under `src/` and linked production schema `knniommcyyhbyiwljisk` (read-only). `legacy/` is ignored for runtime claims.

## Preflight

| Check | Result |
|---|---|
| Branch | `main` |
| HEAD | `b2acba32d155ec2ba4ec68dc4b2c4def7a171f8f` (matches expected `b2acba3`) |
| Linked Supabase | `knniommcyyhbyiwljisk` ACTIVE_HEALTHY |
| Production organisers | `0` rows |
| Production tournaments | `0` rows |
| P9–P13 organiser/tournament migrations | Applied remotely (local == remote) |

---

## 1. Organiser capabilities

| Capability | Status | Evidence |
|---|---|---|
| Organiser onboarding route | **IMPLEMENTED AND VERIFIED** | `src/app/onboarding/organiser/page.tsx` — auth gate, intent messaging, CTA to `/workspace/organizer`; tracks `organiser_onboarding_started` |
| Signup intent routing (organiser) | **IMPLEMENTED AND VERIFIED** | `src/app/signup/` + P22 decisions: UX routing only, never grants privileges |
| Organiser registry table | **IMPLEMENTED AND VERIFIED** | `public.organizers` (migration `20261112000005`); confirmed in production |
| Organiser membership table | **IMPLEMENTED AND VERIFIED** | `public.organizer_members` roles `owner\|admin\|editor` |
| Role/permission domain model | **IMPLEMENTED AND VERIFIED** | `src/features/organizers/domain/permissions.ts` |
| Public organiser directory | **IMPLEMENTED AND VERIFIED** | `/organizers` + RPCs `search_organizers` / `get_organizer_by_slug` |
| Public organiser detail | **IMPLEMENTED AND VERIFIED** | `src/app/organizers/` components + masked RPC detail extras |
| Organiser workspace index | **IMPLEMENTED BUT INCOMPLETE** | `/workspace/organizer` lists managed organisers via RLS reader; empty/disabled messaging when no membership / writes off |
| Organiser workspace tournament list | **IMPLEMENTED BUT INCOMPLETE** | `/workspace/organizer/tournaments` |
| Create organiser UI + action | **BLOCKED** | `createOrganizerAction` + form parsers exist, but **no page imports the action** (orphaned); `ORGANIZER_WRITES_ENABLED = false` |
| Self-serve organiser persistence | **BLOCKED** | Writer gated; `organizer_members` has **no** authenticated INSERT policy — founding owner cannot be attached via client DML |
| Admin provisioning of organiser | **IMPLEMENTED AND VERIFIED** | SECURITY DEFINER `provision_organizer` (super-admin only) + admin audit |
| Super-admin organiser inventory | **IMPLEMENTED AND VERIFIED** | `/workspace/admin/organisers` read-only via `listAdminOrganisers` |
| Organiser settings/profile edit persistence | **BLOCKED** | Update schemas + gated writer; no live save path |
| Organiser logo/media | **NOT IMPLEMENTED** | Explicitly excluded in P9 migration comments |
| Org↔organiser linkage | **NOT IMPLEMENTED** | `organization_slug` always null in `get_organizer_by_slug` |
| Ownership transfer / member invites | **NOT IMPLEMENTED** | Owner immutable triggers; no member INSERT/UPDATE/DELETE policies |
| Trust/verification workflow | **BACKEND ONLY / INERT** | `trust_state` + `verification_cases` exist; verification policies deferred; app `canTouchVerification` always false |
| Organiser public contact beyond website/socials | **IMPLEMENTED BUT INCOMPLETE** | website/socials in schema; no phone collection |

### Organiser routes (confirmed)

| Route | Role |
|---|---|
| `/onboarding/organiser` | Onboarding entry |
| `/workspace/organizer` | Managed organiser list |
| `/workspace/organizer/tournaments` | Managed tournaments |
| `/workspace/organizer/tournaments/new` | Draft create form (gated) |
| `/workspace/organizer/tournaments/[id]/edit` | Draft edit form (gated) |
| `/organizers` | Public directory |
| `/workspace/admin/organisers` | Super-admin inventory |
| `/workspace/moderation/tournaments` | Moderation surface (tournament queue UX) |

### Key modules

- `src/features/organizers/` — schemas, readers, gated writer, permissions  
- `src/app/workspace/organizer/actions.ts` — server actions (validate → disabled)  
- `src/features/organizers/server/organizer-workspace.ts` — session RLS reads  

---

## 2. Tournament capabilities

| Capability | Status | Evidence |
|---|---|---|
| Tournament table | **IMPLEMENTED AND VERIFIED** | `public.tournaments` applied + columns verified |
| Public directory `/tournaments` | **IMPLEMENTED AND VERIFIED** | page + `search_tournaments` RPC |
| Public detail `/tournaments/[slug]` | **IMPLEMENTED AND VERIFIED** | `get_tournament_by_slug` + `TournamentDetail` |
| Slug uniqueness + immutability | **IMPLEMENTED AND VERIFIED** | UNIQUE + lifecycle trigger |
| Game FK | **IMPLEMENTED AND VERIFIED** | `game_key → games.key`; production catalogue = `bgmi` only |
| Formats team/individual/both | **IMPLEMENTED AND VERIFIED** | CHECK + domain `PARTICIPATION_FORMATS` |
| Entry fee / prize pool fields | **IMPLEMENTED AND VERIFIED** | minor units + currency; display “Not disclosed” when null |
| Eligibility JSON | **IMPLEMENTED AND VERIFIED** | jsonb; Zod `eligibilitySchema` |
| Registration closes_at | **IMPLEMENTED AND VERIFIED** | column + `isRegistrationOpen` helper |
| Registration opens_at | **NOT IMPLEMENTED** | no column |
| Capacity / slots | **NOT IMPLEMENTED** | no column |
| Banner/artwork | **NOT IMPLEMENTED** | CSS arena panel only; no media |
| Match/round configuration | **NOT IMPLEMENTED** | — |
| Soft delete | **NOT IMPLEMENTED** | no delete policies; archival moderator-only |
| Draft create/edit UI | **UI ONLY / BLOCKED** | forms exist under `/workspace/organizer/tournaments/*`; persistence gated |
| Orphaned publish form component | **UI ONLY** | `TournamentPublishForm` in `src/app/tournaments/_components/publish-form.tsx` — tests only; no routed page |
| Submit for review | **BACKEND ONLY** | lifecycle `draft→submitted` allowed by DB trigger; no enabled app writer path |
| Publish | **BACKEND ONLY** | moderator + reviewed-snapshot validation in DB; app moderation writes separately gated historically |
| Unpublish | **BACKEND ONLY** | organiser-reachable in DB; app gated |
| External registration CTA | **IMPLEMENTED AND VERIFIED** | `registration_url` + “Register on the organizer's site” |
| Native FRAGIX registration CTA | **NOT IMPLEMENTED** | reserved type `"micronest"` never enabled |
| Share / WhatsApp share | **NOT IMPLEMENTED** | no share action on tournament detail; metadata title/description only; `robots.index: false` |
| Open Graph images | **NOT IMPLEMENTED** | no OG image generation for tournaments |
| Multi-game tournament system | **IMPLEMENTED BUT INCOMPLETE** | schema is game-key based (portable); app Zod locks `gameKey: "bgmi"`; only BGMI seeded |

### Key modules

- `src/features/tournaments/` — domain, schemas, reader, gated writer (`TOURNAMENT_WRITES_ENABLED = false`)  
- `src/features/organizers/server/organizer-writer.ts` — managed draft ops also gated (`ORGANIZER_WRITES_ENABLED = false`)  
- `src/app/tournaments/_components/tournament-detail.tsx` — external handoff UX  

---

## 3. Registration capabilities (summary)

| Capability | Status |
|---|---|
| Registration / application / participant tables | **NOT IMPLEMENTED** |
| Registration RPCs | **NOT IMPLEMENTED** |
| Registration server actions | **NOT IMPLEMENTED** |
| Capacity enforcement | **NOT IMPLEMENTED** |
| Organiser approval/rejection | **NOT IMPLEMENTED** |
| Waitlist / check-in / roster snapshots | **NOT IMPLEMENTED** |
| External URL registration handoff | **IMPLEMENTED AND VERIFIED** (product conflict with P27 direction) |

See `REGISTRATION_ARCHITECTURE.md`.

---

## 4. Related security objects (production)

**Tables present:** `organizers`, `organizer_members`, `tournaments`  
**Registration tables:** none  

**RPCs present (sample):** `search_organizers`, `get_organizer_by_slug`, `search_tournaments`, `get_tournament_by_slug`, `provision_organizer`, `enforce_tournament_lifecycle`, `freeze_published_tournament_content`, `tournament_content_hash`, `tournament_review_approval_valid`

**RLS policies confirmed:** member select/insert/update on tournaments; member select + owner insert + admin update on organizers; self select on organizer_members (no member DML).

---

## 5. Classification notes

- **UI ONLY** means forms/pages render and validate but cannot persist.  
- **BLOCKED** means an intentional kill switch and/or missing RLS write path prevents the capability even if UI exists.  
- **BACKEND ONLY** means DB objects/triggers exist without an enabled application writer that exercises them end-to-end.  
- Do not treat empty directories or route names as implemented features.
