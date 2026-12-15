# P30.6-D — Pack Engine Spec

**Status:** Architecture proposal (not implemented)

---

## 1. Goals

Server-authoritative pack opening with:

- Cryptographically secure randomness (`gen_random_bytes` / `pgcrypto` or Node `crypto.randomInt` inside a single DB transaction via RPC).  
- Prefer **one SECURITY DEFINER RPC** that does debit + draws + inventory inserts so atomicity is guaranteed.  
- Versioned probability snapshots frozen per opening.  
- No client RNG, no reroll, no partial debit.

---

## 2. Proposed tables

### `collectibles_pack_definitions`

| Column | Notes |
| --- | --- |
| id, slug, name, description | |
| currency_code | Initial: `earned_points` only |
| cost_amount | |
| cards_per_open | e.g. 3 / 5 |
| active | |
| game_key | e.g. `bgmi` \| `all` |
| valid_from / valid_to | Event packs |
| max_opens_per_user | Optional null = unlimited |
| duplicate_policy | `allow` (v1) |

### `collectibles_pack_versions`

Immutable version when odds or pool change.

| Column | Notes |
| --- | --- |
| id | |
| pack_id | |
| version | int |
| probability_table | jsonb — rarity → weight |
| pool_fingerprint | hash of eligible face IDs at publish |
| created_at, created_by | |
| notes | |

Opening stores `pack_version_id` — never mutate old versions.

### `collectibles_pack_pool_entries` (or derived query)

Maps pack_version → eligible canonical faces:

- `face_kind`: `player_face` \| `achievement_face`  
- `face_id` → `collectible_player_faces.id` or `collectible_achievements.id`  
- `rarity` denormalized from face (must match CMS rarity)  
- Eligibility: face must be `approved` or `published` (**product lock**); asset `public_eligible` if shown publicly; likeness gates for public reveal  

Empty rarity bucket → pack_version cannot activate.

### `collectibles_pack_openings`

| Column | Notes |
| --- | --- |
| id | |
| user_id | |
| pack_id, pack_version_id | |
| idempotency_key | UNIQUE |
| currency_code, cost_amount | Snapshot |
| ledger_debit_id | |
| rng_seed_id / commit | Optional audit; do not leak before reveal |
| results | jsonb array of draws OR child table |
| created_at | |

### `collectibles_pack_opening_results`

| Column | Notes |
| --- | --- |
| opening_id | |
| slot_index | 0..n-1 |
| face_kind, face_id | |
| rarity | |
| was_duplicate | bool at time of grant |
| inventory_item_id | |

---

## 3. Opening algorithm (server)

`open_collectibles_pack(p_pack_slug, p_idempotency_key)`

1. Auth + economy `writes_enabled`.  
2. Resolve active pack + **current** pack_version.  
3. Idempotency: if key exists, return prior opening (same results).  
4. Lock user balance `FOR UPDATE`; debit `cost_amount` of `earned_points` (reject if insufficient).  
5. For each slot:  
   a. Draw rarity from weights using CSPRNG.  
   b. Uniform draw among pool faces of that rarity (reject if empty → abort whole TX).  
6. Insert inventory rows (allow duplicates).  
7. Insert opening + results.  
8. Commit; return results DTO (card ViewModels via shared mapper — signed URLs minted after commit in app layer).

**Animation rule:** Client may animate only **after** receiving opening id + results. Animation never selects rarity.

---

## 4. Probability semantics (disclose clearly)

| Concept | Definition |
| --- | --- |
| P(rarity) | Weight(rarity) / Σ weights |
| P(specific card \| rarity) | 1 / \|pool_rarity\| |
| P(specific card) | P(rarity) × P(card\|rarity) |
| P(duplicate) | Depends on user inventory ∩ pool — **not** a fixed pack weight; show as “duplicates allowed” |
| P(≥1 Legendary in n cards) | \(1 - (1-p_L)^n\) for independent draws |

Example Standard (weights above): Legendary ~1% per card; 3-card pack ≈ 2.97% chance ≥1 Legendary.

**No pity** in v1 unless explicitly versioned later.

---

## 5. Odds disclosure UX

Before open:

- Pack name, cost, cards_per_open  
- Table of rarity %  
- Note: “Odds apply per card. Specific card odds depend on pool size. Duplicates possible.”  
- Pack version label (e.g. v3)

---

## 6. Failure modes

| Failure | Behavior |
| --- | --- |
| Insufficient balance | No ledger write |
| Inactive pack | Error |
| Empty pool / empty rarity | Error; no debit |
| Mid-draw exception | Full rollback |
| Duplicate idempotency key | Return original opening |

---

## 7. Security

- RNG only server-side.  
- No preview of next result.  
- Rate limit opens.  
- Super Admin configures packs; organisers cannot.  
- Changing odds = new `pack_versions` row; historical openings unchanged.  

---

## 8. Future purchased currency

When enabled: pack_definitions may accept `purchased_credits` or dual pricing rows — **not** in client now. Ledger already separates currency codes.  
