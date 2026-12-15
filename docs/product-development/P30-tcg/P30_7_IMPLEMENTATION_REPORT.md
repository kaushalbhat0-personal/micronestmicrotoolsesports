# P30.7 — Points Ledger + Initial Reward Engine

**Status:** Implementation complete — hardened P30.7.1 → verified P30.7.2 → closed P30.7.3 → **production applied P30.7.4** (writes still fail-closed)  
**Date:** 2026-12-16  
**Hardening:** See `P30_7_1_SECURITY_HARDENING_REPORT.md`  
**Independent verification:** See `P30_7_2_INDEPENDENT_VERIFICATION_REPORT.md` — verdict **CONDITIONAL PASS** (then-checksum `ce66b48c…`; Medium findings recorded).  
**Hardening closure:** See `P30_7_3_HARDENING_CLOSURE_REPORT.md` — Medium findings + replay defect addressed; checksum **`ab4f517b3de02115188c7fb5cd56af23334190445974f7535a154fda4c7596e0`**.  
**Production release:** See `P30_7_4_PRODUCTION_RELEASE_REPORT.md` — migration `20261216000003` applied to `knniommcyyhbyiwljisk`; `economy_writes_enabled` remains **false**.

---

## 1. Actual baseline

| Item | Value |
| --- | --- |
| Branch | `feat/organiser-verification-discord` |
| HEAD | `d4aa43a28c9070514b7d107794b07010f7f709b1` |
| Production project | `knniommcyyhbyiwljisk` |
| Production migration head (verified) | `20261216000003` (applied P30.7.4) |
| Migration | `20261216000003_p30_7_points_ledger_rewards.sql` |
| SHA-256 (P30.7.1 / pre-closure) | `ce66b48c576d700eb224748a43d8a492cfa272235073fba093640d17441f7d41` |
| SHA-256 (P30.7.3 closure / applied) | `ab4f517b3de02115188c7fb5cd56af23334190445974f7535a154fda4c7596e0` |
| Dirty tree | Unrelated P15/P30.5 paths preserved unstaged |
| Commit / push | See `P30_7_4_PRODUCTION_RELEASE_REPORT.md` |
| Production apply | **Applied** — writes remain fail-closed |
| Economy writes | **Fail-closed** (`economy_writes_enabled` default + forced `false`) |

---

## 2. Schema changes (prepared, not applied)

### Extended

- `collectibles_runtime`
  - `economy_writes_enabled` (**default false**; migration forces false — P30.7.1)
  - `fragix_timezone` (check = `Asia/Kolkata`)
  - `daily_earn_cap` (default 100)
  - `weekly_earn_cap` (default 500)

### New tables

| Table | Role |
| --- | --- |
| `collectibles_currency_balances` | Per-user × currency projection (`earned_points` / reserved `purchased_credits`) |
| `collectibles_points_ledger` | Append-only ledger; UPDATE/DELETE trigger-rejected |
| `collectibles_reward_rules` | Immutable `(slug, version)` rows; current = `superseded_at is null` |
| `collectibles_reward_claims` | Idempotent claims; unique `(user_id, rule_slug, period_key)`; stores `amount_awarded` |

### Not created

- Pack / inventory / payment / tournament / scrim tables  
- No Storage or face-publication changes  

---

## 3. Migration details

- File: `supabase/migrations/20261216000003_p30_7_points_ledger_rewards.sql`
- Header states production apply is **not** authorized by the file alone
- Checksum: see §1
- Rollback posture: set `economy_writes_enabled = false`; drop RPCs if needed; **never DELETE ledger rows**

---

## 4. RPC contracts

| RPC | Grant | Behavior |
| --- | --- | --- |
| `claim_collectibles_reward(p_rule_slug, p_idempotency_key)` | `authenticated` | Auth via `auth.uid()`; amount from rule only; scoped idempotency + fingerprint; `FOR UPDATE`; returns jsonb |
| `get_my_collectibles_economy_snapshot()` | `authenticated` | Own balance, reward statuses, recent ledger, `economy_writes_enabled` |
| `admin_adjust_collectibles_balance(...)` | `authenticated` | Super Admin; reason ≥8; scoped idempotency + fingerprint |
| `admin_reverse_collectibles_ledger_entry(...)` | `authenticated` | Super Admin; immutable opposite entry; one reversal per original |

Internal (revoked from `authenticated`):  
`collectibles_assert_economy_actor`, `collectibles_assert_economy_admin`, `collectibles_apply_balance_delta`, `collectibles_reward_eligible`, `collectibles_fragix_period_key`, `collectibles_request_fingerprint`, `collectibles_economy_writes_allowed`.

All DEFINER entrypoints: `SET search_path = ''`, schema-qualified names, `REVOKE` from `PUBLIC`/`anon`.

---

## 5. RLS policies

- All four economy tables: RLS on; **no** INSERT/UPDATE/DELETE grants to clients  
- SELECT: own `user_id = auth.uid()` **or** `is_super_admin()`  
- Reward rules: active rows (or all for Super Admin)  
- Browser cannot mutate balances/ledger/claims/rules  

---

## 6. Reward rule definitions (seeded)

| Slug | Amount | Frequency | Eligibility | Cap bypass |
| --- | --- | --- | --- | --- |
| `daily_login` | 25 | daily | Authenticated session; period = FRAGIX day | No (counts toward daily/weekly soft caps) |
| `profile_completion` | 150 | once | `player_profile_is_complete(uid)` | Yes |
| `bgmi_ownership_approved` | 200 | once | `player_bgmi_ownership_registry_eligible(uid)` | Yes |

**Profile completion fields (authoritative SQL):** handle, display_name, (avatar_path OR bio), ≥1 `player_game_profiles` row.

**BGMI:** approved ownership case whose claimed ID still matches live BGMI `game_user_id`. Pending/rejected/incomplete do **not** qualify.

**Blocked (not seeded):** tournament participation, scrim participation.

---

## 7. Idempotency strategy (P30.7.1)

1. Client supplies `idempotency_key` (≥8 chars) — **not** an authorization proof.  
2. Unique on `(user_id, operation_code, idempotency_key)` for ledger and claims.  
3. `request_fingerprint` validated on every replay; mismatch → conflict (no other-user data).  
4. Period uniqueness on `(user_id, rule_slug, period_key)` across rule versions.  
5. Claim path locks balance row **before** credit+claim to serialize concurrent requests.  
6. Identical retry returns prior claim amounts/versions; never another user's row.  

---

## 8. Timezone handling

- Timestamps stored as `timestamptz` (UTC).  
- Daily `period_key` = `to_char((now() AT TIME ZONE 'Asia/Kolkata'), 'YYYY-MM-DD')` via `collectibles_fragix_period_key`.  
- Client/browser timezone is ignored for eligibility.  
- Soft-cap day/week windows computed in Asia/Kolkata.

---

## 9. Application surface

| Path | Role |
| --- | --- |
| `/workspace/player/rewards` | Balance, reward statuses, claim actions, recent ledger |
| `src/features/collectibles/server/economy.ts` | Snapshot + claim service |
| `src/features/collectibles/server/economy-actions.ts` | Server Action |
| `src/features/collectibles/components/rewards-panel.tsx` | Mobile-first UI |
| Player home nav | Link to Collectibles rewards |

No packs, inventory, or community showcase UI.

---

## 10. Security test evidence

### Static / unit (PASS) — includes P30.7.1

```
npx vitest run src/features/collectibles/tests/p30-7-migration-security-sql.test.ts
                 src/features/collectibles/tests/p30-7-1-economy-hardening.test.ts
                 src/features/collectibles/tests/economy-period-key.test.ts
→ 46 passed
```

Covers: fail-closed kill switch, scoped idempotency + fingerprints, immutable rule versions, no app_users auto-insert, frozen cap accounting, reversals, RLS/DEFINER shape, Asia/Kolkata boundaries, no client amount authority.

### Embedded PostgreSQL

**NOT RUN** this milestone (optional supplement only).

### Production schema inspection

- Migration list verified: remote head `20261216000002`  
- `20261216000003` **absent** on remote  

### Production authenticated RPC / RLS / browser smoke

**NOT TESTED** — blocked until migration apply is explicitly approved.

| Scenario | Status |
| --- | --- |
| First eligible claim | NOT TESTED (prod) |
| Repeated / concurrent claim | Static concurrency design + unit; prod NOT TESTED |
| Cross-user ledger read | Policy present; prod NOT TESTED |
| Forged user id | RPC uses `auth.uid()` only; prod NOT TESTED |
| Negative balance | CHECK + debit guard in SQL; prod NOT TESTED |
| Daily TZ boundary | Unit mirror of Kolkata key; SQL prod NOT TESTED |
| Profile / BGMI eligibility | Wired to existing predicates; prod NOT TESTED |
| Ledger immutability | Trigger SQL reviewed; prod NOT TESTED |
| Unauthorized admin adjust | Assert uses `is_super_admin`; prod NOT TESTED |

---

## 11. Production verification status

| Check | Result |
| --- | --- |
| Migration applied | **NO** |
| RPCs live | **NO** |
| Real points awarded | **NO** |
| CMS / Storage / publication unchanged | **YES** (no edits to those migrations/policies) |

---

## 12. Remaining risks / limitations

1. Until apply, rewards page shows a soft error that the ledger may be pending.  
2. After apply, claims remain denied until a **separate** enable of `economy_writes_enabled`.  
3. Soft caps are proposal defaults (100/day, 500/week) — product may retune.  
4. One-time milestones bypass soft caps (documented policy).  
5. Multi-account farming / device signals out of scope for v1.  
6. Admin economy UI not built (adjust/reverse RPCs exist for Super Admin callers).  
7. Face publication still disabled — unrelated to P30.7, still blocks curated HoF.  
8. Tournament/scrim rewards remain unavailable until participation sources exist.  
9. Live concurrency/fingerprint proof deferred until post-apply verification (see P30.7.1 report).

---

## 13. Exact next milestone

**P30.8 — Secure Pack Engine and Randomized Pack Opening**

Requires:

1. Explicit approval to **apply** `20261216000003` (or proceed with P30.8 schema designing against applied P30.7).  
2. Product lock: pack pool eligibility (`approved` vs `published` faces).  
3. Implement pack definitions/versions, CSPRNG open RPC, atomic debit+inventory, odds disclosure UI.

---

## Acceptance criteria checklist

| # | Criterion | Local | Prod |
| --- | --- | --- | --- |
| 1 | Append-only secure ledger | Designed + SQL | Pending apply |
| 2 | Browser cannot mutate balance | RLS + no grants | Pending apply |
| 3 | Idempotent claims | Unique + replay path | Pending apply |
| 4 | Daily = Asia/Kolkata | SQL + unit | Pending apply |
| 5 | Profile server-validated | `player_profile_is_complete` | Pending apply |
| 6 | BGMI server-validated | registry eligible helper | Pending apply |
| 7 | Tournament/scrim disabled | Not seeded | N/A |
| 8 | No payments | Confirmed absent | N/A |
| 9 | Cross-user denied | RLS policies | Pending apply |
| 10 | Concurrency/replay/auth tests | Static + unit | Prod NOT TESTED |
| 11 | CMS unchanged | Confirmed | Confirmed |
| 12 | Docs limitations | This report | — |
