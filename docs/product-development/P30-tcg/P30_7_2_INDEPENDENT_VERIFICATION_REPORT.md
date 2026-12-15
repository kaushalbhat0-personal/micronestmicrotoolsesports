# P30.7.2 — Independent P30.7.1 SQL Verification

**Role:** Independent PostgreSQL / Supabase security review  
**Date:** 2026-12-16  
**Method:** Direct inspection of migration SQL + static tests. Prior implementation/hardening reports treated as claims only, not evidence.

---

## 1. Executive verdict

# **CONDITIONAL PASS**

No **Critical** findings. No **High** findings that block a separate production-apply *review* while `economy_writes_enabled` remains false.

**CONDITIONAL** because:

1. Embedded PostgreSQL and production RPC/RLS integration were **not** executed (disclosed; required by acceptance criteria).  
2. Several **Medium** residual design gaps remain (reversal entry-type allowlist, cap accounting after reversal, rule-supersede ops RPC, greenfield-only `IF NOT EXISTS` posture).

Safe to submit for a **separate** production-apply review **only if** apply keeps the kill switch false and the Medium items are accepted or scheduled before enabling writes / shipping packs.

---

## 2. Verified baseline & checksum

| Item | Independent result |
| --- | --- |
| Branch | `feat/organiser-verification-discord` |
| HEAD | `d4aa43a28c9070514b7d107794b07010f7f709b1` |
| Migration file | `supabase/migrations/20261216000003_p30_7_points_ledger_rewards.sql` |
| Ordering | After `20261216000002` (only `000003` for this day sequence) |
| Nature | **In-place replacement** of the original unapplied P30.7 draft (same version id). Not a follow-on corrective migration. |
| Recalculated SHA-256 | `ce66b48c576d700eb224748a43d8a492cfa272235073fba093640d17441f7d41` |
| Matches reported checksum | **YES** |
| Unsafe prior draft still present | **NO** — single `000003` file; greps show no `default true` kill switch, no global `unique (idempotency_key)`, no claim-path `insert into app_users`, no `on conflict (slug) do update` |
| Production apply | **NOT performed** this review |
| Static tests re-run | **46 passed** (string/contract tests only) |

---

## 3. Findings

### Critical

*None.*

### High

*None for current unapplied / writes-disabled scope.*

### Medium

| ID | Finding | Impact |
| --- | --- | --- |
| M1 | **Reversal entry-type allowlist missing.** `admin_reverse_collectibles_ledger_entry` rejects only `entry_type = 'reversal'`. Future `pack_spend` / `purchase_grant` rows would be reversible without inventory/payment compensation. | Acceptable while packs/payments absent; **must fix before P30.8 enablement**. |
| M2 | **Cap accounting does not net out reversals.** Cap sums credits with `counts_toward_earn_cap = true`; reversals set that flag false and do not subtract the original. Period uniqueness still blocks re-claim. | Anti-double-dip safe; reversed users keep “cap burn.” Document as intentional or adjust before enable. |
| M3 | **No controlled Super Admin RPC to supersede rule versions.** Schema + immutability trigger support `superseded_at` flips, but authenticated clients have **no UPDATE grant** on rules; only service_role/SQL can supersede. | Versioning is schema-ready, not ops-ready. |
| M4 | **Greenfield-only migration shape.** `CREATE TABLE IF NOT EXISTS` will not reshape a hypothetical earlier apply of the unsafe draft. | Fine because prod head is `000002` and `000003` was never applied; do not treat as upgrade-from-draft. |
| M5 | **Idempotent retry after rule version change.** Claim fingerprint includes current rule version/amount; after supersede, retrying an old key can raise `idempotency key conflict` instead of returning the historical claim. | Fail-closed; snapshot still readable. |
| M6 | **No live concurrency proof.** SQL uses `FOR UPDATE` + uniques; concurrent duplicate reversal with *different* keys may surface raw unique_violation rather than `already_reversed`. | Integrity preserved; UX/error shape unproven. |

### Low

| ID | Finding |
| --- | --- |
| L1 | `collectibles_reward_rules_current_active_check` is effectively tautological. |
| L2 | Admin adjust does not require target `app_users.status = 'active'` (only existence). |
| L3 | Exception text (`reward not eligible`, `account not provisioned`) is mildly informative (acceptable). |
| L4 | `service_role` can bypass RLS and write tables directly — standard Supabase; operational discipline required. |
| L5 | Static tests assert SQL substrings; they do **not** execute PostgreSQL. |

---

## 4. Section A — Migration integrity

| Check | Result |
| --- | --- |
| Checksum matches report | PASS |
| Ordering after `000002` | PASS |
| Replacement vs additive | Replacement of unapplied `000003` — PASS for tree hygiene |
| Dual unsafe migration left behind | PASS (absent) |
| Dependencies at this point | PASS — `app_users`, `collectibles_runtime`, `is_super_admin`, `player_profile_is_complete`, `player_bgmi_ownership_registry_eligible`, `player_bgmi_ownership_cases`, `extensions.digest` all precede `000003` given current prod head |

---

## 5. Section B — Kill switch

| Check | Result |
| --- | --- |
| Column default `false` | PASS |
| `UPDATE … economy_writes_enabled = false` on apply | PASS |
| `collectibles_assert_economy_actor` gates writes | PASS |
| `collectibles_apply_balance_delta` re-checks switch | PASS |
| claim / admin_adjust / admin_reverse all go through asserts | PASS |
| Direct client INSERT/UPDATE/DELETE on economy tables | PASS (revoked; no write policies) |
| `collectibles_runtime` client writable | PASS (revoked from anon/authenticated; no update policy) |
| Snapshot readable while writes disabled | PASS (`get_my_collectibles_economy_snapshot` does not require writes; marks rewards not available when disabled) |
| Migration enables writes | PASS (does not) |

---

## 6. Section C — Idempotency

| Check | Result |
| --- | --- |
| Ledger unique `(user_id, operation_code, idempotency_key)` | PASS |
| Claims unique same scope | PASS |
| Fingerprint stored + compared | PASS |
| Claim fingerprint covers user, slug, version, amount, currency, period | PASS |
| Admin fingerprint covers admin, target, currency, direction, amount, reason | PASS |
| Reversal fingerprint covers admin, ledger id, user, amount, direction | PASS |
| Cross-user same key isolation | PASS (scoped by `user_id`) |
| Cross-operation isolation | PASS (`reward_claim:*` vs `admin_adjust` vs `reversal`) |
| Same-key different fingerprint | PASS (raises `idempotency key conflict`) |
| Same-key same fingerprint retry | PASS (returns prior own row) |
| Returns another user’s result | FAIL not observed — lookups filter `user_id` |
| Concurrent duplicates | PASS by design (`FOR UPDATE` + uniques); **live NOT TESTED** |

---

## 7. Section D — Reward-rule versioning

| Check | Result |
| --- | --- |
| `(slug, version)` unique | PASS |
| One current row (`superseded_at is null`) | PASS |
| Seed `ON CONFLICT DO NOTHING` | PASS (no silent rewrite) |
| Economic field UPDATE blocked by trigger | PASS |
| Claims store `amount_awarded`, `rule_version`, `rule_slug` | PASS |
| Period uniqueness by `rule_slug` (stable across versions) | PASS |
| Controlled supersede RPC | **MISSING** → M3 |

---

## 8. Section E — Account integrity

| Check | Result |
| --- | --- |
| No `INSERT INTO app_users` in economy actor | PASS |
| Missing account → `account not provisioned` | PASS |
| Inactive → `account not active` | PASS |
| Claim identity from `auth.uid()` | PASS |
| Admin target is explicit parameter (Super Admin only) | PASS |

---

## 9. Section F — Caps & eligibility

| Check | Result |
| --- | --- |
| Cap math uses ledger `counts_toward_earn_cap` + `amount` | PASS |
| Does not join current rule for historical cap sums | PASS |
| One-time uniqueness `(user_id, rule_slug, '')` | PASS |
| Daily uniqueness with Asia/Kolkata `period_key` | PASS |
| Profile / BGMI via server helpers | PASS |
| Tournament/scrim rewards absent | PASS |
| Concurrent cap enforcement | PASS by `FOR UPDATE`; **live NOT TESTED** |
| Cap behavior after reversal | See M2 |

---

## 10. Section G — Reversals

| Check | Result |
| --- | --- |
| Original immutable (UPDATE/DELETE triggers) | PASS |
| Append-only opposite entry | PASS |
| Link via `reverses_ledger_id` + unique partial index | PASS |
| Cannot reverse a reversal | PASS |
| Duplicate → `already_reversed` | PASS |
| Super Admin + kill switch | PASS |
| Permitted entry-type allowlist | **GAP** → M1 |
| Balance projection updated via debit/credit | PASS |
| Cap netting | See M2 |

---

## 11. SQL function-by-function matrix

| Function | DEFINER | `search_path=''` | Kill switch | Authz | Client EXECUTE | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `collectibles_economy_writes_allowed` | Y | Y | (reads flag) | n/a | revoked | PASS |
| `collectibles_assert_economy_actor` | Y | Y | Y | `auth.uid` + active app_users | revoked | PASS |
| `collectibles_assert_economy_admin` | Y | Y | via actor | `is_super_admin` | revoked | PASS |
| `collectibles_fragix_period_key` | Y | Y | n/a | n/a | revoked | PASS |
| `collectibles_reward_eligible` | Y | Y | n/a | session for daily | revoked | PASS |
| `collectibles_request_fingerprint` | Y | Y | n/a | n/a | revoked | PASS |
| `collectibles_apply_balance_delta` | Y | Y | Y | caller-supplied user (internal) | revoked | PASS |
| `claim_collectibles_reward` | Y | Y | via actor | session user only | authenticated | PASS |
| `get_my_collectibles_economy_snapshot` | Y | Y | read-only | session user only | authenticated | PASS |
| `admin_adjust_collectibles_balance` | Y | Y | via admin assert | Super Admin | authenticated | PASS |
| `admin_reverse_collectibles_ledger_entry` | Y | Y | via admin assert | Super Admin | authenticated | PASS w/ M1 |
| Immutability triggers | Y | Y | n/a | reject mutate | n/a | PASS |

---

## 12. RLS / grants / security review

| Control | Verdict |
| --- | --- |
| RLS enabled on balances, ledger, rules, claims | PASS |
| REVOKE ALL from public/anon/authenticated then GRANT SELECT only | PASS |
| No client INSERT/UPDATE/DELETE grants | PASS |
| SELECT own row or `is_super_admin()` | PASS |
| Rules visible when `active and superseded_at is null` (or admin) | PASS |
| PUBLIC execute revoked on DEFINER helpers | PASS |
| Schema-qualified `public.` / `extensions.digest` | PASS |
| Cross-user data via RPC | Not observed for claim/snapshot; admin adjust/reverse are Super Admin by design |

---

## 13. Test coverage matrix

| Case | Static/unit | Embedded PG | Production |
| --- | --- | --- | --- |
| Checksum / fail-closed default | PASS (re-verified) | NOT RUN | NOT TESTED |
| Scoped idempotency + fingerprint strings | PASS | NOT RUN | NOT TESTED |
| Cross-user / cross-operation key design | PASS (SQL review) | NOT RUN | NOT TESTED |
| Concurrent claims | Design PASS | NOT RUN | NOT TESTED |
| Kill switch disabled | PASS (SQL) | NOT RUN | NOT TESTED |
| Rule version seed immutability | PASS | NOT RUN | NOT TESTED |
| Missing/inactive app_users | PASS (SQL) | NOT RUN | NOT TESTED |
| Cap math source | PASS (SQL) | NOT RUN | NOT TESTED |
| Duplicate reversal | PASS (SQL) | NOT RUN | NOT TESTED |
| Asia/Kolkata unit mirror | PASS | NOT RUN | NOT TESTED |
| Live RPC deny while switch off | — | NOT RUN | NOT TESTED |
| Live RLS cross-user SELECT | — | NOT RUN | NOT TESTED |

**Independent re-run:** `46 passed` — confirms test *presence* and assertions, **not** database execution.

Tests are largely substring/contract checks. They correctly disclose missing PG/prod lanes; they do **not** prove transactional behavior under concurrency.

---

## 14. Explicitly untested

1. Actual Postgres execution of `000003` (embedded or remote).  
2. Production claim deny while kill switch false.  
3. Production RLS probes (user A cannot read user B ledger).  
4. True concurrent claim/reversal races.  
5. Digest/`extensions` resolution under DEFINER empty `search_path` at runtime (pattern matches other migrations; still unproven here).  
6. Rule supersede operational path.  
7. Cap totals after reversal scenarios.  
8. Admin adjust against suspended targets.

---

## 15. Safe for separate production-apply review?

**YES — CONDITIONAL**, with all of the following:

1. Apply review treats migration as **greenfield** (never applied before).  
2. Post-apply verification confirms `economy_writes_enabled = false`.  
3. No write enablement in the same change window.  
4. Medium items M1–M2 accepted as known debts or remediated before enabling writes / packs.  
5. Integration proof (embedded or controlled prod deny-path) scheduled before enabling writes.

---

## 16. Remaining remediation steps (ordered)

1. **Before enabling economy writes:** run deny-path production RPC tests (claim must fail closed).  
2. **Before P30.8 packs:** add reversal allowlist (`reward`, `admin_adjust` only unless inventory-safe).  
3. **Product decision on M2:** document cap-burn-on-reverse as intentional, or subtract reversed amounts in cap math.  
4. **Optional:** admin RPC to supersede reward rule versions without service_role SQL.  
5. **Optional:** on idempotency hit, return stored claim even if current-rule fingerprint differs (still never cross-user).  
6. Add embedded-PG or staging transactional tests for concurrency + fingerprint conflict.

---

## 17. Diff vs original unsafe P30.7 draft (inspected)

Original draft problems addressed in current `000003`:

| Original risk | Current SQL |
| --- | --- |
| `economy_writes_enabled default true` | `default false` + force update false |
| Global `unique (idempotency_key)` | Scoped `(user_id, operation_code, key)` + fingerprint |
| Cross-user idempotency replay | Lookups bind `user_id` |
| `INSERT app_users` on claim | Removed; require provisioned active account |
| `ON CONFLICT (slug) DO UPDATE` seed | `ON CONFLICT (slug, version) DO NOTHING` |
| Cap join to mutable rules | Frozen `counts_toward_earn_cap` on ledger |
| No reversals | `admin_reverse_collectibles_ledger_entry` |

---

**Bottom line:** Independent SQL review supports **CONDITIONAL PASS**. Checksum matches. Hardening claims for kill switch, scoped idempotency, account integrity, and RLS write denial hold under inspection. Do not treat static tests as Postgres proof. Do not enable writes until deny-path integration evidence exists.
