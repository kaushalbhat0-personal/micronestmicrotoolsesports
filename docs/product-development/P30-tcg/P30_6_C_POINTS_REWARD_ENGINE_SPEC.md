# P30.6-C — Points Ledger & Reward Engine Spec

**Status:** Architecture proposal (not implemented)

---

## 1. Points ledger (append-only)

### Proposed tables

#### `collectibles_currency_balances`

| Column | Type | Notes |
| --- | --- | --- |
| user_id | uuid PK FK → app_users | |
| currency_code | text PK | `earned_points` \| `purchased_credits` \| … |
| balance | bigint NOT NULL CHECK ≥ 0 | Projection |
| updated_at | timestamptz | |

#### `collectibles_points_ledger`

Immutable rows only (trigger reject UPDATE/DELETE).

| Column | Type | Notes |
| --- | --- | --- |
| id | uuid PK | |
| user_id | uuid NOT NULL FK | From `auth.uid()` mapping — never client-supplied alone |
| currency_code | text NOT NULL | |
| direction | text | `credit` \| `debit` |
| amount | bigint CHECK > 0 | Absolute |
| balance_after | bigint | Snapshot after apply |
| entry_type | text | `reward` \| `pack_spend` \| `admin_adjust` \| `reversal` \| `purchase_grant` (future) |
| rule_id | uuid null | |
| rule_version | int null | |
| source_type | text | e.g. `daily_login`, `bgmi_ownership`, `pack_open`, `admin` |
| source_ref | text null | Opaque stable ref (case id, pack_opening id) |
| idempotency_key | text NOT NULL | UNIQUE |
| metadata | jsonb | Non-secret context |
| created_by | uuid null | Admin adjust actor |
| reason | text null | Required for admin_adjust |
| created_at | timestamptz | `now()` |

**Indexes:** `(user_id, currency_code, created_at DESC)`, unique `(idempotency_key)`, `(source_type, source_ref)` where useful.

### Balance update protocol

Single transaction:

1. `SELECT … FROM collectibles_currency_balances WHERE user_id=$1 AND currency_code=$2 FOR UPDATE` (insert zero row if missing).  
2. Compute `next = balance ± amount`; reject debit if `next < 0`.  
3. INSERT ledger row with `balance_after`.  
4. UPDATE balance projection.

**Concurrency:** row lock prevents double-spend.  
**Idempotency:** duplicate `idempotency_key` → return existing result (no second credit/debit).

### RLS

- No direct INSERT/UPDATE/DELETE for `anon`/`authenticated` on ledger or balances.  
- SELECT own balances + own ledger for authenticated (`user_id = app_users id for auth.uid()`).  
- Super Admin SELECT all via `is_super_admin()`.  
- Mutations only via SECURITY DEFINER RPCs.

---

## 2. Reward engine

### `collectibles_reward_rules`

| Column | Notes |
| --- | --- |
| id, slug | Stable identity |
| activity_type | Enum-like text |
| currency_code | Default `earned_points` |
| amount | Points |
| frequency | `once` \| `daily` \| `per_source_ref` |
| cooldown_seconds | Optional |
| daily_cap_contribution | Whether counts toward daily soft cap |
| eligibility_sql_key | Server registry key — **not** client SQL |
| active | bool |
| version | int — bump on amount/odds-adjacent changes |
| valid_from / valid_to | Optional |
| created_at / updated_at | |

Rule edits create new `version` rows or version column increments; claims store `rule_version`.

### `collectibles_reward_claims`

| Column | Notes |
| --- | --- |
| id | |
| user_id | |
| rule_id + rule_version | |
| idempotency_key | UNIQUE |
| period_key | e.g. `2026-12-16` for daily (FRAGIX TZ) |
| source_ref | |
| ledger_entry_id | FK |
| status | `granted` \| `rejected` \| `reversed` |
| created_at | |

**Uniques (examples):**

- Once: `(user_id, rule_id)` where frequency=once  
- Daily: `(user_id, rule_id, period_key)`  
- Per source: `(user_id, rule_id, source_ref)`

### Claim RPC shape (conceptual)

`claim_collectibles_reward(p_rule_slug text, p_idempotency_key text, p_client_context jsonb)`

Server:

1. Auth → `app_users`.  
2. Load active rule.  
3. Evaluate eligibility via **server registry** (TypeScript or DEFINER helper) — never trust `p_client_context` for truth.  
4. Enforce frequency / cooldown / soft caps.  
5. Ledger credit with idempotency.  
6. Insert claim.

---

## 3. Activity-type eligibility (registry)

| activity_type | Eligibility check | Period |
| --- | --- | --- |
| `daily_login` | Valid Auth session; claim once per `period_key` in configured TZ | Daily |
| `profile_complete` | `player_profile_is_complete(uid)` true | Once |
| `bgmi_ownership_approved` | Ownership case `approved` for uid | Once |
| `tournament_participated` | **Deferred** until participation table exists | — |
| `scrim_participated` | **Deferred** | — |

### Daily login specifics

- `period_key = to_char(timezone(fragix_tz, now()), 'YYYY-MM-DD')`.  
- Proposed default TZ: `Asia/Kolkata` (**product confirm**).  
- Do **not** accept client “I logged in” without session.  
- Optional: require `last_sign_in_at` / session freshness within window — **design in P30.7**.

### Anti-abuse

| Threat | Mitigation |
| --- | --- |
| Replay | Idempotency unique |
| Multi-claim same day | Unique (user, rule, period_key) |
| Multi-account farm | Product/risk review; device signals out of scope v1; rate limit RPCs |
| Forged verification | Read BGMI decision state only |
| Concurrent claims | Balance `FOR UPDATE` + claim unique |
| Admin abuse | Separate economy admin audit + mandatory reason |
| Client amount override | Amount from rule row only |

---

## 4. Soft caps

- Config table `collectibles_economy_runtime` (singleton): `daily_earn_cap`, `weekly_earn_cap`, `timezone`, `writes_enabled`.  
- Caps apply to sum of credits with `entry_type=reward` and `daily_cap_contribution` in period.  
- Once-milestones may bypass caps (flag on rule).

---

## 5. Admin adjustments

`admin_adjust_collectibles_balance(user_id, currency, direction, amount, reason, idempotency_key)`

- Super Admin + economy permission (propose reuse `is_super_admin` initially; split later).  
- Always new ledger row; never edit history.  
- Reason min length enforced.

---

## 6. Reversals

- New ledger `entry_type=reversal` referencing original ledger id in metadata.  
- Cannot reverse pack_spend without inventory compensation policy (usually reverse opening only via support playbook in later milestone).

---

## 7. Threat model (summary)

| Asset | Threat | Control |
| --- | --- | --- |
| Balance | Client write | RLS deny + DEFINER only |
| Reward | Forge activity | Server predicates |
| Ledger | Tamper history | Immutable triggers |
| Pack spend | Double spend | FOR UPDATE + idempotency |
| Future purchases | Mix with earned | Separate currency_code |

---

## 8. Out of scope for P30.7 implementation start

- Payment grants into `purchased_credits` (schema placeholder OK).  
- Tournament/scrim rewards until data exists.  
- Cross-user transfers.  
