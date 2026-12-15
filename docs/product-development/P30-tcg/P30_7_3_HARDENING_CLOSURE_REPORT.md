# P30.7.3 — Collectibles Economy Hardening Closure

**Date:** 2026-12-16  
**Nature:** Local implementation closure of P30.7.2 Medium findings + replay defect  
**Production apply:** **NOT performed**  
**Economy writes:** remain **fail-closed** (`false`)

---

## 1. Executive verdict

# **CONDITIONAL PASS**

All six P30.7.2 Medium findings are addressed in SQL (or explicitly justified with safer alternatives). The reward idempotent-replay defect is fixed. No Critical/High issues remain in static review.

**CONDITIONAL** solely because Embedded PostgreSQL and production RPC/RLS integration remain **unproven**.

---

## 2. Baseline

| Item | Start | End |
| --- | --- | --- |
| Branch | `feat/organiser-verification-discord` | unchanged |
| HEAD | `d4aa43a28c9070514b7d107794b07010f7f709b1` | unchanged |
| Prod migration head | `20261216000002` (verified; `000003` local-only) | unchanged |
| Dirty tree | preserved | preserved |
| Commit / push / deploy | none | none |

---

## 3. Migration file & checksum

| Item | Value |
| --- | --- |
| File | `supabase/migrations/20261216000003_p30_7_points_ledger_rewards.sql` |
| Prior SHA-256 (P30.7.1/2) | `ce66b48c576d700eb224748a43d8a492cfa272235073fba093640d17441f7d41` |
| **New SHA-256 (P30.7.3)** | `ab4f517b3de02115188c7fb5cd56af23334190445974f7535a154fda4c7596e0` |
| History note | In-place replacement of **unapplied** local `000003` (prod never had it). Not a silent rewrite of applied history. |

---

## 4. P30.7.2 Medium findings → resolution

| ID | Finding | Resolution |
| --- | --- | --- |
| **M1** | Reversal entry-type allowlist missing | **Fixed.** Reverse RPC allows only `reward` and `admin_adjust`. `apply_balance_delta` rejects `pack_spend` / `purchase_grant` and validates reward/admin/reversal shapes. |
| **M2** | Cap math ignored reversals | **Fixed.** `collectibles_earn_cap_consumed` nets linked reversals, attributed to the **original** credit’s period; per-row floor at 0. |
| **M3** | No Super Admin rule supersede RPC | **Fixed.** `admin_publish_collectibles_reward_rule_version` + `collectibles_assert_economy_config_admin` (Super Admin, **not** economy-write gated). Audits via `collectibles_write_audit`. |
| **M4** | Greenfield-only `IF NOT EXISTS` | **Mitigated.** Preconditions fail clearly if leftover tables miss P30.7.1+ columns. Still greenfield-first for first apply. |
| **M5** | Retry after rule version change conflicted | **Fixed** by replay-first claim path (see §5). |
| **M6** | Concurrent reverse different keys | **Mitigated.** Apply helper returns existing reversal row; reverse RPC maps foreign idempotency to `already_reversed`. Live concurrency still untested. |

---

## 5. Additional replay defect → resolution

**Defect:** Claim resolved the active rule before idempotency lookup, so deactivation/supersession could break retries of successful claims.

**Fix:** `claim_collectibles_reward` now:

1. Authenticates (kill switch + active `app_users`).  
2. Builds `operation_code = reward_claim:<slug>`.  
3. Looks up caller-scoped claim by key **before** requiring an active rule.  
4. On hit: reconstructs fingerprint from **immutable claim fields** and returns original amount/version/period/balance_after.  
5. Only then loads the current active rule for **new** grants.

### Fingerprint semantics (locked)

```
sha256( reward_claim | user_id | rule_slug | rule_version | amount | currency | period_key )
```

- Frozen at grant; replay verifies using claim columns, not the mutable current rule.  
- Different day ⇒ different `period_key` ⇒ different fingerprint ⇒ same key cannot replay across days (conflict or new key required).  
- Different slug ⇒ different `operation_code` scope.  
- Never returns another user’s claim (`user_id = auth.uid()`).

---

## 6. Function-by-function security matrix (updated)

| Function | Kill switch | Authz | Notes |
| --- | --- | --- | --- |
| `collectibles_apply_balance_delta` | Y | internal | Allowlist reward/admin_adjust/reversal only |
| `collectibles_earn_cap_consumed` | n/a (read) | revoked | Reversal-aware |
| `claim_collectibles_reward` | Y | session | Replay-first |
| `admin_adjust_collectibles_balance` | Y | Super Admin | Unchanged scope |
| `admin_reverse_collectibles_ledger_entry` | Y | Super Admin | Allowlist originals |
| `admin_publish_collectibles_reward_rule_version` | **No** (config) | Super Admin | Separated from balance mutations |
| `collectibles_assert_economy_config_admin` | No | Super Admin | Config-only |
| `get_my_collectibles_economy_snapshot` | read flag only | session | Works while writes disabled |

---

## 7. Reversal-aware cap policy (examples)

**Definition:** For period `[start, end)` in Asia/Kolkata:

```
consumed = Σ max(0, original.amount − Σ reversal.amount)
  where original is reward credit with counts_toward_earn_cap
    and original.created_at ∈ [start, end)
  and reversal.reverses_ledger_id = original.id
```

| Scenario | Cap effect |
| --- | --- |
| Credit 25 same day, then reverse | Day consumed → 0 (capacity restored) |
| Credit 25 day D, reverse on D+1 | Day D consumed → 0; D+1 unchanged (attribution to original period) |
| Admin adjust ±N | No cap effect |
| Milestone with bypass | No cap effect |
| Over-stated reverse amount | Floored at 0 contribution |

---

## 8. Rule lifecycle & authorization

| Concern | Model |
| --- | --- |
| Who | Super Admin via `is_super_admin` + active `app_users` |
| Economy writes | **Not required** for config publish |
| Balance mutations | Still require `economy_writes_enabled` |
| Supersede | Lock current (`FOR UPDATE`) → mark `superseded_at` + `active=false` → insert next version |
| History | Prior versions retained; claims keep frozen amount/version |
| Audit | `collectibles_write_audit` → `collectible_curation_audit` |
| Seeds | `ON CONFLICT (slug, version) DO NOTHING` unchanged |

---

## 9. Concurrency (reasoned vs tested)

| Race | Strategy | Tested live? |
| --- | --- | --- |
| Same-user dual claim | Balance `FOR UPDATE` + period unique | **No** (static only) |
| Cap competition | Same lock before cap check + credit | **No** |
| Same idempotency key | Scoped unique + fingerprint | **No** |
| Concurrent reverse | Unique `reverses_ledger_id` + apply fallback | **No** |
| Rule publish vs claim | Rule `FOR UPDATE` / claim `FOR SHARE` | **No** |

---

## 10. Test evidence

```text
npx vitest run src/features/collectibles/tests/p30-7-migration-security-sql.test.ts
                 src/features/collectibles/tests/p30-7-1-economy-hardening.test.ts
                 src/features/collectibles/tests/p30-7-3-hardening-closure.test.ts
                 src/features/collectibles/tests/economy-period-key.test.ts
→ 64 passed
```

Pure unit coverage added for cap netting (`earn-cap.ts`). Static SQL assertions cover allowlist, replay-first order, config admin separation, preconditions.

---

## 11. Explicitly untested

1. Embedded PostgreSQL execution of `000003`.  
2. Production deny-path with kill switch false.  
3. Production RLS cross-user probes.  
4. Live concurrent claims/reversals/publish races.  
5. End-to-end rule publish → claim → reverse → cap restore on a real DB.

---

## 12. Kill switch confirmation

- Default `false`  
- Migration forces `false`  
- No enablement in this milestone  
- Config admin RPC does **not** flip the switch  

---

## 13. Change-control confirmation

- No production migration apply  
- No real points granted/debited/reversed  
- No commit / push / deploy / publish  
- No CMS / Storage / likeness / publication changes  
- Dirty unrelated files preserved  

---

## 14. Remaining blockers before enablement

1. Separate explicit approval to **apply** `000003` with writes still false.  
2. Production deny-path verification.  
3. Separate explicit approval to enable `economy_writes_enabled`.  
4. Optional: embedded-PG concurrency suite.  
5. Before P30.8: widen allowlist only with pack-safe debit validation.

---

## P30.8 extension note (entry types)

Table CHECK still lists `pack_spend` / `purchase_grant`. `collectibles_apply_balance_delta` **rejects** them until P30.8 explicitly adds validated branches (debit-only pack spend, inventory compensation, currency rules). Do not loosen validation early.
