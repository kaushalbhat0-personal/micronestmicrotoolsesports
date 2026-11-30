# Security & RLS Audit (P27.0)

## 1. Existing security model (confirmed)

### Authentication

- Cookie SSR Supabase client; `getUser()` not `getSession()` for gates.  
- `ensureAppUser` binds app identity.

### Organiser authorization

- Membership in `organizer_members` (`owner|admin|editor`).  
- RLS: organisers select for members; insert with `created_by = auth.uid()`; update owner/admin.  
- `organizer_members`: select self only; **no** authenticated INSERT/UPDATE/DELETE.  
- Self-serve founding membership therefore requires SECURITY DEFINER provisioning (today: `provision_organizer` super-admin only).  
- App kill switch: `ORGANIZER_WRITES_ENABLED = false`.

### Tournament authorization

- RLS member select/insert/update scoped by `organizer_members`.  
- Public reads via masked SECURITY DEFINER RPCs (`search_tournaments`, `get_tournament_by_slug`) with `lifecycle = published`.  
- Lifecycle + published content freeze triggers.  
- App kill switch: `TOURNAMENT_WRITES_ENABLED = false` / organiser writer gated.

### Team authorization

- Client DML denied on `team_members`; RPC mutations.  
- `is_team_captain` = owner OR active captain (co-captain excluded).

### Service role

- Reserved for admin/webhook/cron paths; must not appear in registration request paths.

### Analytics

- Consent-gated; allowlisted events; P26.1 RPC grants hardened.

## 2. Proposed authorization matrix

| Actor | Expected capabilities |
|---|---|
| Anonymous visitor | View published public tournament via RPC; no registration write |
| Authenticated player | Submit individual registration if eligible; view own applications |
| Team captain/owner | Submit team registration for own eligible team; withdraw own team app |
| Team member (non-captain) | View applications that include them (read); no submit |
| Organiser owner/admin | Manage own tournaments; review applications; decide approve/reject |
| Organiser editor | Edit drafts/submit; **read** applications (proposed); no decisions unless product expands |
| Other organiser | No access to another organiser’s private tournaments/applications |
| Platform super-admin | Existing oversight (`is_super_admin`), provision organiser, moderation publish |

**Exception vs brief:** editor decision rights default **off** (least privilege). Unpublish remains owner/admin (+ moderator) per existing domain.

## 3. Threat scenarios (design tests)

| Threat | Attack | Required control |
|---|---|---|
| IDOR application | Guess UUID | RLS: submitter or organiser member of tournament.organizer_id |
| Forged organiser id | Body `organizerId` | Derive from membership; ignore untrusted ids |
| Forged player id | Register as someone else | `submitted_by`/`player_user_id` = `auth.uid()` only |
| Unauthorized team submit | Member calls submit | RPC checks `is_team_captain` |
| Cross-organiser read | Query other tournaments’ apps | organiser_id membership predicate |
| Capacity race | Parallel submits | Transactional lock + unique constraints |
| Published bait-switch | Edit registration rules live | Existing freeze trigger; native settings must be material columns |
| Privacy leak | Expand public RPC | Separate organiser RPCs; column allowlists |
| External form regression | Re-enable URL CTA | Product gate: native-only publishes |
| Analytics PII | Put handle in props | Allowlist + forbidden keys |

## 4. RLS / RPC gaps for native registration

| Gap | Severity |
|---|---|
| No registration tables/policies | Blocker |
| No self-serve organiser membership insert path | Blocker for organiser onboarding at scale |
| Write switches OFF | Blocker for end-to-end ops |
| External URL still first-class | Product/security confusion vs native-only |
| No organiser-scoped aggregate analytics RPC | Needed before Insights |
| BGMI Player ID organiser visibility undecided | Privacy decision gate |

## 5. Recommended RPC boundaries (proposed)

- `submit_individual_registration(tournament_id, game_profile_id, ...)`  
- `submit_team_registration(tournament_id, team_id, ...)`  
- `withdraw_registration(registration_id)`  
- `decide_registration(registration_id, decision, reason)` — organiser admin/owner  
- `list_my_registrations` / `list_organiser_registrations` — masked columns  

All SECURITY DEFINER with `search_path = ''`, `auth.uid()` checks, grants to `authenticated` only (anon none for writes).

## 6. What this audit did not change

No RLS, RPC, grant, or policy modifications were made in P27.0.
