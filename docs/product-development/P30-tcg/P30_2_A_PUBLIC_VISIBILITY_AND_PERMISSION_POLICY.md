# P30.2-A — Public Visibility & Permission Policy

**Date:** 2026-12-15  
**Mode:** Policy design only. No implementation.

---

## 1. Three independent gates

Never collapse these into one flag.

| Gate | Source of truth | Applies to |
|---|---|---|
| **Profile discoverability** | `player_profiles.is_discoverable` | Community directory + community collectible public surfaces |
| **TCG / card participation** | `tcg_card_participation.participates` | Community identity-card public surfaces |
| **Tribute publication approval** | `collectible_publications.status = published` **and** approved `likeness_permissions` | Historical (and any curated tribute) surfaces |

Additional shared hard gates for community paths (aligned with E2 public reader):

- `app_users.status = active`
- `player_profile_is_complete`
- Visible game profile + active `games` row
- Active card instance + active edition (community identity)

Historical paths do **not** require FRAGIX account, discoverability, or TCG participation. They **do** require curator publication + valid permissions.

---

## 2. Community collectible visibility matrix

| Discoverable | Participates | Card/edition active | Account/complete/game OK | Public collectible |
|---|---|---|---|---|
| F | * | * | * | Hidden |
| T | F | * | * | Hidden |
| T | T | F | * | Hidden |
| T | T | T | F | Hidden |
| T | T | T | T | **Visible** (allowlist) |

Private owner preview may show the card when participates (and/or draft policy), **without** discoverability — same product intent as E2 settings preview.

Withdrawal of participation: public readers return **zero rows**; private state retained; offline PNGs cannot be recalled (disclose in UI).

---

## 3. Historical tribute visibility matrix

| Publication status | Likeness/name permission | Runtime public reads | Public tribute |
|---|---|---|---|
| draft / in_review | * | * | Hidden |
| published | missing / denied / expired / revoked | * | Hidden |
| published | approved (in window) | disabled | Hidden |
| published | approved | enabled | **Visible** |
| retired / revoked | * | * | Hidden |

Disputed identity: hide public tribute until Super Admin resolves (prefer `revoked` or `retired` with audit note).

---

## 4. Public projection allowlists

### 4.1 Community identity collectible (extends E2)

Allowed:

`handle, display_name, avatar_url, game_name, primary_role, region_code, edition_slug, edition_display_name, rarity_tier, cosmetic_level, serial_label`

Optional later (explicit PO approval required): ownership badge fields already public via `get_player_bgmi_ownership_public_status` — still **not** BGMI IDs.

### 4.2 Historical tribute collectible

Allowed (proposed):

`subject_slug, display_name, known_as, short_bio, portrait_url, game_name, edition_slug, edition_display_name, rarity_tier, season_label, highlight_lines[]`

Highlight lines must be precomposed server-side from verified/estimated facts only — never raw fact tables.

### 4.3 Never expose publicly

- Email, phone  
- Internal UUIDs as identity (`user_id`, `subject_id`, `card_id`, `publication_id`)  
- BGMI / game account identifiers  
- Profile intent  
- Consent / withdrawn timestamps  
- Permission evidence paths or reviewer notes  
- Admin/curator notes  
- Moderation internals  
- Private storage paths  
- Raw provenance document URLs  

404-equivalence: missing and unauthorized both return empty sets / not-found pages without leaking which gate failed.

---

## 5. Permission lifecycle

```mermaid
stateDiagram-v2
  [*] --> draft
  draft --> approved: Super Admin approve
  draft --> denied: Super Admin deny
  approved --> expired: expires_at reached
  approved --> revoked: revoke / dispute
  denied --> draft: resubmit evidence
  expired --> approved: renew
  revoked --> [*]
```

### Scopes

| Scope | Meaning |
|---|---|
| `name` | Permission to display name / known_as |
| `likeness` | Portrait / face artwork |
| `artwork` | Non-likeness illustration |
| `tribute_publication` | Permission to publish a tribute card aggregating the above |

Publication requires the scopes demanded by the face (name always; likeness if portrait used).

### Evidence

- Stored only in a **private** bucket (e.g. `private-collectible-permissions`).  
- Path pattern `{subject_id}/{permission_id}/…`  
- Access: signed URL for Super Admin session only.  
- Never copied into `public-avatars` or public entity media.

### Revocation effects (immediate)

1. Set permission `revoked` / `expired`.  
2. Auto-transition dependent publications to `revoked` or `retired`.  
3. Invalidate PNG caches / content hashes.  
4. Append `collectible_curation_audit` row.  
5. Public readers fail closed.

Public tournament results or news coverage **do not** by themselves authorize commercial likeness use on FRAGIX Collectibles.

---

## 6. Identity claim & dispute policy

| Event | Behavior |
|---|---|
| Player claims historical subject | Create `identity_claims` pending; no auto-link |
| Super Admin accepts | Set `collectible_subjects.user_id`; keep historical biography; audit |
| Super Admin rejects | Claim closed; no public change |
| Dispute after link | Freeze public tribute; require re-review |
| Merge duplicates | Super Admin only; surviving subject keeps publications; loser `merged` |

No public user-generated historical impersonation. Creating historical players is Super Admin-only.

---

## 7. Statistics display policy

| Verification | Gallery card | Detail page |
|---|---|---|
| verified | May show compact highlights | Full with source label |
| estimated | Only if labeled | Labeled |
| incomplete | Prefer omit on gallery | Optional section |
| unavailable | Omit | Optional “not available” |
| disputed | Omit | Omit |

No MMR, combat power, or ranking systems on Collectibles faces.

---

## 8. Admin curation workflow (smallest practical)

1. Search subjects (name / known_as / handle) for duplicates.  
2. Create historical player + subject **or** attach community subject.  
3. Attach permissions + evidence; approve scopes.  
4. Add esports events / participations / achievements with provenance.  
5. Compose publication (edition + portrait policy + highlight selection).  
6. Review → publish.  
7. Retire / revoke / correct via new `publication_versions` row.

UI lives under existing Super Admin workspace patterns (`requireSuperAdmin`). No anon curated writes.

---

## 9. Runtime & feature flags

| Control | Type | Effect |
|---|---|---|
| `COLLECTIBLES_CURATED_WRITES_ENABLED` | App constant | UX/early gate only |
| `collectibles_runtime.curated_writes_enabled` | DB | Blocks curated DEFINER writers |
| `collectibles_runtime.public_tribute_reads_enabled` | DB | Blocks public tribute readers |
| Existing `tcg_identity_runtime.writes_enabled` | DB | Community consent/mint only |
| Existing `TCG_IDENTITY_WRITES_ENABLED` | App | Community app early gate |

Report app vs DB separately in ops docs — never claim an app flag blocks direct RPC.

---

## 10. Alignment with existing readers

| Existing RPC | Collectibles interaction |
|---|---|
| `get_player_by_handle` | Unchanged; directory projection frozen |
| `search_player_directory` | Unchanged; ownership gate stays search-only |
| `get_public_tcg_identity_card` | Remains community identity public reader; gallery may call it or a wrapper |
| New `get_public_collectible_*` | Separate allowlists for tribute + gallery cards |

Share Kit player PNG is **not** a Collectibles public surface and must not receive tribute-only fields.

---

## STOP

Policy design only.
