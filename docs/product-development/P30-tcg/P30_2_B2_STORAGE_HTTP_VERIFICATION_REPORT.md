# P30.2-B2 — Storage HTTP Verification Report

**Date:** 2026-12-15  
**Branch:** `feat/organiser-verification-discord`  
**HEAD:** `5dda71edcb52de61b4663d0bda74547cd4788afc`  
**Production project:** **not used** (URL in `.env` points at Esports production; B2 Storage tests deliberately did not target it)

---

## Verdict for Storage HTTP

**NOT EXECUTED — environment unavailable → contributes to overall CONDITIONAL PASS**

PostgreSQL policy presence tests are **not** claimed as Storage HTTP verification.

---

## Attempted local Supabase

| Step | Result |
|---|---|
| `npx supabase status` | Failed — container `supabase_db_micronest-esports` missing |
| `npx supabase start` | Failed — ECR image pulls timed out (`public.ecr.aws/supabase/*`, context deadline exceeded) for gotrue, storage-api, kong, postgres, studio, etc. |
| Docker daemon | Present (Desktop), but required Supabase images not available locally |

Therefore no isolated Storage API (Kong → storage-api) was reachable for JWT-authenticated upload/download/signed-URL tests.

---

## Required HTTP checks (status)

| # | Check | Status |
|---|---|---|
| 1 | Anonymous upload denied | **Not run** (no Storage HTTP) |
| 2 | Non-admin upload denied | **Not run** |
| 3 | Non-admin download denied | **Not run** |
| 4 | Super Admin upload permitted | **Not run** |
| 5 | Super Admin download permitted | **Not run** |
| 6 | Unauthorized signed URL creation denied | **Not run** |
| 7 | Signed URL after expiry denied | **Not run** |
| 8 | Deleted object cannot be downloaded | **Not run** |
| 9 | Unauthorized object deletion denied | **Not run** |
| 10 | Evidence metadata/paths remain private | **Partial** — PostgreSQL metadata RLS re-verified only |

---

## What was verified instead (explicitly non-HTTP)

From `scripts/p30-b1-local-verify.mjs` (embedded-postgres, re-run 2026-12-15):

- Collectibles Storage **policy definitions** exist on stubbed `storage.objects`:
  - `private-verification collectibles admin insert|select|delete`
- Evidence **metadata** table SELECT returns 0 rows for non-admin
- Decision notes / private fields hidden from non-admin

These prove SQL policy **text and metadata RLS**, not Storage API authorization.

---

## Safety

- No production Storage mutations
- No signed URLs, JWTs, credentials, or evidence bytes recorded in this report
- No commit / push / deploy

---

## Unblock path

1. Cache/pull Supabase Docker images successfully, or  
2. Provide an isolated non-production Supabase project with Storage, then  
3. Run a gated suite analogous to `bgmi-ownership-storage.integration.test.ts` for `collectibles/*` paths under `private-verification`.
