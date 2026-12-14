# P30.2-A — Collectibles Data Model

**Date:** 2026-12-15  
**Mode:** Proposed schema design only. **Not** a migration. Do not apply.  
**Depends on:** Applied P30.1-E2 (`tcg_*`), G1 identity, P9 tournaments (listing only), P14 teams.

---

## 1. Design principles

1. **One subject, many faces** — community and historical players share `collectible_subjects`.  
2. **No duplicate FRAGIX identity** — community subjects reference `app_users`; they do not copy profile rows.  
3. **XOR linkage** — a subject is either linked to a user, a historical player, or (temporarily) both only during controlled merge.  
4. **Provenance over assertion** — statistics require source + method + verification state.  
5. **Separate event catalog** — curated `esports_events` ≠ FRAGIX `tournaments` listings.  
6. **Non-transferable** — no holdings/trading tables.  
7. **Edition chrome ≠ skill** — rarity describes product edition, not player MMR.

---

## 2. Entity-relationship overview

```mermaid
erDiagram
  APP_USERS ||--o| COLLECTIBLE_SUBJECTS : "community link"
  HISTORICAL_PLAYERS ||--o| COLLECTIBLE_SUBJECTS : "tribute link"
  COLLECTIBLE_SUBJECTS ||--o{ IDENTITY_CLAIMS : has
  COLLECTIBLE_SUBJECTS ||--o{ SUBJECT_MERGE_CANDIDATES : has
  COLLECTIBLE_SUBJECTS ||--o{ COLLECTIBLE_PUBLICATIONS : has
  COLLECTIBLE_EDITIONS ||--o{ COLLECTIBLE_PUBLICATIONS : editions
  TCG_PLAYER_CARDS ||--o| COLLECTIBLE_PUBLICATIONS : "optional community instance"
  HISTORICAL_PLAYERS ||--o{ LIKENESS_PERMISSIONS : requires
  COLLECTIBLE_PUBLICATIONS ||--o{ PUBLICATION_VERSIONS : versions
  ESPORTS_EVENTS ||--o{ EVENT_PARTICIPATIONS : has
  COLLECTIBLE_SUBJECTS ||--o{ EVENT_PARTICIPATIONS : participates
  ESPORTS_EVENTS ||--o{ EVENT_TEAMS : has
  EVENT_TEAMS ||--o{ EVENT_ROSTER_SLOTS : has
  EVENT_PARTICIPATIONS ||--o{ MATCH_STAT_FACTS : optional
  DATA_SOURCES ||--o{ PROVENANCE_LINKS : cites
  PROVENANCE_LINKS }o--|| MATCH_STAT_FACTS : supports
  PROVENANCE_LINKS }o--|| EVENT_PARTICIPATIONS : supports
  COLLECTIBLE_SUBJECTS ||--o{ SUBJECT_ACHIEVEMENTS : earns
```

---

## 3. Proposed tables

For each table: purpose, PK, FKs, constraints, RLS, public/private fields, write authority.

### 3.1 `collectible_subjects`

| | |
|---|---|
| **Purpose** | Canonical collectible subject (who the card is about) |
| **PK** | `id uuid` |
| **FKs** | `user_id → app_users(id)` nullable; `historical_player_id → historical_players(id)` nullable |
| **Constraints** | `kind in ('community','historical')`; CHECK: community ⇒ `user_id NOT NULL`; historical ⇒ `historical_player_id NOT NULL`; UNIQUE(`user_id`); UNIQUE(`historical_player_id`); `slug` unique |
| **RLS** | Enable; no anon/authenticated direct access |
| **Public fields** | None via table — only via DEFINER readers |
| **Private fields** | All columns |
| **Write authority** | Super Admin DEFINER RPCs; system job may auto-create community subject on first eligible mint (optional, later) |

### 3.2 `historical_players`

| | |
|---|---|
| **Purpose** | Curated players who may never register on FRAGIX |
| **PK** | `id uuid` |
| **FKs** | none required |
| **Constraints** | `display_name` 1–80; optional `known_as[]`; `status in ('draft','active','merged','retired')`; no `auth` FK |
| **RLS** | Enable; deny client roles |
| **Public fields** | Via publication reader only: display_name, known_as, short_bio (allowlisted) |
| **Private fields** | curator notes, internal tags, merge_target_id |
| **Write authority** | Super Admin only |

### 3.3 `identity_claims`

| | |
|---|---|
| **Purpose** | Claim that a FRAGIX user is the same person as a historical subject |
| **PK** | `id uuid` |
| **FKs** | `subject_id → collectible_subjects`; `claimant_user_id → app_users` |
| **Constraints** | `status in ('pending','accepted','rejected','withdrawn')` |
| **RLS** | Claimant SELECT own; Super Admin all |
| **Public fields** | None |
| **Private fields** | All |
| **Write authority** | Claimant create/withdraw via session RPC; Super Admin decide |

### 3.4 `subject_merge_candidates`

| | |
|---|---|
| **Purpose** | Duplicate detection workspace before merge |
| **PK** | `id uuid` |
| **FKs** | `left_subject_id`, `right_subject_id` → subjects |
| **Constraints** | `left_subject_id <> right_subject_id`; UNIQUE pair (ordered) |
| **RLS** | Super Admin only |
| **Write authority** | Super Admin / scoring job |

### 3.5 `collectible_editions`

| | |
|---|---|
| **Purpose** | Edition catalog for collectible faces (tribute seasons, legacy sets) |
| **PK** | `id uuid` |
| **FKs** | optional none |
| **Constraints** | Unique `slug`; `kind in ('standard_identity','tribute','legacy','special')`; `transferable = false` for MVP; rarity enum (chrome only) |
| **RLS** | SELECT active to anon/authenticated; writes Super Admin |
| **Public fields** | slug, display_name, kind, rarity_tier, season_label (if active) |
| **Private fields** | internal_notes |
| **Write authority** | Super Admin |
| **Relation to `tcg_editions`** | **Open decision:** (A) extend `tcg_editions.kind` and reuse one catalog, or (B) keep `collectible_editions` and FK community publications to `tcg_editions`. **Recommend (A)** for DRY if kinds stay compatible. |

### 3.6 `collectible_publications`

| | |
|---|---|
| **Purpose** | Published collectible face for a subject+edition (canonical record for gallery/detail/PNG) |
| **PK** | `id uuid` |
| **FKs** | `subject_id → collectible_subjects`; `edition_id → collectible_editions` or `tcg_editions`; optional `tcg_card_id → tcg_player_cards` |
| **Constraints** | UNIQUE(`subject_id`,`edition_id`) where status active; `status in ('draft','in_review','published','retired','revoked')`; `content_hash` nullable until render |
| **RLS** | Deny client table access |
| **Public fields** | Only via allowlist RPC when `published` + gates |
| **Private fields** | curator_notes, rejection_reason |
| **Write authority** | Super Admin for tribute; community path may auto-sync from TCG mint under policy |

### 3.7 `publication_versions`

| | |
|---|---|
| **Purpose** | Immutable content snapshots (caption fields, art path, hash) for audit + PNG reproducibility |
| **PK** | `id uuid` |
| **FKs** | `publication_id → collectible_publications` |
| **Constraints** | Monotonic `version_n`; immutable rows (no UPDATE) |
| **RLS** | Deny client |
| **Write authority** | DEFINER on publish/correct |

### 3.8 `likeness_permissions`

| | |
|---|---|
| **Purpose** | Name / portrait / artwork authorization for historical (and optional community override) |
| **PK** | `id uuid` |
| **FKs** | `subject_id → collectible_subjects`; `reviewed_by → app_users` |
| **Constraints** | `scope in ('name','likeness','artwork','tribute_publication')`; `status in ('draft','approved','expired','revoked','denied')`; `expires_at` nullable |
| **RLS** | Deny client; evidence paths never granted to anon |
| **Public fields** | None (may expose boolean `tribute_authorized` via DEFINER only) |
| **Private fields** | evidence_storage_path, reviewer notes, counterparty |
| **Write authority** | Super Admin |

### 3.9 `esports_events`

| | |
|---|---|
| **Purpose** | Curated historical/current competitive events for tribute stats |
| **PK** | `id uuid` |
| **FKs** | `game_key → games`; optional `fragix_tournament_id → tournaments` |
| **Constraints** | Unique slug; date range checks; `status in ('draft','published','retired')` |
| **RLS** | Deny client writes; public via DEFINER when published |
| **Public fields** | name, game, region, dates, organizer_label |
| **Private fields** | curator notes, raw source bundle refs |
| **Write authority** | Super Admin |
| **Note** | Do **not** reuse `tournaments.lifecycle` for curated history |

### 3.10 `esports_event_teams`

| | |
|---|---|
| **Purpose** | Teams as they appeared in an event (may not equal FRAGIX `teams`) |
| **PK** | `id uuid` |
| **FKs** | `event_id → esports_events`; optional `fragix_team_id → teams` |
| **Constraints** | Unique (event_id, team_slug_in_event) |
| **RLS** | Deny client writes |
| **Write authority** | Super Admin |

### 3.11 `event_roster_slots`

| | |
|---|---|
| **Purpose** | Roster membership over a time window within an event/team |
| **PK** | `id uuid` |
| **FKs** | `event_team_id → esports_event_teams`; `subject_id → collectible_subjects` |
| **Constraints** | Role text limited enum; overlapping window checks soft (application) |
| **Write authority** | Super Admin |

### 3.12 `event_participations`

| | |
|---|---|
| **Purpose** | Subject participated in event (with or without team) |
| **PK** | `id uuid` |
| **FKs** | `event_id`, `subject_id`; optional `event_team_id` |
| **Constraints** | UNIQUE(event_id, subject_id) |
| **Write authority** | Super Admin |

### 3.13 `match_stat_facts` (optional phase)

| | |
|---|---|
| **Purpose** | Atomic match-level facts (appearances, eliminations, damage, etc.) |
| **PK** | `id uuid` |
| **FKs** | `participation_id → event_participations` |
| **Constraints** | `stat_key` allowlisted; `stat_value` numeric/text with type tag; `verification_state in ('verified','estimated','incomplete','unavailable','disputed')` |
| **Rule** | Display only if verification_state ∈ allowed set for surface |
| **Write authority** | Super Admin |

### 3.14 `data_sources` + `provenance_links`

| | |
|---|---|
| **Purpose** | Traceable source + calculation method for any fact |
| **PK** | `data_sources.id`; `provenance_links.id` |
| **FKs** | polymorphic `fact_table`/`fact_id` or dedicated FKs per fact type |
| **Constraints** | `method in ('official_export','organizer_sheet','manual_entry','derived_aggregate')` |
| **Public fields** | Optional short `source_label` on public detail; never raw URLs to private docs |
| **Write authority** | Super Admin |

### 3.15 `subject_achievements`

| | |
|---|---|
| **Purpose** | Awards / placements / career titles |
| **PK** | `id uuid` |
| **FKs** | `subject_id`; optional `event_id` |
| **Constraints** | `kind` enum; requires provenance_link for `verified` |
| **Write authority** | Super Admin |

### 3.16 `collectible_curation_audit`

| | |
|---|---|
| **Purpose** | Append-only audit of curator actions |
| **PK** | `id uuid` / bigserial |
| **Constraints** | No UPDATE/DELETE (trigger like `team_audit_events`) |
| **Write authority** | DEFINER writers only |

### 3.17 `collectibles_runtime`

| | |
|---|---|
| **Purpose** | DB kill switch for curated writes / public tribute publishing |
| **PK** | singleton boolean |
| **Columns** | `curated_writes_enabled`, `public_tribute_reads_enabled` |
| **Write authority** | Service/admin SQL; not client |

---

## 4. Reuse of existing TCG tables

| Existing | Collectibles use |
|---|---|
| `tcg_card_participation` | Community public visibility prerequisite |
| `tcg_player_cards` | Community card instance; optional FK from publication |
| `tcg_editions` | Prefer extend for `tribute`/`legacy` kinds **or** parallel catalog (PO decision) |
| `tcg_identity_runtime` | Keep for identity writers; add `collectibles_runtime` for tribute curation |

Community mint/consent **remain** on E2 RPCs. Collectibles does not re-implement mint.

---

## 5. Verification state model (stats)

| State | Meaning | Default public display |
|---|---|---|
| `verified` | Corroborated official/organizer source | Show |
| `estimated` | Derived/approximate | Show with label |
| `incomplete` | Partial series | Show with label or omit per UI |
| `unavailable` | Known missing | Omit value; may show em dash |
| `disputed` | Challenged | Hide until resolved |

Aggregates must store method (`sum`, `count`, `manual`) and point at underlying facts or sources.

---

## 6. Migration dependency sketch (not authorized to apply)

```text
1. historical_players + collectible_subjects + claims/merge
2. likeness_permissions + private storage policies
3. collectible_editions (or alter tcg_editions) + publications + versions
4. collectibles_runtime + curation_audit
5. esports_events + teams + roster + participations
6. data_sources + provenance + achievements
7. match_stat_facts (later)
```

Each migration: RLS on, revoke all from PUBLIC/anon/authenticated, grant only intentional SELECT, DEFINER RPCs with empty `search_path`.

---

## 7. Indexes (important)

- `collectible_subjects (slug)` unique  
- `collectible_subjects (user_id)` unique partial where not null  
- `historical_players` trigram/search on `display_name` / `known_as` for duplicate UX  
- `collectible_publications (status, published_at desc)` partial where published  
- `event_participations (event_id, subject_id)` unique  
- `match_stat_facts (participation_id, stat_key)`  

---

## STOP

Data model proposal only. No DDL applied.
