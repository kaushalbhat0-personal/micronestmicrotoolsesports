# P30.2-B2 — Production Storage HTTP Preflight (Phase 0)

**Date:** 2026-12-15  
**Mode:** Read-only. **No Storage mutations.** No migrations. No commits.  
**Branch:** `feat/organiser-verification-discord`  
**HEAD:** `5dda71edcb52de61b4663d0bda74547cd4788afc`  
**Project:** `knniommcyyhbyiwljisk` (`micronestmicrotoolsesports`, `ACTIVE_HEALTHY`)

---

## Phase 0 verdict

**READY FOR APPROVAL — with constrained matrix**

Identity, migration head, checksums, and `private-verification` privacy match expectations.  
**Collectibles B/B1 objects are not on production** (expected for head `20261214000003`). Therefore Super Admin `collectibles/*` allow-tests are **expected to deny** until B is applied under separate authorization.

No automatic repair attempted.

---

## 1. Git / checksums

| Check | Result |
|---|---|
| Branch | `feat/organiser-verification-discord` |
| HEAD | `5dda71e…` (matches baseline) |
| Dirty/untracked | Preserved (not staged) |
| E2 SHA | **MATCH** `A4B685…AEB80A` |
| B SHA | **MATCH** `646B03…FF8585E` |
| B1 SHA | **MATCH** `AADA2B…6A38B7` |
| CSV SHA | **MATCH** `0A944840…5FAA9E` |

---

## 2. Production identity & migration head

| Check | Result |
|---|---|
| Linked CLI project | `knniommcyyhbyiwljisk` |
| Env URL contains ref | Yes |
| Remote migration head | **`20261214000003`** (E2) |
| Remote `20261215000001` (B) | **Absent** (local only) |
| Remote `20261215000002` (B1) | **Absent** (local only) |

Source: `npx supabase migration list --linked`.

---

## 3. Storage bucket & policies (production SQL)

### Bucket

| Bucket | Public | Notes |
|---|---|---|
| `private-verification` | **false** | Present; MIME/size limits per foundation migration |
| `public-avatars` | true | Out of scope |
| `public-entity-media` | true | Out of scope |

### `storage.objects` policies matching private-verification / collectibles

Observed on production:

| Policy | CMD |
|---|---|
| `private-verification owner insert` | INSERT |
| `private-verification owner read` | SELECT |
| `private-verification owner delete own pending` | DELETE |

**Not present:** `private-verification collectibles admin insert|select|delete` (those ship in B draft only).

Owner policies require first path segment = `auth.uid()::text`. Paths under `collectibles/...` therefore **do not** match owner policies.

### Prefix inspection (service-role list, read-only)

| Prefix | Result |
|---|---|
| `collectibles/` | Empty (0 entries) |
| Bucket root | Existing owner-uid folders only (BGMI/verification evidence). **Not enumerated in this report.** |

Proposed isolated test prefix (created only after approval):

`collectibles/_b2_http_probe_<runId>/`

Optional contrast prefix (owner-path allow tests):

`<actorUid>/_b2_http_probe_<runId>/`

---

## 4. Collectibles schema / dataset (production)

Authoritative `to_regclass`:

| Relation | Production |
|---|---|
| `historical_players` | **null (absent)** |
| `collectibles_runtime` | **null (absent)** |
| `collectible_permission_evidence` | **null (absent)** |
| `tcg_identity_runtime` | Present |

Consequently:

- No production historical-player import dataset to audit (no drafts/published/claims tables).
- “195 imported_unverified claims / zero published” checks are **N/A on production** until B1 is applied.
- Evidence metadata table for collectibles is **absent**.

*(PostgREST head probes earlier appeared ambiguously “ok”; SQL `to_regclass` is authoritative and overrides them.)*

---

## 5. Runtime kill switches

| Switch | Value |
|---|---|
| `tcg_identity_runtime.writes_enabled` | `true` |
| `collectibles_runtime.curated_writes_enabled` | **N/A** (table absent) |

No kill-switch changes made.

---

## 6. RPC / RLS note

Collectibles admin RPCs (`admin_*`, `collectibles_assert_*`) are **not present** on production (B/B1 not applied).  
TCG tables/RPCs from E2 remain; not mutated in this phase.

---

## 7. STOP-condition evaluation

| Expectation | Observed | Action |
|---|---|---|
| Project `knniommcyyhbyiwljisk` | Match | Continue |
| Head `20261214000003` | Match | Continue |
| Checksums | Match | Continue |
| `private-verification` private | Match | Continue |
| Collectibles admin Storage policies | Absent | **Expected** at this head — constrain matrix |
| Collectibles tables / import dataset | Absent | **Expected** — mark dataset checks N/A |

**No hard STOP** that blocks proposing a constrained Phase 2 plan.  
**Do not** treat Super Admin `collectibles/*` allow as expected-pass until B is applied.

---

## 8. Proposed Phase 1 test matrix (awaiting approval)

Bucket: `private-verification`  
Synthetic file: tiny PNG/PDF bytes, no PII.  
Actors: anon JWT absent; authenticated non-admin session; Super Admin session; same user as “authorized uploader” for owner-path tests.

| Operation | Anonymous | Non-admin | Super Admin | Authorized uploader (owner path) |
|---|---|---|---|---|
| Upload to `collectibles/_b2_http_probe_…` | **Denied** | **Denied** | **Denied** *(no admin collectibles policy)* | **Denied** *(path ≠ uid)* |
| Download that object | **Denied** | **Denied** | **Denied** | **Denied** |
| Signed URL create for that object | **Denied** | **Denied** | **Denied** | **Denied** |
| Delete that object | **Denied** | **Denied** | **Denied** | **Denied** |
| Upload to `<uid>/_b2_http_probe_…` | **Denied** | **Allowed** (own uid) | **Allowed** only if session uid matches path | **Allowed** |
| Download own owner-path object | **Denied** | **Allowed** (own) | **Allowed** (own) | **Allowed** |
| Signed URL for own object | **Denied** | **Allowed** (own) | **Allowed** (own) | **Allowed** |
| Delete own owner-path object | **Denied** | **Allowed** (own) | **Allowed** (own) | **Allowed** |
| Cross-user owner-path download | **Denied** | **Denied** | **Denied** | **Denied** |

### Derivation

From **actual** production policies (owner-only). Super Admin is **not** assumed to have Storage privileges.

### Cannot safely claim without B apply

- Super Admin allow on `collectibles/*`
- Metadata RLS for `collectible_permission_evidence`
- Import-dataset regression (195 claims, etc.)

### Not in Phase 2 without separate approval

- Applying B/B1 migrations  
- Any curated write / import / publication  
- Touching existing owner evidence folders  

---

## 9. Approval gate

**STOP.** No production Storage mutation has been performed.

**Decision (2026-12-15):** Option **2 — Defer** production Storage HTTP verification until after an authorized B apply and re-preflight. See `P30_2_B_PRODUCTION_MIGRATION_READINESS_REPORT.md`.

Prior options (historical):

1. Constrained foundation test — owner-path allow + `collectibles/*` deny.  
2. Defer until B migration is authorized (**selected**).  
3. Abort production Storage HTTP work.
