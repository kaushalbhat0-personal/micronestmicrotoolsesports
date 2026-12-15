# P30.7.1 — Economy Security Hardening Report

**Date:** 2026-12-16  
**Scope:** Correct local P30.7 implementation only — no P30.8, no production apply, economy writes remain **disabled**.

---

## Executive verdict

| Gate | Result |
| --- | --- |
| Overall hardening | **PASS** (local static/unit) |
| Production apply | **NOT PERFORMED** |
| Economy writes enabled | **NO** (fail-closed) |
| Real points granted | **NO** |
| Commit / push / deploy | **NO** |

**Migration file:** `supabase/migrations/20261216000003_p30_7_points_ledger_rewards.sql`  
**SHA-256:** `ce66b48c576d700eb224748a43d8a492cfa272235073fba093640d17441f7d41`

---

## Mandatory fixes — PASS/FAIL

### 1. Fail-closed kill switch — **PASS**

| Check | Evidence |
| --- | --- |
| Default `false` | `economy_writes_enabled boolean not null default false` |
| Migration forces off | `UPDATE … SET economy_writes_enabled = false WHERE singleton` |
| Claim/adjust/reverse gated | via `collectibles_assert_economy_actor` / admin assert |
| Apply-balance gated | `collectibles_apply_balance_delta` checks `collectibles_economy_writes_allowed()` |
| Not activated this milestone | No enable statement; remains false after apply |

### 2. Idempotency isolation — **PASS**

| Check | Evidence |
| --- | --- |
| Scoped unique | `(user_id, operation_code, idempotency_key)` on ledger + claims |
| Fingerprint on every replay | `request_fingerprint`; mismatch → `idempotency key conflict` |
| No cross-user return | Lookups always filter `user_id` |
| Operation isolation | `reward_claim:<slug>`, `admin_adjust`, `reversal` |
| Admin adjust same model | Fingerprint includes admin, target, direction, amount, reason |

### 3. Immutable rule versioning — **PASS**

| Check | Evidence |
| --- | --- |
| `(slug, version)` unique | Yes |
| One current row | Partial unique where `superseded_at is null` |
| Seed non-rewriting | `ON CONFLICT (slug, version) DO NOTHING` |
| Economic field rewrite blocked | Trigger `collectibles_reject_reward_rule_rewrite` |
| Claims freeze amount/version | `amount_awarded`, `rule_version`, `rule_slug` |

### 4. Account integrity — **PASS**

| Check | Evidence |
| --- | --- |
| No auto `app_users` insert | Removed from `collectibles_assert_economy_actor` |
| Missing account | `account not provisioned` |
| Inactive account | `account not active` |
| Snapshot same rules | Requires existing active `app_users` |

### 5. Reward cap consistency — **PASS** (documented + SQL)

| Policy | Locked behavior |
| --- | --- |
| One-time milestones (`bypass_earn_caps=true`) | **Do not** count toward daily/weekly soft caps |
| Cap-contributing rewards | Freeze `counts_toward_earn_cap` on ledger at grant |
| Cap math | Sums ledger amounts with frozen flag — **not** current rule join |
| Concurrency | Balance `FOR UPDATE` before cap check + credit |
| Version changes | Cannot corrupt historical cap accounting |

### 6. Reversals — **PASS**

| Check | Evidence |
| --- | --- |
| New immutable entry | `admin_reverse_collectibles_ledger_entry` |
| Opposite direction | credit↔debit of original amount |
| One reversal per original | Unique index on `reverses_ledger_id` |
| Duplicate attempts | Returns `already_reversed` |
| Cannot reverse a reversal | Explicit reject |
| Original untouched | Ledger UPDATE/DELETE still rejected |

---

## Test evidence matrix

| Scenario | Static/unit | Embedded PG | Production |
| --- | --- | --- | --- |
| Two users same idempotency key | **PASS** | NOT RUN | NOT TESTED |
| Same user key, different operation | **PASS** | NOT RUN | NOT TESTED |
| Identical request retry | **PASS** | NOT RUN | NOT TESTED |
| Conflicting fingerprint reuse | **PASS** | NOT RUN | NOT TESTED |
| Admin adjust key collision | **PASS** | NOT RUN | NOT TESTED |
| Concurrent claims (FOR UPDATE design) | **PASS** (SQL) | NOT RUN | NOT TESTED |
| Kill switch disabled | **PASS** | NOT RUN | NOT TESTED |
| Rule version immutability / seed | **PASS** | NOT RUN | NOT TESTED |
| Historical claim amount/version | **PASS** | NOT RUN | NOT TESTED |
| Missing/inactive app_users | **PASS** | NOT RUN | NOT TESTED |
| Daily/weekly cap boundaries | **PASS** (SQL+docs) | NOT RUN | NOT TESTED |
| Duplicate reversal | **PASS** | NOT RUN | NOT TESTED |
| Ledger/projection consistency | **PASS** (SQL) | NOT RUN | NOT TESTED |
| Asia/Kolkata vs UTC boundary | **PASS** (unit) | NOT RUN | NOT TESTED |

**Command:**

```text
npx vitest run src/features/collectibles/tests/p30-7-migration-security-sql.test.ts
                 src/features/collectibles/tests/p30-7-1-economy-hardening.test.ts
                 src/features/collectibles/tests/economy-period-key.test.ts
→ 46 passed
```

Embedded PostgreSQL and production authenticated RPC/RLS were **not** executed (no local Supabase/Docker; migration not applied; writes remain off).

---

## Change control

- Dirty worktree preserved  
- No commit / push / deploy  
- No production migration apply  
- No CMS publication / Storage policy changes  
- No real points granted  
- Economy writes **not** enabled  

---

## Residual risks

1. Live concurrency / fingerprint behavior needs production or embedded-PG proof after approved apply (still with kill switch off for dry-run RPC denials, then controlled enable).  
2. Rule supersede workflow (admin RPC to insert vN+1) is not built — only schema + immutability triggers.  
3. App flag `COLLECTIBLES_ECONOMY_WRITES_ENABLED` remains true for UX honesty; DB switch is the authority and stays false.

---

## Next step

1. Explicit approval to apply `20261216000003` with **economy_writes_enabled = false**.  
2. Production read/deny verification (claims must fail closed).  
3. Separate explicit approval to enable writes.  
4. Then P30.8 pack engine.
