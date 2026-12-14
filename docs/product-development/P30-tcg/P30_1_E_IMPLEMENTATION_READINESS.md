# P30.1-E — TCG Implementation Readiness Plan

**Date:** 2026-12-14  
**Branch:** `feat/organiser-verification-discord`  
**HEAD:** `5dda71e` — `feat(fragix): complete player intent and recruiting discovery`  
**Mode:** Planning and architecture only. **No** production code, migrations, Storage, env, commit, push, or deploy.  
**Supabase project (context):** `knniommcyyhbyiwljisk`  
**Design authority:** P30.1-D approved (visual system frozen as evidence — do not mutate).  
**Architecture authority:** P30.1-A (constraints below supersede exploratory code guesses).

Personal identifiers, credentials, tokens, and private evidence are omitted.

---

## Executive verdict

**READY TO PLAN IMPLEMENTATION — NOT AUTHORIZED TO BUILD**

FRAGIX can ship Player Identity Cards on the existing identity, consent, projection, avatar, and Share Kit foundation **without** duplicating accounts or widening the frozen public projection. Playable Game Cards must remain a **separate domain** with deferred schema.

Recommended first production slice: **P30.1-E1 → E2 → E3** (design-system shells → consent + registry → hybrid render/export). Collection UI (E4) follows. P30.2+ stays gated.

This document does **not** authorize migrations, feature flags flips in production, or coding work.

---

## 1. Current architecture findings

Confirmed against repo + P30.1-A unless marked hypothesis.

### 1.1 Application stack

| Layer | Evidence | Implication for TCG |
|---|---|---|
| Next App Router | `next@16.4.6`, React 19 | Feature under `src/features/tcg/` + thin `src/app/` routes |
| Architecture | `.agents/skills/architecture` | `app → features/services → repositories`; no feature→feature internals |
| Existing features | `player-profile`, `account-identity`, `teams`, `tournaments`, … | **New** `tcg` feature slug; adapters only into player-profile public APIs |
| TypeScript / Tailwind | Strict TS; tokens in `globals.css` / `brand.ts` | Reuse Arena/saffron; map P30.1-D rarity tokens into CSS variables |
| Tests | Vitest unit + embedded-postgres integration; Playwright e2e | Mirror player-profile: schema tests, RPC security SQL tests, projection freeze tests |
| Kill switches | Boolean consts in writers (e.g. `ORGANIZER_WRITES_ENABLED`) | Prefer `TCG_*_ENABLED` consts asserted OFF until phase acceptance |

### 1.2 Player identity (do not duplicate)

| Concern | Confirmed behavior |
|---|---|
| Anchor | `app_users.id` = `auth.users.id` |
| Bootstrap | `ensureAppUser` / `ensure_app_user` — session-bound |
| Profile | `player_profiles` 1:1 |
| Session | Supabase SSR cookies; no client-supplied user id for binding |
| Portals | `account-identity` capabilities separate player vs organiser |

**Rule:** Card rows reference `user_id` only. Never invent a second player identity table or accept browser-supplied identity for mint/bind.

### 1.3 Public projection and directory

| Concern | Evidence |
|---|---|
| Frozen columns | `PUBLIC_PROJECTION_COLUMNS` — **12 fields** (`handle`, `display_name`, `avatar_url`, `bio`, `country_code`, `game_key`, `game_name`, `ign`, `primary_role`, `play_modes`, `region_code`, `availability`) |
| Discoverability | `player_profiles.is_discoverable`; writer `set_player_discoverability` |
| Directory | `search_player_directory`, `get_player_by_handle` |
| Ownership badge | `get_player_bgmi_ownership_public_status` → `{ handle, ownership_reviewed, status_label }` |
| Private intent | `player_kind` / `team_situation` — owner-only; excluded from Share Kit + projection tests |

**Rules:**

- Do **not** widen the frozen 12-column projection for TCG metadata.
- Directory discoverability ≠ TCG participation consent.
- Cards may show ownership seal **only** via existing public ownership status — never invent stronger verification claims.
- Never put email, BGMI IDs, evidence, or intent on cards.

### 1.4 Avatars and storage

| Bucket | Role |
|---|---|
| `public-avatars` | Owner path `{uid}/avatar.{ext}`; public SELECT |
| `private-verification` | Ownership evidence; signed URLs only — **never** on cards |
| `public-entity-media` | Entity media |

Avatar helpers in `player-profile/server/avatar.ts`. Share Kit rejects unsafe portrait URLs via `isShareablePortraitUrl` (no signed-token query params).

**Rule:** TCG art sources = allowlisted Storage object paths resolved server-side, or curated platform assets under approved local/`public` paths. No arbitrary remote image URLs.

### 1.5 Share Kit (preserve)

| Item | Evidence |
|---|---|
| Client canvas PNG | `src/lib/share-kit/*`, `drawPlayerShareCard` |
| Size | **1080×1080** square — different from TCG **750×1050** |
| Model | `features/player-profile/share/player-card-model.ts` — allowlist + forbidden keys |
| Fonts | Share Kit font helpers |

**Rule:** Do not break or replace Share Kit. TCG export is a **parallel** pipeline (5:7 master). Optional square composition may wrap TCG art later without changing Share Kit contracts.

### 1.6 Image rendering dependencies

| Dependency | Status |
|---|---|
| `sharp` `^0.35.5` | **Already in `package.json`** — preferred server PNG compositor |
| Paid image APIs | Not required |
| New packages | **Do not install** in planning; propose only if E3 proves sharp insufficient |

### 1.7 Deletion / lifecycle precedent

`player-profile/server/deletion.ts`: owner-scoped, session-derived, storage-first ordering, **not** whole-account deletion. TCG must define card retirement + cache purge hooks when profile/avatar changes or consent withdraws; full auth-account wipe remains out of band / admin.

### 1.8 What does not exist (greenfield)

No TCG tables, card registry, collection UI, XP ledger, trading, packs, or gameplay rules in production. P30.1-A–D docs + `docs/.../evidence/p30.1-*` are design-only.

### 1.9 Git / worktree (this phase)

| Item | Value |
|---|---|
| Dirty unrelated | P15/P22/P23 evidence + P17 temp-users — **preserved** |
| New docs | Under `docs/product-development/P30-tcg/` (untracked tree) |
| Ops | No stage / commit / push / deploy / destructive git |

---

## 2. Proposed architecture

### 2.1 Two independent product domains

```text
┌─────────────────────────────────────────────────────────────┐
│                     FRAGIX identity core                    │
│   auth.users → app_users → player_profiles (unchanged)      │
└───────────────────────────┬─────────────────────────────────┘
                            │ user_id FK only
        ┌───────────────────┴───────────────────┐
        ▼                                       ▼
┌───────────────────────┐             ┌─────────────────────────┐
│ Domain A              │             │ Domain B (future)       │
│ PLAYER IDENTITY CARDS │             │ PLAYABLE GAME CARDS     │
│ consent + editions +  │             │ definitions + editions  │
│ account-bound instance│             │ + inventory (later)     │
│ No ATK/DEF/HP         │             │ Placeholder stats OK    │
└───────────┬───────────┘             └────────────┬────────────┘
            │                                      │
            └──────────────┬───────────────────────┘
                           ▼
              Shared visual DNA (P30.1-D)
              features/tcg/components + tokens
              ≠ shared DB entity
```

### 2.2 Feature layout (when authorized)

```text
src/features/tcg/
  components/          # IdentityCard, GameCard shells (E1)
  domain/              # types, rarity enums, allowlists
  schemas/             # Zod inputs for consent / mint
  server/              # services calling DEFINER RPCs
  repositories/        # thin Supabase access if needed
  render/              # sharp pipeline (E3) — server only
  tests/
  index.ts             # public barrel only

src/app/…              # orchestration only (consent settings, preview, public card, export route)
```

- Adapters may **read** frozen public projection / ownership public status from player-profile **public** barrels.
- Forbidden: importing player-profile private server internals, stuffing TCG into Share Kit, widening projection.

### 2.3 Domain A — Player Identity Cards (first release)

| Capability | Plan |
|---|---|
| Participation consent | Dedicated writer RPC; ≠ discoverability |
| Active standard card | Exactly **one** active `standard_identity` card per `user_id` |
| Special editions | Schema-ready; product UI deferred to P30.2 unless seeded inactive |
| Private preview | Owner session + participates (or draft) — no discoverability required |
| Public visibility | `participates` **and** `is_discoverable` **and** card/edition active |
| Withdrawal | Hide public endpoints; stop new exports; purge caches; document offline PNG persistence |
| Ownership chrome | Existing public ownership status only |
| Fields on face | Allowlisted projection subset + edition chrome + rarity + cosmetic activity level (if shown) |

### 2.4 Domain B — Playable Game Cards (future, plan-only)

Separate catalog entities (not `tcg_player_cards`):

- Character / tactical / support / event definitions  
- Editions, rarity, collection numbers  
- Gameplay attributes as data (not rules engine)  

**Do not** model game cards as player identity instances. **Do not** implement balance or match rules in E1–E4.

### 2.5 Visual system consumption

- Treat `docs/.../evidence/p30.1-d/` as **immutable reference**.  
- Port tokens/anatomy into `src/styles` / feature CSS in **E1** without editing evidence files.  
- Master **750×1050**, thumb **300×420**, hi-res target **1500×2100**, optional share square separate from Share Kit.

---

## 3. Data model (first Player Identity release)

### 3.1 Table necessity (from P30.1-A)

| Table | First release? | Rationale |
|---|---|---|
| `tcg_card_participation` | **Required** | Explicit consent; cannot overload `is_discoverable` |
| `tcg_editions` | **Required** | Seed `standard-identity-v1`; rarity/edition metadata |
| `tcg_player_cards` | **Required** | Account-bound card instance + lifecycle |
| `tcg_card_artwork` | **Defer soft** | MVP can resolve `player_avatar` via edition `artwork_policy` + live `avatar_path`; add table when curated paths / content hashes needed |
| `tcg_legacy_registry` | **No** | P30.2+ |
| Transfer / holdings | **No** | Extension boundary only |
| XP / activity ledger | **No** | P30.3 |
| Game card definitions | **No** | Future gameplay track |

### 3.2 Proposed schemas (planning sketches — not migrations)

#### `tcg_card_participation`

| Column | Notes |
|---|---|
| `user_id` PK/FK → `app_users` | Owner |
| `participates` boolean not null default false | |
| `consented_at` / `withdrawn_at` timestamptz | Audit |
| `updated_at` | |

#### `tcg_editions`

| Column | Notes |
|---|---|
| `id` uuid PK | |
| `slug` text unique | e.g. `standard-identity-v1` |
| `kind` text/check | `standard_identity` \| `special` \| `legacy` \| (future game kinds in separate catalog) |
| `family` text/check | `identity` (MVP); game family later elsewhere |
| `transferable` boolean default false | MVP always false for standard |
| `rarity_tier` text | common→exclusive cosmetic |
| `display_name`, `season_label` | Copy |
| `artwork_policy` | `player_avatar` \| `curated_licensed` |
| `is_active` boolean | Publish switch |

#### `tcg_player_cards`

| Column | Notes |
|---|---|
| `id` uuid PK | |
| `user_id` FK → `app_users` | Account-bound |
| `edition_id` FK → `tcg_editions` | |
| `status` | `draft` \| `active` \| `suspended` \| `retired` |
| `level` int default 1 | Cosmetic only; no skill meaning |
| `serial_label` text null | Non-blockchain display |
| `content_hash` text null | For PNG cache keys (optional E3) |
| `created_at` / `updated_at` | |

**Unique constraints (normative):**

- One **active** standard-identity card per user:  
  `unique (user_id)` **partial** where `status = 'active'` and edition.kind = `standard_identity`  
  (implement via unique index on `(user_id)` filtered by status + join/check, or enforce in DEFINER mint RPC with `edition.kind` guard — prefer RPC + supporting unique index on `(user_id, edition_id)` where active if multiple specials allowed later).

**MVP enforcement recommendation:** DEFINER `mint_or_activate_standard_identity_card` ensures single active standard; unique `(user_id, edition_id)` where `status = 'active'`.

### 3.3 RLS and RPC design

| Object | Policy |
|---|---|
| `tcg_card_participation` | Owner SELECT; **no** direct client INSERT/UPDATE; writes via DEFINER |
| `tcg_editions` | SELECT active rows for authenticated/anon as needed; writes service/admin only |
| `tcg_player_cards` | Owner SELECT own rows; public read **only** via DEFINER reader |

**RPCs (minimum):**

| RPC | Privilege | Behavior |
|---|---|---|
| `set_tcg_card_participation(p_value boolean)` | authenticated | Session `auth.uid()` only; sets participates + timestamps |
| `get_own_tcg_card_state()` | authenticated | Participation + own card(s) + edition metadata for preview |
| `mint_or_activate_standard_identity_card()` | authenticated | Creates/activates standard card if participates; idempotent |
| `get_public_tcg_identity_card(p_handle text)` | anon + authenticated | Returns allowlisted card DTO **only if** participates ∧ discoverable ∧ card/edition active; else empty/404-equivalent |
| `retire_own_tcg_cards_on_withdrawal()` | called inside participation writer or separate | Sets public-facing cards non-public / retired policy |

Pattern: `revoke all … from public/anon`; grant execute least privilege; never accept `user_id` from client.

### 3.4 Indexes

- `tcg_player_cards (user_id)`  
- `tcg_player_cards (status)` partial where active  
- `tcg_editions (slug)` unique  
- `tcg_editions (is_active)`  
- Participation PK on `user_id`

### 3.5 Consent withdrawal behavior

1. `participates = false`, set `withdrawn_at`.  
2. Public reader returns not-found.  
3. Export routes refuse new mints.  
4. Purge server/CDN cache keys for that `card_id`.  
5. Retain row for audit (prefer status transition over hard delete).  
6. Offline user-held PNGs cannot be recalled — disclose in UX copy.

### 3.6 Account / profile deletion behavior

| Event | Card behavior |
|---|---|
| Profile hard-delete (G1-7) | Retire cards; remove public URLs; purge caches; FK policy TBD (CASCADE vs RESTRICT + pre-delete hook) — **must be designed in migration review** |
| Avatar change | Invalidate `content_hash` / regenerate on next export |
| Handle change | Public URL key changes; old handle 404; refresh snapshot if stored |
| Suspended `app_users` | Public hide; owner preview policy = follow existing suspended gates |

### 3.7 Migration / rollback considerations (when authorized later)

- Additive migrations only; follow P29 DEFINER + revoke/grant style.  
- Seed edition row in same migration or follow-up seed.  
- Rollback: drop RPCs → drop tables (dev); production rollback = disable RPCs + `is_active` false rather than destructive DROP without approval.  
- **Never** touch LMS project; Esports ref only.  
- Generate types into `src/types/database.ts` only after apply authorization.

### 3.8 Out of scope

XP, progression ledger, transferable holdings, game-card tables, blockchain columns.

---

## 4. Security and privacy model

| Gate | Requirement |
|---|---|
| Consent writer | Dedicated DEFINER; separate from discoverability |
| Private preview | Owner session only |
| Public render | participates ∧ is_discoverable ∧ active edition ∧ active card |
| Projection freeze | TCG DTOs built from allowlist; projection key-set tests remain green |
| Forbidden fields | intent, email, BGMI IDs, verification evidence, internal uuids in public PNG metadata |
| Images | Server-resolved allowlisted paths only; no arbitrary remotes; no signed verification URLs |
| Export revocation | Cache purge + endpoint deny on withdrawal |
| Impersonation | Cards only for real `user_id`; no client mint of others’ cards |
| Rarity / level | Cosmetic copy only — never “verified” or “pro rating” |
| Exclusive rarity | No NFT / wallet / transfer implication |

Preserve frozen public player projection unchanged.

---

## 5. Rendering strategy

### 5.1 Hybrid (confirmed from P30.1-A + sharp availability)

| Surface | Tech | Role |
|---|---|---|
| In-app card | React + CSS/SVG frames (P30.1-D anatomy) | Accessible, responsive, reduced-motion |
| Export PNG | **Existing `sharp`** | Deterministic 750×1050 (+ 300×420 thumbs) |
| Share Kit | Untouched client canvas 1080² | Legacy identity share |

### 5.2 Determinism

- Pin font files used by sharp (Oswald/Geist or licensed equivalents) in repo assets.  
- Layout constants shared between React shells and sharp compositor (single source of dimension tokens).  
- Artwork: avatar bytes fetched server-side from Storage path, or curated static assets.  
- Cache key: `(card_id, content_hash, variant)` where hash covers allowlisted fields + art path/version + edition/rarity.

### 5.3 Invalidation triggers

Consent withdraw · card retire · avatar update · handle/display allowlisted field change · edition deactivate · rarity/chrome change.

### 5.4 Accessibility / responsive

- In-app: real text (not image-only); rarity not colour-only (text tag + Exclusive corners).  
- Collection: mobile-first grid per P30.1-D.  
- Exports: alt text / download filename sanitize (reuse Share Kit sanitize patterns).  
- `prefers-reduced-motion` for any foil animation.

### 5.5 Dependency stance

**No new installs** for readiness. If E3 discovers sharp font gaps, prefer bundling font files over paid render APIs. Do not add Keycloak, separate render microservice, or blockchain.

---

## 6. Cost and operational review

| Driver | Qualitative cost | Mitigation |
|---|---|---|
| Postgres tables/RPCs | Low | 3 tables MVP; lean indexes |
| sharp CPU on Vercel | Low–moderate | On-demand + cache; thumb precompute optional |
| Storage | Low | Reuse `public-avatars`; avoid new buckets until curated art requires one |
| Bandwidth | Low–moderate | Cache PNGs; short TTL on public card HTML |
| Ops / legal (legacy) | High later | Keep out of E1–E4 |
| Trading / chain | Excluded | Avoid entirely |

**Prefer:** existing Supabase + Vercel only. **Avoid:** Keycloak, extra backends, paid image APIs, unnecessary buckets, microservices, blockchain.

---

## 7. Phased implementation proposal

### Gate before any phase

1. Explicit human approval to **implement** that phase.  
2. Separate explicit approval to **apply** migrations (E2).  
3. Do not mutate P30.1-A–D evidence.  
4. Preserve dirty worktree; no drive-by commits.

---

### P30.1-E1 — Design-system implementation

| | |
|---|---|
| **Scope** | Port P30.1-D tokens, Identity + Game React shells, rarity frames, card back component into `features/tcg` (UI only). Fictional/mock data fixtures. No DB. |
| **Deps** | P30.1-D approval (done) |
| **Risks** | Drift from evidence; accidental Share Kit edits |
| **Acceptance** | Story/fixture pages or isolated routes match anatomy; Identity ≠ Game visually; six rarities distinguishable; logo unrecoloured; a11y basics; evidence docs untouched |
| **Tests** | Component/unit for rarity class maps; snapshot or Playwright visual smoke against fixtures; lint isolation (no player-profile private imports) |

---

### P30.1-E2 — Player identity card registry and consent

| | |
|---|---|
| **Scope** | Migrations for participation + editions + player_cards; DEFINER RPCs; settings consent UX; owner preview data path; kill switch `TCG_IDENTITY_WRITES_ENABLED` |
| **Deps** | E1 shells helpful but can parallelize domain types; **migration apply authorization required** |
| **Risks** | Consent confused with discoverability; unique constraint bugs; projection leakage |
| **Acceptance** | Opt-in/out works; one active standard card; public RPC 404 without both gates; owner preview works while undiscoverable; projection tests still green; no game-card tables |
| **Tests** | Zod schema tests; RPC security SQL tests (revoke/grant, auth.uid); integration: consent matrix; freeze tests unchanged |

---

### P30.1-E3 — Rendering and PNG exports

| | |
|---|---|
| **Scope** | sharp master + thumbnail export; content hash; cache + purge on withdrawal; public/owner export routes; allowlisted art resolution |
| **Deps** | E2 registry + consent |
| **Risks** | Font licensing; CPU spikes; avatar CORS vs server fetch mistakes; nondeterminism |
| **Acceptance** | Deterministic 750×1050 PNG; thumb 300×420; withdraw blocks export + purges cache; no private fields in pixels/metadata; Share Kit unchanged |
| **Tests** | Golden PNG hash tests with fixtures; security tests rejecting remote URLs; withdrawal purge test; no-forbidden-field tests (Share Kit pattern) |

---

### P30.1-E4 — Collection experience

| | |
|---|---|
| **Scope** | Owner collection grid (desktop/mobile), filters, empty/locked states, detail view wiring to E1 components + E2 data. Public collection listing **optional** and must respect gates. |
| **Deps** | E1 + E2; E3 for thumbnails preferred |
| **Risks** | Scope creep into marketplace; exposing non-participating players |
| **Acceptance** | Matches P30.1-D collection UX intent; locked/empty honest; no gameplay inventory |
| **Tests** | UI state tests; authorization: owner vs anon; responsive Playwright smoke |

---

### Future — P30.2 Curated legacy and special editions

Licensed artwork, legacy registry, special edition mint under admin approval. Still no trading.

### Future — P30.3 Activity progression

Server-attested XP ledger; cosmetic level only; abuse caps (per P30.1-A §3).

### Future — Gameplay design + playable TCG

Separate Domain B catalog, rules design, then implementation. Not scheduled under E1–E4.

---

## 8. Testing strategy (cross-cutting)

| Lane | Focus |
|---|---|
| Unit | Schemas, allowlists, rarity maps, DTO builders, forbidden-key guards |
| Integration (embedded-postgres) | RLS + DEFINER RPCs, consent matrix, single active card |
| Static security | Kill switch defaults OFF; no service-role in client paths; migration SQL audits |
| Projection freeze | Existing public-projection tests must remain green |
| Visual | Playwright against E1 fixtures; compare to P30.1-D evidence as reference (not overwrite) |
| Export | Deterministic sharp hashes; withdrawal denial |

Never run watch-mode as the quality gate. Never hit LMS Supabase.

---

## 9. Risks and unresolved decisions

### Risks

| Risk | Mitigation |
|---|---|
| Consent UX confused with directory opt-in | Separate copy + separate RPC + settings section |
| Sharp cold-start / CPU | Cache aggressively; optional queue later only if metrics demand |
| Avatar-as-art looks weak vs P30.1-D full-bleed illustrations | Product: Phase 1 avatar portrait treatment; curated art in P30.2 |
| Handle change breaks shared links | Public fetch by handle; document; optional stable card id route later |
| Offline PNG after withdrawal | Explicit UX disclosure |
| Scope bleed into game cards | Hard phase gates; no game tables in E2 |

### Unresolved (need product lock before/during E2)

1. Public pages: confirm **both** participation **and** discoverability (recommended).  
2. Withdrawal: tombstone vs keep `active` but non-public — recommend status `retired` or keep active + gate on participates.  
3. Show cosmetic level on public PNG in MVP, or owner-only until P30.3?  
4. Keep 1080 Share Kit forever alongside 5:7 TCG export? (recommend yes)  
5. Profile delete FK: CASCADE retire vs pre-delete service hook.  
6. When to introduce `tcg_card_artwork` vs edition policy alone.  
7. Admin role for special/legacy — Super Admin only?

---

## 10. Explicit implementation gates

| Gate | Required before |
|---|---|
| **G0** Human approval of this readiness plan | Any E1 code |
| **G1** Approval to implement E1 (UI only) | `features/tcg` components |
| **G2** Approval to implement E2 **and** separately to **apply** migration | Schema / RPCs |
| **G3** Approval for E3 export routes in deployed envs | sharp PNG endpoints |
| **G4** Approval for E4 collection product surface | Collection routes |
| **G5** Explicit P30.2 / P30.3 / gameplay kickoff | Those phases |

Until a gate is granted: **STOP — plan only.**

---

## 11. Safety confirmation (this phase)

- No production application changes  
- No migrations created or applied  
- No Supabase / Storage / auth / env changes  
- No Share Kit or projection changes  
- No packages installed  
- No stage / commit / push / deploy  
- P30.1-A–D evidence left unchanged  
- Dirty unrelated worktree preserved  

---

## 12. Recommendation

1. **Approve this readiness plan (G0).**  
2. Start **P30.1-E1** only after G1: implement visual shells + tokens in `src/features/tcg` with fixtures, zero DB.  
3. Sequence **E2 → E3 → E4** with separate migration-apply authorization at E2.  
4. Keep Playable Game Cards as a **documentation boundary** until a dedicated gameplay design phase.  
5. Do not begin coding, migrations, or P30.2 until explicitly approved.

**STOP.** No implementation in this phase.
