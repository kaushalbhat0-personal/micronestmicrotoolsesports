# P30.6-F — Database & Security Proposal

**Status:** Architecture proposal — **do not apply** until milestone gates  
**Production project:** `knniommcyyhbyiwljisk`  
**Verified migration head (audit):** `20261216000002`

---

## 1. Design principles

1. **Append-only** for ledger, openings, inventory grants, admin adjustments.  
2. **No client writes** to economy tables (RLS deny; RPC-only).  
3. **SECURITY DEFINER** only for atomic claim/open/adjust; `search_path = ''`; revoke PUBLIC; grant authenticated/service as appropriate.  
4. **Never trust client user_id** — use `auth.uid()` mapped to `app_users`.  
5. **Reuse** CMS faces, display assets, signed URL delivery, Super Admin auth.  
6. **Separate currencies** from day one (`earned_points` vs future `purchased_credits`).

---

## 2. Proposed schema (smallest practical)

### 2.1 Accounts & ledger

Canonical names (aligned with P30.6-C):

```text
collectibles_currency_balances
  user_id uuid NOT NULL → app_users
  currency_code text NOT NULL  -- 'earned_points' | 'purchased_credits' (latter unused in app v1)
  balance bigint NOT NULL DEFAULT 0 CHECK (balance >= 0)
  updated_at timestamptz
  PRIMARY KEY (user_id, currency_code)

collectibles_points_ledger
  id uuid PK
  user_id uuid NOT NULL
  currency_code text NOT NULL
  direction text NOT NULL  -- credit | debit
  amount bigint NOT NULL CHECK (amount > 0)
  balance_after bigint NOT NULL
  entry_type text NOT NULL
    -- reward | pack_spend | admin_adjust | reversal | purchase_grant (future)
  rule_id uuid NULL
  rule_version int NULL
  source_type text NOT NULL
  source_ref text NULL
  idempotency_key text NOT NULL UNIQUE
  created_by uuid NULL  -- admin for adjust
  reason text NULL  -- required for admin_adjust
  metadata jsonb NOT NULL DEFAULT '{}'
  created_at timestamptz NOT NULL DEFAULT now()
```

**Balance projection:** update `collectibles_currency_balances.balance` inside same transaction as ledger insert after `SELECT … FOR UPDATE` on account row.

### 2.2 Rewards

```text
collectibles_reward_rules
  id uuid PK
  code text UNIQUE NOT NULL  -- daily_login, profile_complete, …
  activity_type text NOT NULL
  point_amount bigint NOT NULL CHECK (point_amount > 0)
  currency_code text NOT NULL DEFAULT 'earned_points'
  cadence text NOT NULL  -- once | daily | repeatable | milestone
  cooldown_seconds int NULL
  max_claims_per_period int NULL
  eligibility jsonb NOT NULL DEFAULT '{}'
  is_active boolean NOT NULL DEFAULT false
  version int NOT NULL DEFAULT 1
  created_at / updated_at / created_by

collectibles_reward_claims
  id uuid PK
  user_id uuid NOT NULL
  rule_id uuid NOT NULL
  rule_version int NOT NULL
  period_key text NOT NULL  -- '' for once; 'YYYY-MM-DD' Asia/Kolkata for daily
  idempotency_key text NOT NULL
  ledger_entry_id uuid NOT NULL
  created_at timestamptz NOT NULL
  UNIQUE (user_id, rule_id, period_key)  -- for once/daily
  UNIQUE (idempotency_key)
```

### 2.3 Packs

```text
collectibles_pack_definitions
  id, code UNIQUE, display_name, description
  currency_code, base_cost (display only — cost lives on version)
  is_active, created_at, …

collectibles_pack_versions
  id uuid PK
  pack_id uuid NOT NULL
  version int NOT NULL
  cost bigint NOT NULL
  probability_table jsonb NOT NULL  -- rarity weights + pool filters
  eligible_pool jsonb NOT NULL  -- face status, edition, game
  cards_per_open int NOT NULL DEFAULT 1
  max_opens_per_user int NULL
  active_from / active_to timestamptz NULL
  is_active boolean
  UNIQUE (pack_id, version)

collectibles_pack_openings
  id uuid PK
  user_id uuid NOT NULL
  pack_version_id uuid NOT NULL
  idempotency_key text NOT NULL UNIQUE
  cost_ledger_entry_id uuid NOT NULL
  rarity_drawn text NOT NULL
  face_kind text NOT NULL
  face_id uuid NOT NULL
  inventory_item_id uuid NOT NULL
  odds_snapshot jsonb NOT NULL  -- exact table used
  rng_meta jsonb NOT NULL  -- algorithm id, not seed leak
  created_at timestamptz NOT NULL
```

### 2.4 Inventory & feature

```text
collectibles_inventory_items
  id uuid PK
  user_id uuid NOT NULL
  face_kind text NOT NULL CHECK (face_kind IN ('player','achievement'))
  face_id uuid NOT NULL
  acquired_via text NOT NULL
  opening_id uuid NULL
  created_at timestamptz NOT NULL
  -- no UPDATE of face_id; soft-delete forbidden in v1

collectibles_user_featured
  user_id, inventory_item_id, sort_order
  UNIQUE (user_id, inventory_item_id)

collectibles_user_collection_prefs
  user_id PK
  collection_visibility text NOT NULL DEFAULT 'private'
```

### 2.5 Audit

```text
collectibles_economy_audit_log
  id, actor_user_id, action, entity_type, entity_id, before jsonb, after jsonb, reason, created_at
```

Manual adjust → ledger + audit row.

---

## 3. What we do **not** create

| Existing | Reuse |
| --- | --- |
| app_users, player_profiles | identity |
| historical_players, collectible_* faces/editions/assets | cards |
| likeness_permissions | consent |
| Storage + signed URL RPCs | art delivery |
| Super Admin helpers | authz |

No parallel subject/face/edition tables.

---

## 4. RLS outline

| Table | SELECT | INSERT/UPDATE/DELETE |
| --- | --- | --- |
| currency_balances | own row | deny (RPC only) |
| points_ledger | own rows; Super Admin all | deny |
| reward_rules | active rules to authenticated (or via RPC) | Super Admin only |
| reward_claims | own | deny |
| pack_* | read active defs/versions | Super Admin write |
| pack_openings | own; Super Admin all | deny |
| inventory | own; public showcase via SECURITY DEFINER list RPC | deny |
| featured / prefs | own; public fields via RPC | own update prefs/feature via RPC |
| audit_log | Super Admin | deny |

**Anon:** no economy table access. Public showcase = dedicated RPC returning non-sensitive fields + face ids for signed art.

---

## 5. RPC contracts (server-authorized)

| RPC | Caller | Behavior |
| --- | --- | --- |
| `claim_collectibles_reward(rule_code, idempotency_key)` | authenticated | Validates eligibility server-side; FOR UPDATE account; insert claim+ledger |
| `open_collectibles_pack(pack_code, idempotency_key)` | authenticated | Lock account; deduct; CSPRNG; insert opening+inventory; snapshot odds |
| `admin_adjust_collectibles_points(target_user, currency, delta, reason, idempotency_key)` | Super Admin | Ledger + audit; never mutate history |
| `list_my_collectibles_*` | authenticated | Inventory DTOs |
| `set_featured_collectible` / `set_collection_visibility` | authenticated | Ownership checks |
| `list_public_community_showcase` | anon/auth | Visibility-filtered |

All DEFINER RPCs: validate `auth.uid()`, map to `app_users.id`, reject suspended.

---

## 6. Transaction & concurrency

```text
BEGIN;
  SELECT balance FROM accounts WHERE user_id=$1 AND currency=$2 FOR UPDATE;
  -- eligibility / pack validation
  INSERT ledger …;
  UPDATE accounts SET balance = balance + delta … CHECK >= 0;
  INSERT claim | opening | inventory …;
COMMIT;
```

Concurrent spend: second txn waits on lock; fails if insufficient balance.  
Idempotent retry: same key returns prior result without double credit/debit.

---

## 7. SECURITY DEFINER checklist

For each function:

- [ ] `SET search_path = ''`  
- [ ] Schema-qualify `public.` / `storage.`  
- [ ] `REVOKE ALL ON FUNCTION … FROM PUBLIC`  
- [ ] `GRANT EXECUTE` only to `authenticated` or `service_role`  
- [ ] Caller identity from `auth.uid()`  
- [ ] Super Admin check for admin_*  
- [ ] No dynamic SQL from user input  
- [ ] No return of service-role secrets  

---

## 8. Indexes (initial)

- ledger `(user_id, created_at DESC)`  
- ledger unique idempotency  
- claims `(user_id, rule_id, period_key)`  
- openings `(user_id, created_at DESC)`  
- inventory `(user_id, face_kind, face_id)`  
- inventory `(user_id, created_at DESC)`  

---

## 9. Future purchase extension points

| Concept | Now | Later |
| --- | --- | --- |
| earned_points | Active | Unchanged |
| purchased_credits | Enum reserved; **no client UI** | Separate ledger rows `entry_type=purchase_credit` |
| payment_transactions | **Not created** | New table FK to ledger; never merge balances |

Migration implication: adding payment tables does not rewrite ledger; pack versions may accept either currency via explicit `currency_code` on version.

---

## 10. Threat model (summary)

| Threat | Mitigation |
| --- | --- |
| Self-award points | No client ledger write; claim RPC checks server state |
| Replay | Idempotency + unique constraints |
| Concurrent double-spend | FOR UPDATE + balance check |
| Client RNG / rarity forge | Server CSPRNG only; ignore client rarity |
| Enumerate future packs | No pre-generation of openings |
| Admin abuse | Mandatory reason + audit; separate from publish perms |
| Cross-tenant inventory | RLS + uid binding |
| Signed URL abuse | Existing TTL/skew; private bucket |
| Organiser escalate | Economy RPCs Super Admin only |

---

## 11. Migration strategy (later milestones)

| Milestone | Migrations (illustrative names) |
| --- | --- |
| P30.7 | accounts, ledger, rules, claims, claim RPC |
| P30.8 | packs, versions, openings, open RPC |
| P30.9 | inventory, featured, prefs, list RPCs |
| P31.0 | public showcase RPCs (if not in 9) |
| P31.1 | admin adjust + audit + CMS economy UI |

**Each apply requires separate explicit user approval.** Rollback = disable RPCs + feature flags; never DELETE ledger rows.  
