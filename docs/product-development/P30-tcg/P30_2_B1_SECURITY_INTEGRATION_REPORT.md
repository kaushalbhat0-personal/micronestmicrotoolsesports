# P30.2-B1 — Security Integration Report

**Date:** 2026-12-15  
**HEAD:** `5dda71edcb52de61b4663d0bda74547cd4788afc`  
**Harness:** `scripts/p30-b1-local-verify.mjs`  
**Results artifact:** `docs/product-development/P30-tcg/.b1-local-verify-results.json`  
**Postgres:** 19.0 (embedded, isolated)  
**Production touched:** **false**

---

## Verdict

**CONDITIONAL PASS** — PostgreSQL RLS/DEFINER/authorization integration **PASS**. Full Supabase Storage HTTP evidence path remains policy-definition-only.

---

## Environment distinction

| Layer | Used? | Notes |
|---|---|---|
| embedded-postgres | Yes | Isolated cluster, temp data dir |
| `auth.uid()` via `request.jwt.claim.sub` | Yes | Matches DEFINER identity boundary |
| `SET ROLE anon/authenticated` | Yes | Privilege + RLS path |
| GoTrue / PostgREST HTTP | No | Docker Supabase unavailable |
| Storage HTTP API | No | Stubbed `storage.objects` + policies only |

---

## Authorization matrix (actual results)

| Actor | Operation | Expected | Actual |
|---|---|---|---|
| anon | `admin_create_historical_player` | deny | **deny** (permission denied) |
| authenticated non-admin | create historical | deny | **deny** (`not authorized`) |
| authenticated non-admin | `admin_list_historical_players` | deny | **deny** |
| anon | list historical | deny | **deny** |
| Super Admin | create draft | allow | **allow** (`draft`) |
| Super Admin | list with writes disabled | allow | **allow** |
| Super Admin | create with writes disabled | deny | **deny** (`collectibles curated writes disabled`) |
| non-admin | publish historical | deny | **deny** |
| Super Admin | duplicate same normalized name | require review | **`duplicate review required`** (no merge) |
| non-admin | SELECT `likeness_permissions.decision_notes` | empty/deny | **empty / permission denied** |
| non-admin | SELECT evidence `storage_path` | empty | **empty** |

---

## Kill-switch behavior

| Flag | Location | Blocks RPC writes? | Blocks admin list? |
|---|---|---|---|
| `COLLECTIBLES_CURATED_WRITES_ENABLED` | App | Early UX/server only | No |
| `collectibles_runtime.curated_writes_enabled` | DB | **Yes** (writer assert) | **No** (reader assert) |

Column name is `curated_writes_enabled` (not `writes_enabled`).

---

## Storage evidence access matrix

| Actor | Evidence metadata table | Storage policy on `collectibles/*` |
|---|---|---|
| anon | no SELECT grant / deny | no |
| non-admin authenticated | RLS → 0 rows | policy requires `is_super_admin()` |
| Super Admin | SELECT via RLS | insert/select/delete policies present |
| Service role (harness) | bypass (not used by app UI) | N/A in app routes |

**Gap:** Object download via Storage signed URL / HTTP was not exercised (no Supabase Storage service in harness).

---

## Public projection leakage

- `PUBLIC_PROJECTION_COLUMNS` unchanged.
- Subjective ratings + DOB remain denylisted / private.
- Import apply never sets `published` or creates likeness approvals.

---

## Integration test inventory

Live (embedded-postgres): 19 assertions in `p30-b1-local-verify.mjs` — all PASS.  
Static/unit: Vitest collectibles + E2 SQL freeze — 61 PASS.
