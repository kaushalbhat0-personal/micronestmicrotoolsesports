# P30.2-A — Collectibles Architecture Audit

**Date:** 2026-12-15  
**Mode:** Architecture and audit only. **No** implementation, migration apply, commit, push, or deployment.  
**Branch (verified):** `feat/organiser-verification-discord`  
**HEAD (verified):** `5dda71edcb52de61b4663d0bda74547cd4788afc`  
**Supabase project:** `knniommcyyhbyiwljisk`  
**Production migration head (verified):** `20261214000003`  
**P30.1-E2 migration SHA-256:** `A4B685177B19DE52E5803E7570D7DFCF4C6746BB5F003F19CB1F9A9242AEB80A`

Companions:

- `P30_2_A_COLLECTIBLES_DATA_MODEL.md`
- `P30_2_A_PUBLIC_VISIBILITY_AND_PERMISSION_POLICY.md`
- `P30_2_A_IMPLEMENTATION_ROADMAP.md`

Personal identifiers, credentials, and secrets are omitted.

---

## Verdict

**PASS**

FRAGIX can extend P30.1 Identity Cards into a **Collectibles / tribute** product without duplicating `app_users` / `player_profiles`, provided historical subjects live in a **separate curated registry** that may optionally link to a FRAGIX account later. Tournament **listings** exist; tournament **statistics, match appearances, placements, awards, and historical players do not**. Those are greenfield. Share Kit remains a 1080² marketing PNG helper and must **not** become the collectible render pipeline; P30.1-D 5:7 TCG contracts + future Sharp (E3) remain the canonical path.

---

## 1. Baseline verification

| Check | Result |
|---|---|
| Branch | `feat/organiser-verification-discord` |
| HEAD | `5dda71edcb52de61b4663d0bda74547cd4788afc` |
| Remote migration head | `20261214000003` (includes applied E2 registry) |
| P30.1 visual / architecture docs | Present under `docs/product-development/P30-tcg/` |
| Production DB mutation in this phase | **None** |

---

## 2. Verified current architecture (confirmed)

### 2.1 Identity core — **EXISTS**

| Asset | Evidence | Notes |
|---|---|---|
| `app_users` | `20261110000003_g1_identity_anchor.sql` | `id` = `auth.users.id`; `active` / `suspended` |
| `player_profiles` | `20261110000005_g1_player_profile.sql` | 1:1 `user_id`; handle, display_name, avatar_path, bio, `is_discoverable` |
| `player_game_profiles` + `games` | `20261110000006_g1_game_catalogue.sql` | Per-game IGN / role / visibility |
| Session bootstrap | `ensure_app_user` + `ensureAppUser` | Session-bound; no client-supplied owner UUID |

**Reuse rule:** Collectibles must FK to `app_users` for community subjects only. Never invent a parallel login identity.

### 2.2 Discoverability, completeness, verification — **EXISTS**

| Control | Evidence | Role for Collectibles |
|---|---|---|
| Completeness | `player_profile_is_complete` | Directory / handle gates; not “verified athlete” |
| Discoverability | `set_player_discoverability` | Directory + community public card prerequisite |
| BGMI ownership | `player_bgmi_ownership_*` + private bucket | Optional chrome only; **not** a Collectibles publication gate (same intentional split as TCG vs search) |
| Ownership public status | `get_player_bgmi_ownership_public_status` | Allowlisted badge fields only |

### 2.3 Public readers — **EXISTS** (frozen)

| Reader | Gates | Projection |
|---|---|---|
| `get_player_by_handle` | discoverable + complete + active + visible/active game | Frozen 12 columns |
| `search_player_directory` | Above **plus** BGMI ownership eligibility | Frozen 12 columns |
| `PUBLIC_PROJECTION_COLUMNS` | `src/features/player-profile/domain/public-projection.ts` | Exactly 12 keys |

**Constraint:** Collectibles public RPCs must use **new allowlists**, not widen this set.

### 2.4 TCG Identity Cards (P30.1-E2) — **EXISTS** (production)

| Table / RPC | Purpose |
|---|---|
| `tcg_card_participation` | Explicit TCG consent ≠ discoverability |
| `tcg_editions` | Seeded `standard-identity-v1` |
| `tcg_player_cards` | Account-bound instance; one active per user+edition |
| `tcg_identity_runtime` | DB `writes_enabled` kill switch |
| `set_tcg_card_participation` / `mint_or_activate_standard_identity_card` | Session-bound writers |
| `get_own_tcg_card_state` / `get_public_tcg_identity_card` | Owner + public allowlist readers |

Public TCG gates (confirmed): participates ∧ discoverable ∧ complete ∧ active user ∧ visible/active game ∧ active card/edition. No BGMI ownership search gate.

App flag `TCG_IDENTITY_WRITES_ENABLED` is **application-only**; DB gate is authoritative for RPCs.

### 2.5 Tournaments / teams — **PARTIAL**

| Asset | Status | Evidence |
|---|---|---|
| `tournaments` | **EXISTS** — FRAGIX organizer listings (draft→publish lifecycle) | `20261112000005_p9_organizer_foundation.sql` |
| `organizers` | **EXISTS** | Same lineage |
| `teams` / `team_members` | **EXISTS** — community teams + roster | `20261114000001` / `000002` |
| `team_audit_events` | **EXISTS** — append-only | `20261114000003` |
| Match / map / round tables | **ABSENT** | No `create table` for match/placement/award/season in migrations |
| Player tournament participation / career stats | **ABSENT** | Not confirmed in schema |
| Historical player registry | **ABSENT** | Not confirmed in schema |
| Likeness / tribute permission records | **ABSENT** | Not confirmed in schema |

**Critical distinction:** Existing `tournaments` are **product listings** for organizers, not a curated esports history warehouse. Collectibles must not overload that lifecycle for tribute provenance.

### 2.6 Share Kit / rendering — **EXISTS** (different product)

| Asset | Evidence | Fit for Collectibles |
|---|---|---|
| Client Share Kit | `src/lib/share-kit/*` | 1080×1080 canvas PNG; tool/player/team tones |
| Player share model | `player-profile/share/player-card-model.ts` | Projection-shaped; not 5:7 TCG |
| TCG visual system | `features/tcg/components/*`, `TCG_CARD_MASTER` 750×1050 | Canonical collectible face |
| Server Sharp export (E3) | Planned, **not implemented** | Required for deterministic PNG |

**Decision:** One **CollectibleCardViewModel** feeds in-app React, gallery, detail, and Sharp PNG. Share Kit stays orthogonal marketing chrome.

### 2.7 Super Admin — **EXISTS**

| Asset | Evidence |
|---|---|
| `requireSuperAdmin` | `src/lib/auth/require-super-admin.ts` → RPC `is_super_admin` |
| Authority | `platform_admins` ∩ active `app_users` |
| Precedent surfaces | BGMI ownership review, tournament moderation |

Curated historical writes must use this gate (or DEFINER RPCs that assert `is_super_admin()`), never anon/authenticated table grants.

### 2.8 Media / storage — **EXISTS**

| Bucket | Role |
|---|---|
| `public-avatars` | Community avatars; path `{uid}/avatar.{ext}` |
| `public-entity-media` | Entity media |
| `private-verification` | Ownership evidence; signed URLs only |

**Collectibles rule:** Curated portraits and permission evidence use **new private** (and optionally public curated) buckets with path allowlists. No arbitrary remote image URLs. Never put permission evidence in public buckets.

### 2.9 Moderation / audit — **PARTIAL**

| Asset | Status |
|---|---|
| `moderation_reports` | EXISTS (user reports) |
| Tournament moderation RPCs | EXISTS |
| Team audit events | EXISTS |
| Collectibles-specific audit | **ABSENT** — propose append-only curation audit |

### 2.10 Marketing / public routes — **EXISTS** (gallery candidates)

Confirmed public App Router surfaces: `/`, `/players`, `/players/[handle]`, `/teams`, `/tournaments`, `/news`, `/brands`, `/campaigns/bgmi-season`, `/about`.  
No `/collectibles` route yet. Campaign specimen cards are marketing UI only.

### 2.11 Feature-flag conventions — **EXISTS**

Pattern: TypeScript module constants (e.g. `ORGANIZER_WRITES_ENABLED`, `TOURNAMENT_WRITES_ENABLED`, `TCG_IDENTITY_WRITES_ENABLED`) plus optional DB runtime tables for true kill switches. Collectibles should mirror: **app early gate + DB runtime row** for curated writes.

---

## 3. What to reuse vs invent

### Reuse (do not duplicate)

1. `app_users` / `player_profiles` / game profiles  
2. Discoverability + completeness helpers  
3. `tcg_card_participation` + standard identity card for **community** subjects  
4. `tcg_editions` catalog pattern (extend kinds carefully)  
5. `requireSuperAdmin` / `is_super_admin`  
6. Frozen projection discipline (new allowlists, same mindset)  
7. TCG visual components + 5:7 master size  
8. Private storage patterns for evidence  

### Invent (greenfield)

1. Unified **collectible subject** registry (community link XOR historical)  
2. Historical player records + merge/claim/dispute workflow  
3. Curated **esports event** history (separate from FRAGIX `tournaments` listings)  
4. Participation, match stats, placements, awards with **provenance + verification state**  
5. Likeness / name / artwork **permission** records  
6. Publication lifecycle for tribute cards  
7. Canonical **CollectibleCardViewModel** + Sharp pipeline (E3)  
8. Public gallery / detail routes  
9. Super Admin curation UI  

---

## 4. Recommended domain architecture

```text
                    ┌──────────────────────────────┐
                    │     collectible_subjects       │
                    │  kind: community | historical  │
                    └──────────────┬───────────────┘
           ┌───────────────────────┼───────────────────────┐
           ▼                       ▼                       ▼
   user_id → app_users     historical_players      identity_claims /
   (nullable unique)       (curated, no auth)      merge_candidates
           │                       │
           └───────────┬───────────┘
                       ▼
            collectible_card_editions  (extends / parallels tcg_editions)
                       │
                       ▼
            collectible_publications   (published face + content_hash)
                       │
          ┌────────────┼────────────┐
          ▼            ▼            ▼
   community path   tribute path   render snapshot
   (tcg_player_     (curated       (ViewModel →
    cards +         content +       React + PNG)
    consent)        permissions)
```

**Community path:** Keep P30.1-E2 as the mint/consent source of truth for standard identity instances. Collectibles publication for community subjects **reads** that state + visibility gates; it does not create a second identity row.

**Historical path:** Never requires `app_users`. Publication requires approved permissions + curator approval.

**Later registration:** When a historical subject claims / is linked to a FRAGIX user, update `collectible_subjects.user_id` under Super Admin (or verified claim flow); do not delete historical biography rows.

---

## 5. Security decisions (locked for design)

1. No browser `service_role`.  
2. Curated writes: Super Admin session → DEFINER RPCs with `search_path = ''` asserting `is_super_admin()`.  
3. Community writes: remain `auth.uid()`-bound TCG RPCs.  
4. Public readers: explicit column allowlists; zero rows on any failed gate.  
5. Consent ≠ discoverability ≠ tribute publication approval.  
6. Permission evidence private; public surfaces never expose evidence paths or admin notes.  
7. Revocation / dispute → hide or retire publications immediately; retain audit history.  
8. No transferable holdings, wallets, NFTs, or trading tables in this product track.  
9. Rarity is edition chrome, never skill/verification proxy.  
10. Stats without provenance are not displayable as “verified”.

---

## 6. Rendering architecture (design only)

| Surface | Input | Output |
|---|---|---|
| In-app card | `CollectibleCardViewModel` | Existing `IdentityCard` / future tribute shell |
| Gallery | Same ViewModel (thumbnail size) | Grid on `/collectibles` |
| Detail page | Same ViewModel + history sections | `/collectibles/[slug]` or subject slug |
| PNG | Same ViewModel → Sharp | Deterministic bytes; `content_hash` |

Invalidation: consent withdraw, discoverability off, edition inactive, permission revoke, publication retire, avatar/path change → bump content version / purge caches.

---

## 7. Risks, unresolved decisions, assumptions

### Risks

| Risk | Mitigation |
|---|---|
| Overloading `tournaments` with history | Separate `esports_events` catalog; optional link |
| Duplicate historical identities | Deterministic search + merge candidates before insert |
| Likeness legal exposure | Hard permission gate before publish |
| Dual PNG pipelines (Share Kit vs TCG) | Forbid Share Kit as collectible source of truth |
| Stats inflation / unverifiable claims | Verification enum + hide unverified by default |

### Open product-owner decisions

1. Public base path: `/collectibles` vs `/cards` vs marketing subdomain?  
2. Can a community standard identity card appear in the Collectibles gallery without extra curator approval (consent+discoverability only)?  
3. Minimum permission evidence standard for historical portraits?  
4. Claim flow: Super Admin only vs player-initiated claim with review?  
5. Which games beyond BGMI in MVP history catalog?  
6. Should FRAGIX-listed `tournaments` rows ever auto-create `esports_events`? (**Recommend: no auto**)  
7. Operational DB kill-switch default for curated writes after launch?  

### Assumptions (labeled)

- Assumption: MVP ships **tribute + community identity presentation**, not gameplay.  
- Assumption: Sharp server PNG (E3) remains the approved export path.  
- Assumption: No paid rarity or competitive advantage.  
- Unconfirmed: volume of historical records to curate in year one (product input needed).

---

## 8. Relationship to P30.1

| P30.1 deliverable | Collectibles stance |
|---|---|
| Visual benchmark 5:7, arena palette | **Preserve** |
| Identity card domain | **Reuse** for community subjects |
| Participation consent | **Reuse** |
| Game-card / XP / trading | Still **out of scope** |
| E3 Sharp | Prerequisite for production PNG parity |

---

## 9. Recommended first implementation phase

**P30.2-B (schema + curation MVP, no public gallery polish):**

1. `collectible_subjects` + `historical_players` + permission stubs  
2. Link community subjects to existing `user_id`  
3. Super Admin CRUD for historical players + duplicate search  
4. Publication table that can reference community TCG card **or** historical tribute draft  
5. Private permission evidence bucket  
6. No match-stats warehouse yet — optional single “career notes” provenance blob deferred  

Then **P30.2-C** public gallery/detail allowlist readers; **P30.2-D** esports event history + stats provenance; **E3** PNG.

---

## STOP

Architecture audit complete. No code, migration apply, commit, push, or deploy performed in this phase.
