# P30.2-B — Production Migration Readiness Audit (Revised Storage Scope)

**Date:** 2026-12-15  
**Mode:** Read-only vs production. **B not applied.** B1 not applied. No Storage mutations. No commits.  
**Branch:** `feat/organiser-verification-discord`  
**HEAD:** `5dda71edcb52de61b4663d0bda74547cd4788afc`  
**Production project:** `knniommcyyhbyiwljisk`  
**Remote migration head:** `20261214000003` (E2) — unchanged  
**Candidate migration:** `supabase/migrations/20261215000001_p30_2_b_collectible_subjects.sql`

**Prior decision:** Option **3 — DEFER APPLY** remains in force until a fresh explicit approval after this revision.

**Storage HTTP:** Still **deferred** (no production Storage mutations).

---

## Verdict

**CONDITIONAL READY FOR FRESH APPLY REVIEW**

Revision narrows Super Admin Storage to the exact evidence path shape. Owner-path policies are untouched. B1/import remain excluded. **Do not apply** until you explicitly approve after reviewing this report.

---

## Evidence class legend

| Class | Status |
|---|---|
| Static policy inspection | **PASS** — revised migration + Vitest SQL/path matrix |
| Production PostgreSQL inspection | Prior Phase 0 deps still valid; **B still absent** on remote |
| Production Storage HTTP verification | **NOT TESTED** (deferred) |
| Application unit tests | **PASS** — `src/features/collectibles` 55/55 |
| Live JWT Storage against production | **NOT TESTED** |

---

## 1. Revised migration artifact

| Item | Value |
|---|---|
| Path | `supabase/migrations/20261215000001_p30_2_b_collectible_subjects.sql` |
| **Prior SHA-256** | `646B03E58F7CBADC4EAF774D5A6D95046EFB87CBF4BE8C35CE2696CCDFF8585E` |
| **Current SHA-256** | `EFA4084722FB6D322940114BF14C83B816775FB79D10E8D3FC31678E9B8BC926` |
| Remote status | **Absent** (local draft only) |
| B1 `20261215000002` | **Excluded** — not part of this apply candidate |

Checksum change is **expected** after the Storage narrowing revision.

---

## 2. What changed in this revision

| Change | Detail |
|---|---|
| New helper | `public.private_verification_is_collectibles_evidence_path(text)` |
| Evidence CHECK | Uses helper (strict UUID segments + safe filename + length 40–240) |
| Register RPC | Requires helper **and** subject/permission-specific path |
| Storage policies | Require helper + `is_super_admin()` — **not** `(foldername)[1] = 'collectibles'` |
| Owner policies | **Not** dropped or recreated |
| Bucket privacy | **Not** modified |
| B1 / CSV import | Still absent from B |

---

## 3. Exact Storage policy definitions (post-revision)

Helper (immutable, `search_path = ''`):

```sql
create or replace function public.private_verification_is_collectibles_evidence_path(
  object_name text
)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(
    object_name ~ ('^collectibles/'
      || '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/'
      || '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/'
      || '[a-zA-Z0-9._-]+$'),
    false
  )
  and char_length(object_name) between 40 and 240;
$$;
```

Grants: revoke `public`/`anon`; `grant execute … to authenticated` (for policy evaluation).

Policies on `storage.objects` (additive; permissive OR with existing owner policies):

```sql
-- INSERT
create policy "private-verification collectibles admin insert"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'private-verification'
  and public.private_verification_is_collectibles_evidence_path(name)
  and public.is_super_admin()
);

-- SELECT
create policy "private-verification collectibles admin select"
on storage.objects for select
to authenticated
using (
  bucket_id = 'private-verification'
  and public.private_verification_is_collectibles_evidence_path(name)
  and public.is_super_admin()
);

-- DELETE
create policy "private-verification collectibles admin delete"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'private-verification'
  and public.private_verification_is_collectibles_evidence_path(name)
  and public.is_super_admin()
);
```

**Not granted:** UPDATE; anon; unrestricted `collectibles/*`; any change to owner INSERT/SELECT/DELETE.

**Permitted object shape:**  
`collectibles/{subjectUuid}/{permissionUuid}/{safeFile}`  
Example: `collectibles/aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee/11111111-2222-3333-4444-555555555555/consent-scan.pdf`

---

## 4. Effect on existing owner-path access

| Actor / path | Expected after B apply |
|---|---|
| Non-admin `{sessionUid}/…` | **Unchanged allow** (owner policies only) |
| Non-admin `collectibles/{uuid}/{uuid}/file` | **Deny** |
| Super Admin `{sessionUid}/…` | **Allow only if path uid = session** (no SA owner-folder bypass) |
| Super Admin exact evidence path | **Allow** insert/select/delete |
| Super Admin `collectibles/_probe/…` or shallow `collectibles/{uuid}/file` | **Deny** |
| Anonymous any path | **Deny** |
| Cross-user `{otherUid}/…` | **Deny** |

Bucket `private-verification.public` remains **false** (B does not update `storage.buckets`).

---

## 5. Production dependency reaffirmation (from prior read-only inspection)

Still required and previously confirmed present on `knniommcyyhbyiwljisk`:

- `app_users`, `player_profiles`, `games`, `tcg_player_cards`, `tcg_editions`
- `is_super_admin()`, `handle_updated_at()`
- `private-verification` private bucket + existing owner policies

Collectibles tables/RPCs remain **absent**. No apply performed in this revision cycle.

---

## 6. Security test results

Command:

```bash
npx vitest run src/features/collectibles
```

| Suite | Result |
|---|---|
| `b-migration-security-sql.test.ts` | **PASS** (14) |
| `b-storage-evidence-path-policy.test.ts` | **PASS** (11) — owner / SA allow / SA deny-outside / anon / non-admin / unauthorized delete+access |
| `b1-migration-security-sql.test.ts` | **PASS** (7) |
| Remaining collectibles unit tests | **PASS** |
| **Total** | **55/55 PASS** |

Coverage notes:

- Static SQL + shared TS path predicate aligned with migration helper.  
- **NOT TESTED:** live Storage HTTP JWT calls on production (still deferred).  
- **NOT TESTED:** embedded-postgres Storage (Storage API is not in that lane).

---

## 7. Rollback / forward recovery (unchanged posture + policy drops)

1. Prefer `collectibles_runtime.curated_writes_enabled = false` before destructive DROP.  
2. Drop the three collectibles admin Storage policies explicitly if SA evidence Storage must be revoked.  
3. Drop helper `private_verification_is_collectibles_evidence_path` only after policies/tables that depend on it.  
4. Do not apply B1 as a “fix” for B Storage issues.

---

## 8. Residual risks (updated)

| Risk | Status |
|---|---|
| Unrestricted SA `collectibles/*` | **Mitigated** by exact-path helper |
| SA can still manage any *valid-shaped* evidence path without metadata row | Residual — metadata enforced at register RPC; Storage cannot see PG rows without DEFINER coupling |
| List/search RPCs still use writer kill switch | Residual until B1 reader split (B1 still deferred) |
| Live Storage HTTP unproven on production | Residual until post-apply Phase 2 authorization |

---

## 9. STOP — fresh approval gate

**No production change was made. Apply remains deferred.**

Please choose explicitly:

1. **Approve apply of revised migration B only** (`20261215000001`, SHA `EFA408…8BC926`) on `knniommcyyhbyiwljisk`.  
2. **Approve apply of B with post-apply kill switch off** (dark schema) — requires authorized follow-up `UPDATE`.  
3. **Continue to defer apply** — keep B local-only.  
4. **Abort** further production migration work.

Until one of the above is chosen, **do not** run `db push` / migration apply for B or B1.
