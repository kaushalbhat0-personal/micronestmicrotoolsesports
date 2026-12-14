# P30.2 — Security Regression Report (Launch Pass)

**Date:** 2026-12-15  
**Project:** `knniommcyyhbyiwljisk`  
**Migrations applied:** `20261215000001` (revised B), `20261215000002` (B1)

---

## Verdict: **CONDITIONAL PASS**

PostgreSQL schema/policy/import security checks pass. Exact-path Storage policies are present on production. **Live Storage HTTP** with actor JWTs was **NOT TESTED** in this pass.

---

## Production PostgreSQL verification

| Check | Result |
|---|---|
| B tables + path helper present | **PASS** |
| B1 import tables + reader assert present | **PASS** |
| `collectibles_runtime.curated_writes_enabled` | `true` (seed; not force-changed post-import) |
| `private-verification.public` | **false** |
| Owner Storage policies retained | **PASS** (insert/read/delete own pending) |
| Collectibles admin Storage policies | **PASS** — insert/select/delete use `private_verification_is_collectibles_evidence_path` + `is_super_admin` (not unrestricted `collectibles/*`) |
| Historical drafts / zero published | **PASS** |
| Claims unverified / likeness not approved | **PASS** |
| Admin UI gated by `gateAdminPage` / `requireSuperAdmin` | **PASS** (static + routes audit) |
| No service-role in admin routes | **PASS** (routes.test) |

---

## Static / unit

| Suite | Result |
|---|---|
| B migration SQL security | **PASS** |
| B Storage exact-path matrix | **PASS** |
| B1 migration SQL security | **PASS** |
| Card public projection | **PASS** |
| Collectibles unit suite | **PASS** |

---

## Production Storage HTTP verification

**NOT TESTED** in this launch pass.

Prior Phase 0 deferred Storage HTTP until after B. B is now applied with exact-path policies. A separate authorized Phase 2 Storage HTTP run is still required before claiming live JWT allow/deny for evidence paths.

---

## Application tests

| Area | Result |
|---|---|
| Import integrity script (prod) | **PASS** |
| Vitest collectibles | **PASS** |
| Admin routes audit | **PASS** |
| Browser E2E | **NOT TESTED** |

---

## Explicit non-changes

- No automatic publish / likeness approval / achievement verification  
- No trading / NFT / marketplace  
- No bucket privacy flip  
- No owner-policy rewrite  
- No commit / push / deploy  
- Dirty worktree preserved  
