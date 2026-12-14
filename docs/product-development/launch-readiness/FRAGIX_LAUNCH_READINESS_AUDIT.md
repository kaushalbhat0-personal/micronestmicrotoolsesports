# FRAGIX Launch Readiness Audit

**Date:** 2026-11-30  
**Mode:** Read-only (no code, DB, config, or production mutations)  
**Baseline HEAD inspected:** `bc5239a` (P27.1 on `main`)  
**Production project (verified earlier):** Supabase `knniommcyyhbyiwljisk`; Vercel production for `bc5239a` READY  

**Overall verdict:** **CONDITIONAL GO** — FRAGIX can acquire first **players** and **organiser identities** with a credible discovery + tools surface, but must **not** market itself as a live tournament-hosting / publishing product until tournament write + moderated publish paths are enabled.

---

## 1. Method and evidence bounds

| Source | Used |
|---|---|
| Active `src/app` routes (non-`legacy/`) | Yes |
| Compile-time write/visibility switches | Yes |
| Migrations under `supabase/migrations/` | Yes (contract existence) |
| Unit/route audit tests | Yes |
| Prior P27.1 authenticated production verification | Yes (documented PASS) |
| Live production content volume (how many players/tournaments) | **Not re-measured this audit** |
| Independent analytics consent cookie→DB→emit re-test | **Not re-run this audit** (code inspected; prior note: needs independent verification) |

**Legend for classifications**

- **A COMPLETE — KEEP**
- **B COMPLETE BUT DIRTY — CLEAN**
- **C INCOMPLETE — HIDE**
- **D DEFER — FUTURE**
- **E BLOCKER — FIX BEFORE LAUNCH**

---

## 2. Route / surface inventory (active platform)

### Public / marketing

| Route | Classification | Notes |
|---|---|---|
| `/` | **B / E** | Strong brand composition; organiser CTAs over-promise tournament hosting |
| `/about` | **A** | Indexed via sitemap; brand story |
| `/signup`, `/login`, `/forgot-password`, `/auth/callback` | **A** | Intent routing player vs organiser |
| `/onboarding/profile` | **A** | Player onboarding |
| `/onboarding/organiser` | **A** | P27.1 self-create verified in production |
| `/players`, `/players/[handle]` | **B** | Discovery + share card work; discoverability policy/copy mismatch |
| `/teams`, `/teams/[slug]`, `/teams/new` | **B** | Creates/roster-add on; applications/removal incomplete |
| `/organizers`, `/organizers/[slug]` | **A** | Public organiser discovery |
| `/tournaments`, `/tournaments/[slug]` | **B** | Discovery + external registration handoff; depends on published inventory |
| `/tools`, `/tools/[slug]` | **A** | Three available runners |
| `/campaigns/bgmi-season` | **B** | Player-card acquisition campaign; careful trust copy |
| `/news`, `/news/[slug]` | **C** | Full UI shell; ArticleReader RPCs **not migrated** |
| `/organizations`, `/brands` (+ slugs) | **D** | `PUBLIC_ORG_BRAND_DISCOVERY_ENABLED = false` → deferred page |
| `/settings/profile`, `/settings/analytics` | **A / B** | Profile studio + consent UI |
| Discord / social community links | **D** | Explicitly omitted until destination exists |

### Authenticated workspaces

| Route | Classification | Notes |
|---|---|---|
| `/workspace/organizer` | **A** | Membership-scoped overview; multi-selector verified |
| `/workspace/organizer/tournaments*` | **C** | Forms exist; `TOURNAMENT_WRITES_ENABLED = false`; save disabled |
| `/workspace/teams*` | **B** | Create/settings/roster add live; remove/captain/transfer deferred |
| `/workspace/articles*` | **C** | Authoring shell; publishing disabled; no CMS backend |
| `/workspace/moderation*` (except BGMI ownership) | **C** | Any signed-in user can open **inert** disabled shells |
| `/workspace/moderation/bgmi-ownership` | **A** | Super-admin gated |
| `/workspace/admin*` | **A** | `requireSuperAdmin` gated |

---

## 3. Feature classifications (detail)

### A — COMPLETE — KEEP

| Feature | Routes | Evidence | Current behaviour | Priority |
|---|---|---|---|---|
| Auth (email signup/login) | `/signup`, `/login`, `/auth/callback` | Signup form + intent helpers in `src/config/launch.ts` | Account creation; intent routes to player or organiser onboarding | P0 keep |
| Player onboarding | `/onboarding/profile` | Profile onboarding form + status | Creates competitive identity fields | P0 keep |
| Organiser self-create (P27.1) | `/onboarding/organiser`, workspace | Migration `20261129100001`; `ORGANIZER_SELF_CREATE_ENABLED=true`; production smoke PASS | Atomic organiser + owner membership | P0 keep |
| Organiser workspace foundation | `/workspace/organizer` | Membership resolution; foreign UUID isolation verified | Overview + selector; forthcoming nav labelled | P0 keep |
| Public organisers directory | `/organizers*` | Reader-backed pages | Discover organiser presence | P1 keep |
| Public tournaments + external handoff | `/tournaments*` | `registration.ts` external-only; detail CTA | Browse + leave to external URL when present | P0 keep |
| Tools suite (3) | `/tools*` | `catalog.ts` all `available` + runners | Prize pool / roster / tie-break calculators | P0 keep |
| Analytics consent foundation (P26) | banner, `/settings/analytics`, APIs | Cookies + `set_analytics_consent` RPC + gated `recordProductEvent` | Opt-in collection | P0 keep (verify emit) |
| Org/brand deferred gate | `/organizations*`, `/brands*` | `PUBLIC_ORG_BRAND_DISCOVERY_ENABLED=false` | Honest deferred page | P0 keep as-is |
| Super Admin Control Center | `/workspace/admin*` | `gateAdminPage` / `requireSuperAdmin` | Not exposed to normal users | P0 keep |

### B — COMPLETE BUT DIRTY — CLEAN

| Feature | Routes | Problem | User impact | Recommended action | Priority |
|---|---|---|---|---|---|
| Home / organiser marketing copy | `/` | CTAs “Host a tournament” + pillar “List competitions” while tournament writes OFF (`OrganiserPathway`, hero) | Organisers expect listing/publish today | Rewrite CTAs to “Create organiser workspace”; defer “list/publish” language | **P0** |
| Player discovery policy/copy | `/players*`, settings | UI implies ownership for discovery; directory RPC requires ownership; public handle may resolve with complete+discoverable without ownership | Confusion / trust gap | Align copy with actual gates; document intentional split | P1 |
| Teams applications | `/teams/[slug]` | Apply UI disabled | Looks unfinished | Hide apply CTA until persistence exists | P1 |
| Team roster ops | `/workspace/teams/[id]/roster` | Add works; remove/captain/transfer unavailable | Partial roster management | Keep add; hide dead controls; clear empty states | P1 |
| Campaign + share kit | `/campaigns/bgmi-season`, share components | Strong acquisition; dense trust caveats | Good if honest | Polish mobile + keep unverified language | P1 |
| Header signed-in mobile | header shell | Mobile signed-in nav omits Organiser workspace (desktop Account has it) | Friction finding organiser path | Add organiser workspace to mobile account nav | P1 |
| Tournament empty / stale workspace copy | organiser tournament pages | Copy sometimes still implies create blocked entirely | Mixed signals with P27.1 | Align copy with “create organiser yes / draft persist no” | P1 |
| News empty experience | `/news*` | Directory UI with no backend articles | Looks broken when empty | Hide from primary nav **or** replace with honest “coming soon” single page | P0/P1 |
| Tools analytics parity | runners | Only prize-pool emits `tool_completed` | Incomplete funnel metrics | Optional P2 instrumentation | P2 |

### C — INCOMPLETE — HIDE

| Feature | Routes | How to hide safely | Priority |
|---|---|---|---|
| Tournament draft/edit/publish UI | `/workspace/organizer/tournaments*` | Keep routes behind soft gate: remove from nav (already “forthcoming”); optionally redirect to overview with single honest message; **do not** enable writes | P0 |
| Native registration | none live | Already absent; keep absent; remove any residual “registrations” affordances that imply inbox | P0 |
| News CMS / articles workspace | `/news*`, `/workspace/articles*` | Remove `/news` from header/footer primary nav; leave deferred page or 410-style honest empty | P0 |
| Moderation disabled shells (non–BGMI) | `/workspace/moderation`, reports, tournaments, organizers | Gate to super-admin **or** remove from any discovery; currently session-only inert shells | P1 |
| Forthcoming organiser nav items | workspace nav | Already labelled forthcoming — ensure non-clickable / no false deep links | P1 |

### D — DEFER — FUTURE

| Feature | Why defer |
|---|---|
| Organisation & brand discovery | Flagged off; explicit launch exclusion |
| Native tournament registration (P27.3+) | No schema/RPC/UI |
| Moderated tournament publish pipeline | `TOURNAMENT_WRITES_ENABLED` / `MODERATION_WRITES_ENABLED` false |
| Advanced team management (captain, remove, transfer, applications) | Explicit incompleteness |
| Discord / social community CTAs | No verified destination (`CommunityBand` comment) |
| Sponsor marketplaces / social feeds | Out of launch scope |
| Rich news/editorial CMS | Backend not migrated |
| SEO indexing of directories | Currently noindex-by-design — revisit after content quality |

### E — BLOCKER — FIX BEFORE LAUNCH

| Issue | Evidence | Impact | Action |
|---|---|---|---|
| **Misleading organiser acquisition promise** | Home/hero/organiser pathway: “Host a tournament” / “List competitions” while `TOURNAMENT_WRITES_ENABLED=false` and organiser tournament actions return disabled messages | Broken critical organiser journey; trust damage | Change marketing + CTAs before public push; do not promise publish |
| **News presented as live product with no CMS** | `ArticleReader` documents PROPOSED RPCs; no migration; header still links `/news` | Empty/broken editorial surface | Hide from primary nav or replace with honest deferred page |
| *(Security)* No new P27.1/P26 RLS weakenings found in this audit | Prior P27.1 PASS; members SELECT-only | — | Do not treat as blocker; continue least-privilege |

**Not classified as blockers (confirmed code posture):**

- Organiser self-create security (verified PASS).  
- Admin data behind super-admin.  
- Org/brand already deferred.  
- External registration handoff (intentional interim).

---

## 4. Critical journey scorecard

### Player

| Step | Status |
|---|---|
| Discover FRAGIX | **Ready** (home/about) |
| Register/login | **Ready** |
| Create competitive profile | **Ready** |
| Discover tournaments | **Ready if inventory exists** (hypothesis: depends on prod data) |
| Discover other players | **Ready with ownership/consent gates** (copy dirty) |
| Share profile | **Ready** (share kit / campaign) |
| Find team / opportunity | **Partial** — team discovery + create OK; applications unavailable |

### Organiser

| Step | Status |
|---|---|
| Discover FRAGIX | **Ready** |
| Register/login | **Ready** |
| Create organiser identity | **Ready (P27.1 PASS)** |
| Access organiser workspace | **Ready** |
| Create tournament | **Not ready** (writes OFF) |
| Publish tournament | **Not ready** |
| Share tournament externally | **Ready only for already-published listings** |
| Receive registrations | **External URL only** (interim) |

---

## 5. Security / isolation snapshot

| Control | Status | Evidence |
|---|---|---|
| Organiser self-create DEFINER + grants | Verified earlier | authenticated EXECUTE; anon denied |
| `organizer_members` no authenticated INSERT | Confirmed | role_table_grants SELECT-only |
| Foreign organiser UUID isolation | Verified in P27.1 | Falls back to selector / owned org |
| Tournament/moderation/organiser broad writes | OFF | compile-time booleans |
| Admin | Super-admin gate | `workspace/admin/_lib/gate.ts` |
| Moderation shells | Inert but reachable by any authed user | Prefer hide/gate |
| RLS weakenings for launch | **None recommended** | — |

---

## 6. Risk assessment

| Risk | Severity | Likelihood | Mitigation |
|---|---|---|---|
| Organisers churn after create with nowhere to publish | High | High if current CTAs kept | Copy + scope honesty; roadmap P27.2 |
| Empty news damages credibility | Medium | High | Hide nav entry |
| Empty tournament directory if no published rows | Medium | Unknown (data not re-counted) | Seed honest listings via admin path **or** soft-empty state |
| Player discovery feels empty without ownership approvals | Medium | Medium | Clear onboarding expectations; moderation capacity |
| Analytics consent assumed working without re-verify | Low–Med | — | Independent smoke after launch cleanup |

---

## 7. Verified vs assumption

**Verified facts**

- Write switches and launch flags as cited.  
- P27.1 production create/owner/multi-selector/cleanup PASS.  
- Org/brand deferred.  
- No native registration schema.  
- Tools catalog 3/3 available.  
- News ArticleReader lacks migration.  
- Discord CTAs absent by design.

**Assumptions / not re-verified here**

- Production counts of discoverable players, public teams, published tournaments.  
- Analytics consent persistence + `organiser_creation_completed` emit under accepted consent (code path exists; independent re-test outstanding).  
- Every remote migration matches local ledger beyond previously checked P27.1.  

---

## 8. What can safely go live now (with cleanup)

A **traction launch** that positions FRAGIX as:

> BGMI-first network to create a competitive player identity, discover players/teams/tournaments, run planning tools, and claim an organiser workspace — with tournament listing/publishing arriving next.

…is viable **after** P0 cleanups (misleading CTAs, news visibility, tournament-create honesty).

A launch that claims **host and publish tournaments on FRAGIX today** is **not** ready.
