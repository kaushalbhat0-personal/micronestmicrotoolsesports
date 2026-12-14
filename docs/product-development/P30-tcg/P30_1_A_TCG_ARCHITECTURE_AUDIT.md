# P30.1-A — FRAGIX TCG Architecture Audit

**Date:** 2026-12-14  
**Mode:** Architecture and visual-benchmark foundation only. **No** implementation, migration apply, asset generation into the repository, commit, push, or deployment.  
**Repository:** `kaushalbhat0-personal/micronestmicrotoolsesports`  
**Branch (verified):** `feat/organiser-verification-discord`  
**HEAD (verified):** `5dda71edcb52de61b4663d0bda74547cd4788afc`  
**Supabase project:** `knniommcyyhbyiwljisk`  
**Remote migration head (context):** `20261214000002`  
**Companion:** `P30_1_B_VISUAL_BENCHMARK_SPEC.md` (design specification only — not implementation approval)

Personal identifiers, credentials, tokens, and private evidence are omitted.

---

## Verdict

**PASS**

FRAGIX has a clear identity, consent, public-projection, avatar, and Share Kit foundation on which a TCG layer can sit without duplicating player accounts. No achievement/XP system exists yet (greenfield). Card participation consent must be designed as a **separate** control from directory discoverability. Client Share Kit PNG is a useful precedent but is not sufficient alone for deterministic collectible export; a hybrid (accessible in-app + server PNG) is recommended. Locked product decisions (hybrid ownership, curated legacy, activity XP) are compatible with the stack if MVP scope stays non-transferable and non-blockchain.

---

## Locked product decisions (accepted)

| Decision | Implication |
|---|---|
| Hybrid ownership | Standard identity cards account-bound; special editions may become transferable later; **no trading in P30.1** |
| Curated legacy | FRAGIX publishes only with likeness/artwork authorization; no auto-inclusion |
| Activity progression | Server-attested platform events only; competitive skill stays separate; no paid competitive advantage |
| No blockchain / NFT / payments in MVP | Ownership is a database relation, not a wallet |

---

## 1. Existing architecture findings (Workstream A)

Evidence is **confirmed** unless marked hypothesis.

### 1.1 Player identity and authentication

| Layer | Evidence | Confirmed behavior |
|---|---|---|
| Identity anchor | `supabase/migrations/20261110000003_g1_identity_anchor.sql` → `public.app_users` | `id` = `auth.users.id`; status `active\|suspended` |
| Bootstrap | `ensureAppUser` → RPC `ensure_app_user` | Lazy, session-bound; no client-supplied user id |
| Profile | `player_profiles.user_id` 1:1 → `app_users` | Canonical player profile |
| Session | `src/lib/supabase/server.ts` + `client.auth.getUser()` | Cookie SSR; no generic `requireUser` helper for players |
| Recovery | `src/lib/auth/recovery*.ts`, `/forgot-password`, `/reset-password`, `/auth/callback` | P29.1 recovery gate |
| Portals | `src/features/account-identity/domain/capabilities.ts` | Separate player vs organiser workspaces |

**Constraint:** Never create a second player account or accept user ids from the browser for identity binding.

### 1.2 Player profile and BGMI game profile

| Concern | Evidence |
|---|---|
| Profile CRUD | `src/features/player-profile/server/player-profile.ts` |
| Game profiles | `player_game_profiles`; `server/game-profile.ts` |
| Completeness | `player_profile_is_complete` — handle + display_name + (avatar∨bio) + ≥1 game profile; **not** verification |
| BGMI ownership | `player_bgmi_ownership_cases`; private bucket `private-verification` |
| Public ownership badge | RPC `get_player_bgmi_ownership_public_status` → `{ handle, ownership_reviewed, status_label }` |

### 1.3 Discoverability and consent

| Concern | Evidence |
|---|---|
| Master flag | `player_profiles.is_discoverable` (default false) |
| Writer | DEFINER RPC `set_player_discoverability` (`server/consent.ts`) |
| Directory | `search_player_directory`, `get_player_by_handle` — consent + completeness (+ registry ownership gate for search) |
| Frozen public columns | `PUBLIC_PROJECTION_COLUMNS` (12 fields) in `domain/public-projection.ts` |

**Important for TCG:** Directory discoverability ≠ card participation. Product requires a **separate** card-participation consent (see §6).

### 1.4 Avatar / storage

| Bucket | Role |
|---|---|
| `public-avatars` | Owner path `{uid}/avatar.{ext}`; public SELECT; 512KB; png/jpeg/webp |
| `public-entity-media` | Entity media |
| `private-verification` | Ownership evidence; signed URLs only |

Avatar API: `server/avatar.ts`. Evidence must never enter public buckets. Avatar upload comments forbid inventing parallel avatar buckets.

### 1.5 Public profile rendering

| Route | Role |
|---|---|
| `/players` | Directory |
| `/players/[handle]` | Force-dynamic public profile; 404-equivalence for private/missing |
| Owner | `/workspace/player`, `/settings/profile` |

Presentation uses projection-shaped DTOs only for others’ data.

### 1.6 Design system and brand

| Source | Values |
|---|---|
| `src/app/globals.css` `@theme` | Arena `#0A0E14`, saffron `#FF9933`, green `#138808`, navy `#000080` |
| `src/config/brand.ts` | `FRAGIX_BRAND` aligned with CSS |
| Logo | `src/components/brand/fragix-logo.tsx` → `/assets/Logo/fragix-logo.png` (never recolour) |
| Typography | Display Oswald stack; body Geist |

### 1.7 Existing “card” surfaces (not TCG)

| Surface | Path | Notes |
|---|---|---|
| Share Kit player PNG | `src/lib/share-kit/*`, `drawPlayerShareCard` | Client canvas, **1080×1080**, tone `"player"` |
| Share model | `features/player-profile/share/player-card-model.ts` | Allowlists projection; forbids intent/private keys |
| UI cards | Directory/team/tournament cards | Layout chrome, not collectibles |
| Badge | `components/ui/badge.tsx` + ownership_reviewed | Not achievements |

**Not confirmed in codebase:** achievement tables, XP ledger, collectible inventory, trading, TCG packs — treat as greenfield.

### 1.8 Migration / RLS conventions

Recent P29 pattern (reuse for TCG migrations when authorized later):

- Additive `CREATE OR REPLACE` DEFINER RPCs.
- `revoke all … from public/anon`; grant least privilege.
- Session `auth.uid()` only; no client-supplied identity.
- Freeze public RPC shapes; never silently widen projection.
- Separate writers for private columns (intent precedent).

### 1.9 Next.js rendering and images

| Finding | Evidence |
|---|---|
| Next | `16.4.6` App Router; React 19 |
| `sharp` | Already in `package.json` dependencies |
| `next.config.ts` | No `images.remotePatterns` block today |
| Avatars / logo | Often `next/image` with `unoptimized` |
| Share Kit | Browser canvas → PNG blob download |

### 1.10 Private intent

`player_kind` / `team_situation` are owner-private (P29.3-B). Excluded from public RPCs, Share Kit, and projection tests. TCG must not expose intent on cards.

### 1.11 Reusable modules vs constraints

**Reuse**

- `app_users` / `player_profiles` / `ensureAppUser` / `getOwnProfile`
- Frozen public projection + ownership public status
- `public-avatars` paths and safe URL helpers (`isShareablePortraitUrl`)
- Brand tokens + Fragix mark
- Share Kit font/portrait helpers as reference (not sole production renderer)
- DEFINER RPC + revoke/grant migration style

**Do not duplicate / do not break**

- Second identity table or parallel “player account”
- Base-table reads of other users’ profiles
- Widening frozen 12-column public projection for TCG metadata
- Putting private intent, BGMI IDs, or ownership evidence on public cards
- New avatar Storage buckets without explicit authorization
- Client-awarded XP

---

## 2. Recommended domain model (Workstream B)

### 2.1 Minimum viable model (MVP — target P30.1-C / P30.2)

Implement only what unlocks first identity cards + safe public render/export. Defer ledger, legacy publishing pipeline, and transfer tables until later phases.

| Entity | MVP? | Purpose |
|---|---|---|
| `tcg_card_participation` | **Yes** | Explicit opt-in for card mint/render/share (≠ discoverability) |
| `tcg_editions` | **Yes** | Catalog of edition types (standard identity, special, future legacy) |
| `tcg_player_cards` | **Yes** | Account-bound instance linking `user_id` → edition |
| `tcg_card_artwork` | Soft-yes | Approved artwork references (avatar path or curated asset path) |
| `tcg_legacy_registry` | Design-only now | Curated legend subjects + permission evidence |
| `tcg_card_ownership` (transferable) | Extension boundary only | Future special-edition holders |
| `tcg_activity_events` / XP ledger | P30.3 | Progression |
| `tcg_progression_state` | P30.3 | Cosmetic level / unlocks |

### 2.2 Entity sketches

#### A. `tcg_card_participation` (or columns on a TCG-owned table, not public projection)

| Field | Notes |
|---|---|
| `user_id` PK/FK → `app_users` | Owner |
| `participates` boolean | Explicit card consent |
| `consented_at` / `withdrawn_at` | Audit |
| `updated_at` | |

- **Ownership:** row owner = player.  
- **Visibility:** owner + server; never public RPC field dump.  
- **RLS:** owner SELECT; writes via DEFINER RPC only.  
- **Server-only write:** yes (`set_tcg_card_participation`).  
- **Policy:** withdrawing consent stops **new** public card renders/shares and hides public card pages; document retention of previously downloaded PNGs (user-held copies cannot be recalled).

#### B. `tcg_editions`

| Field | Notes |
|---|---|
| `id` | UUID |
| `slug` | Stable key, e.g. `standard-identity-v1` |
| `kind` | `standard_identity` \| `special` \| `legacy` (enum) |
| `transferable` | boolean default false (MVP always false for standard) |
| `display_name`, `season_label` | Copy |
| `rarity_tier` | Cosmetic enum (common → legend); **not** verification |
| `artwork_policy` | `player_avatar` \| `curated_licensed` |
| `is_active` | Publish switch |

- **Ownership:** platform/admin.  
- **Visibility:** public catalog of active editions (metadata only).  
- **RLS:** public/authenticated SELECT for active rows; writes service/admin only.

#### C. `tcg_player_cards` (canonical identity card instance)

| Field | Notes |
|---|---|
| `id` | UUID |
| `user_id` | FK → `app_users` — **account-bound** |
| `edition_id` | FK → `tcg_editions` |
| `status` | `draft` \| `active` \| `suspended` \| `retired` |
| `level` | Cosmetic activity level (starts 1); **not** skill |
| `serial_label` | Optional display serial (non-blockchain) |
| `created_at` / `updated_at` | |

- **Relationships:** exactly one active standard-identity card per user (MVP).  
- **Ownership:** bound to account; not transferable.  
- **Visibility:** public card page/export only if `participates` + profile rules + edition active + card active.  
- **RLS:** owner SELECT; public via DEFINER reader RPC that re-checks consent + active status.  
- **Server-only write:** mint/update via DEFINER; never client INSERT of arbitrary cards.  
- **Identity rule:** references existing `user_id`; never duplicates player identity data beyond denormalized render snapshot if needed.

**Render snapshot (optional later):** if export must survive handle changes, store a server-built snapshot of allowlisted public fields at mint/refresh time — still no private fields.

#### D. `tcg_card_artwork`

| Field | Notes |
|---|---|
| `card_id` or `edition_id` | Scope |
| `source` | `public_avatars_path` \| `curated_object_path` |
| `path` / content hash | No arbitrary remote URLs |
| `license_ref` | Required for curated/legacy |

#### E. `tcg_legacy_registry` (design now; implement with P30.2+ curated flow)

| Field | Notes |
|---|---|
| Subject legal name / public display name | Separate fields |
| Permission evidence refs | Private storage |
| Approval status | draft → approved → revoked |
| Licensed artwork refs | |
| Edition provenance | Who approved, when |

No automatic inclusion from popularity or community nomination without approval.

#### F. Transferable editions — extension boundary only

Future table sketch (do **not** implement in P30.1):

- `tcg_edition_holdings (holder_user_id, card_instance_id, acquired_at, acquisition_type)`
- Transfer RPC with audit log; marketplace out of scope indefinitely until product re-lock
- Standard identity cards remain non-transferable forever under current lock

No wallets, chain ids, or token ids in schema.

### 2.3 Identity card rules (normative)

1. Card references existing FRAGIX `user_id` / profile — no duplicate account.  
2. Standard identity cards are account-bound.  
3. Rarity ≠ verification; level ≠ competitive skill.  
4. Public render/share requires **card participation consent** (and edition/card active).  
5. Discoverability may remain independent (player can be undiscoverable in directory but still opt into a private card view — product should decide; **recommendation:** public TCG pages require both participation consent **and** either discoverability or an explicit “public card page” flag tightly scoped to TCG).  
6. Ownership-reviewed badge may appear only via existing public ownership status RPC — never invent a stronger claim.

**Recommendation on discoverability intersection:**  
Public TCG card URL requires `tcg_card_participation.participates = true` **and** `is_discoverable = true` (or equivalent explicit public-card flag). Owner can always preview privately when participated. This prevents secret “shadow profiles” while keeping consent separate.

### 2.4 What not to auto-implement

Do not create every entity above in the first migration. First authorized schema (future P30.1-C/P30.2) should prefer:

1. participation consent  
2. editions catalog (seed `standard-identity-v1`)  
3. player card instance  
4. DEFINER readers/writers  

---

## 3. Activity progression architecture (Workstream C)

Greenfield. Competitive stats / tournament results stay independent.

### 3.1 Principles

- XP only from **server-side** allowlisted events.  
- No browser “award XP” endpoint that trusts client payloads.  
- Idempotent event ids; duplicate delivery does not double-credit.  
- Cosmetic unlocks only; no paid competitive advantage.  
- Private intent never influences XP eligibility.

### 3.2 Proposed allowlist (initial categories)

| Category | Example triggers (server-confirmed) | Notes |
|---|---|---|
| `profile_completed` | Completeness true first time | One-shot |
| `discoverability_enabled` | Consent RPC success | One-shot / revocable no clawback of XP |
| `ownership_approved` | Moderation approve transition | One-shot per case id |
| `team_created` | Team writer success | Cap per period |
| `tournament_listed_approved` | Organiser listing approved | Cap |
| `daily_active` | Authenticated meaningful action | Hard daily cap |
| `moderation_helpful` | Future; not in MVP | |

Explicitly **excluded:** client page views, raw click counts, arbitrary form posts, self-reported ranks, paid boosts.

### 3.3 Ledger model (P30.3)

| Entity | Role |
|---|---|
| `tcg_activity_events` | Append-only: `id`, `user_id`, `category`, `source_ref`, `idempotency_key`, `xp_delta`, `created_at`, `created_by_service` |
| Unique | `(user_id, idempotency_key)` or `(category, source_ref)` |
| `tcg_progression_state` | Derived: `xp_total`, `level`, `updated_at` |

**Write path:** domain service after successful authoritative mutation → insert event (same transaction or transactional outbox) → recompute level.  
**Abuse:** rate limits per category; anomaly review; never trust `xp_delta` from client.  
**Audit:** append-only; corrections via compensating negative events (no silent UPDATE of history).

### 3.4 Level curve (proposal)

- Levels are cosmetic card chrome (frame trim, foil intensity).  
- Example: soft curve `level = floor(sqrt(xp_total / K)) + 1` with documented K.  
- Unlock table maps level → cosmetic keys only.

### 3.5 Independence from competitive skill

Card level must never be labeled as rank, MMR, or “pro rating.” UI copy: “Activity level” / “Collection progress.”

---

## 4. Rendering recommendation (Workstream D)

### 4.1 Comparison

| Approach | Pros | Cons | Fit |
|---|---|---|---|
| Client canvas (current Share Kit) | Already shipped; zero server cost | Font/CORS variance; less deterministic; harder a11y | Keep for legacy Share Kit; not sole TCG authority |
| Server SVG | Crisp vectors; cacheable | Portrait compositing + fonts still hard; PNG still needed for share | Good intermediate template |
| Server PNG (`sharp`) | Deterministic; already depended; CDN-cacheable | CPU cost; need font files in deploy | **Primary export** |
| Hybrid | Accessible HTML/SVG in-app + server PNG export | Two surfaces to keep in sync | **Recommended** |

### 4.2 Recommendation

**Hybrid rendering**

1. **In-app:** React card component (accessible text, focusable details, reduced-motion). Data from DEFINER reader.  
2. **Share/export PNG:** Server route or Server Action that composes with `sharp` (or SVG→PNG) from allowlisted fields + approved artwork paths only.  
3. **Determinism:** Pin font files in repo (`public` or `assets/fonts`); same layout constants as visual benchmark.  
4. **Images:** Only `public-avatars` object paths or curated Storage paths resolved server-side; reject arbitrary external URLs (extend `isShareablePortraitUrl` discipline).  
5. **Caching:** Cache PNG by `(card_id, content_hash, variant)`; purge on consent withdraw / artwork change / handle refresh.

Cost: moderate CPU on export; keep generation on-demand with cache. Cheapest maintainable path vs fighting cross-browser canvas parity.

### 4.3 Proposed dimensions (see P30.1-B for full visual rules)

| Variant | Size | Aspect |
|---|---|---|
| Master collectible | 750 × 1050 px | 5:7 |
| Share square (legacy-compatible) | 1080 × 1080 px | 1:1 optional export |
| Collection thumbnail | 300 × 420 px | 5:7 |
| Open Graph | 1200 × 630 px | optional later |

---

## 5. Consent, ownership, and privacy boundaries (Workstreams B + F)

| Topic | Boundary |
|---|---|
| Directory discoverability | Existing `is_discoverable` — unchanged contract |
| Card participation | **New** explicit consent; required for public TCG render/export |
| Withdrawal | Immediate hide of public card endpoints; stop new PNG mint; document that offline copies may persist |
| Legacy likeness | Curated + permission evidence in private storage; no unauthorized generation |
| Public card fields | Allowlist derived from projection + edition chrome + ownership badge; never intent, emails, BGMI IDs, evidence |
| Account deletion | Retire cards; remove public URLs; purge cached PNGs; retain minimal audit as legally required |
| Impersonation | Cards only for real `user_id`; legacy subjects cannot claim login without separate account link policy |
| Counterfeit | Signed/exported assets should watermark FRAGIX + handle; no “official NFT” claims |
| XP farming | Server allowlist + idempotency + caps |
| Transfers | Not in P30.1; future holding table only for `transferable` editions |

---

## 6. Cost and complexity

| Area | Estimate |
|---|---|
| MVP schema + RPCs | Low–moderate (3–4 tables/RPCs) |
| Hybrid renderer | Moderate (layout parity + font packing + sharp pipeline) |
| Consent UX | Low (settings toggle + copy) |
| Progression ledger | Moderate (event instrumentation discipline) |
| Legacy pipeline | High (legal ops, private evidence, moderation UI) |
| Trading/marketplace | Out of scope — high legal/abuse cost |

Prefer extending `src/features/tcg/` (new feature slug) with `app/` orchestration-only routes; do not stuff TCG into `player-profile` internals beyond consent/adapters.

---

## 7. Phased roadmap (Workstream G)

| Phase | Goal | Depends on | Acceptance (summary) |
|---|---|---|---|
| **P30.1-B** | Visual benchmark approval | This audit + `P30_1_B` spec | Design sign-off on 5 card archetypes; asset list approved; **no code required** |
| **P30.1-C** | First player card + PNG | 1-B approval; participation consent; edition seed; hybrid render | Owner can opt in; preview card; export PNG; public rules enforced; no XP; no legacy real persons |
| **P30.2** | Registry + collection | 1-C | Collection UI; edition catalog; optional curated legacy **with** license records; still no trading |
| **P30.3** | Activity progression | 1-C + event hooks | Server ledger; cosmetic levels; abuse tests; no paid power |
| **P30.4** | TCG game design / battle | 2 + 3 + product lock | Rules design + prototype; still account-bound standards |
| **P30.5** | Multiplayer / competitive modes | 4 | Matchmaking etc.; transferable specials only if re-locked |

### P30.1-B acceptance

- Benchmark frames agreed (dimensions, typography, rarity, verification seal placement).  
- Fictional mockups only.  
- Asset list approved before any repo art beyond placeholders.

### P30.1-C acceptance

- Migrations authorized and applied separately.  
- Consent separate from discoverability.  
- PNG deterministic across deploy regions.  
- Projection/privacy tests still green.  
- No XP, trading, wallets, or real legacy likenesses.

---

## 8. Unresolved questions

1. Must public TCG pages require **both** card participation and directory discoverability, or participation alone? (**Recommend both.**)  
2. On consent withdrawal: purge CDN/cache only, or also tombstone card rows?  
3. May card level appear on public PNG, or owner-only until P30.3 UX review?  
4. Square 1080 Share Kit compatibility export — keep forever or deprecate after 5:7 ships?  
5. Who is the admin role for legacy approvals — existing Super Admin only?  
6. Should special transferable editions ever bind to the same `tcg_player_cards` table or a separate holdings model? (**Recommend separate holdings.**)  
7. Is community nomination in-product in P30.2 or ops-only spreadsheet until then?

---

## 9. Deliverables checklist

| Deliverable | Status |
|---|---|
| Architecture audit (this file) | Complete |
| Visual benchmark spec | `P30_1_B_VISUAL_BENCHMARK_SPEC.md` |
| Code / migrations / assets / commit / push / deploy | **Not started — out of scope** |

---

## 10. Stop boundary

This phase stops at documentation. No schema changes, no feature flags, no Storage policy edits, no real-player legacy cards, no unauthorized photographs, no blockchain.
