# P30.6 — Final Architecture Report

**FRAGIX Collectibles Economy & Platform Architecture**  
**Date:** 2026-12-16  
**Milestone type:** Architecture only — **no** migrations applied, **no** production mutations, **no** publish/deploy/commit/push

---

## 1. Executive verdict

FRAGIX already owns a **secure Collectibles CMS foundation** (faces, assets, private Storage, app-gated signed URLs, Super Admin curation). It does **not** yet own a user economy. P30.6 defines a **single modular extension**: append-only multi-currency ledger → server reward claims → atomic pack open → inventory of **canonical face IDs** → curated HoF + community showcase — without a second card schema, without payments, and without inventing rewards for activities that lack authoritative sources.

**Ship path:** P30.7 ledger/rewards → P30.8 packs → P30.9 collection UI → P31.0 public showcase (after publish policy) → P31.1 admin economy ops.

---

## 2. Actual repository baseline

| Item | Verified value |
| --- | --- |
| Branch | `feat/organiser-verification-discord` |
| HEAD | `d4aa43a28c9070514b7d107794b07010f7f709b1` |
| Production Supabase | `knniommcyyhbyiwljisk` |
| Migration head | `20261216000002` |
| Economy tables | **Absent** |
| Face `published` | **RPC-disabled**; curated gallery empty |
| This milestone mutations | **None** |

Documents produced:

1. `P30_6_A_EXISTING_ARCHITECTURE_AUDIT.md`  
2. `P30_6_B_COLLECTIBLES_ECONOMY_SPEC.md`  
3. `P30_6_C_POINTS_REWARD_ENGINE_SPEC.md`  
4. `P30_6_D_PACK_ENGINE_SPEC.md`  
5. `P30_6_E_INVENTORY_AND_GALLERY_SPEC.md`  
6. `P30_6_F_DATABASE_AND_SECURITY_PROPOSAL.md`  
7. `P30_6_G_UX_BLUEPRINT.md`  
8. `P30_6_H_IMPLEMENTATION_ROADMAP.md`  
9. This report  

---

## 3. Existing systems reused

- Auth + `app_users` / profiles  
- Super Admin (`is_super_admin` / `requireSuperAdmin`)  
- Historical players, subjects, claims, likeness  
- `collectible_*` faces, editions, career facts, display assets  
- Private `collectibles-display` + signed delivery  
- `CollectibleCardViewModel` + P30.4-B1 chrome  
- `listPublishedGalleryFaces` (curated HoF)  
- CMS at `/workspace/admin/collectibles`  
- Runtime kill-switch / audit patterns from curation  

**Not reused as economy:** TCG identity cards, marketplace billing, client analytics as points source.

---

## 4. Proposed economy

- Currency: `earned_points` active; `purchased_credits` reserved, **client-hidden**.  
- Earn via platform participation; spend on packs only.  
- No expiry, no streak-loss punishment, no trading/marketplace.  
- Example: daily 25, profile 150 once, BGMI verify 200 once; Standard pack 100 / 3 cards; Elite 250 / 5.  
- Soft caps proposed (~100/day, ~500/week excluding once-milestones).  
- Values **configurable**, not locked.

---

## 5. Reward model

- Versioned `collectibles_reward_rules` + unique claims (`once` / `daily` period_key / `per_source_ref`).  
- Idempotent `claim_collectibles_reward`; `FOR UPDATE` on balance.  
- **Ready (with new claim infra):** daily login (server day + TZ), profile complete, BGMI ownership approved.  
- **Blocked:** tournament / scrim until participation schema exists.  
- Anti-abuse: no client-forged events; no self-award; replay via unique keys; organisers cannot grant economy.

---

## 6. Pack probability model

- Versioned packs; opening freezes odds + pool fingerprint.  
- Server CSPRNG; atomic debit + inventory; no client RNG.  
- Example Standard weights: 55 / 25 / 14 / 5 / 1 (C→L).  
- Disclose rarity odds pre-open; no pity unless implemented and versioned.  
- Duplicates allowed; no reroll.

---

## 7. Inventory model

- One row per copy → face_kind + face_id.  
- Featured only if owned; visibility private by default.  
- Progress = unique owned / eligible pool.  
- Ownership ≠ historical achievement.

---

## 8. Hall of Fame model

| Area | Source |
| --- | --- |
| Curated | CMS `published` faces + existing gallery delivery |
| Community | Public collections of owned canonical faces |

Keep discovery, publication, ownership, and consent **separate**.

---

## 9. Database / security proposal

- Smallest new tables: balances, ledger, rules, claims, packs, versions, pool, openings, results, inventory, featured, prefs, economy audit.  
- RLS: no direct client writes; SELECT own; Super Admin inspect.  
- SECURITY DEFINER RPCs with empty `search_path`, revoked PUBLIC, `auth.uid()` binding.  
- Future payments = new grant path + `purchased_credits` — never merge balances.

---

## 10. UX blueprint

Earn hub → rewards → pack confirm (odds) → **server result then** reveal → My Collection → public curated + community showcase. Brand: Arena / Saffron / Silver; Green only for verified success. Reuse P30.4-B1 cards only.

---

## 11. Implementation roadmap

P30.7 ledger+rewards → P30.8 packs (+ inventory rows) → P30.9 collection UX → P31.0 HoF/community → P31.1 admin economy. Each migration apply needs explicit approval.

---

## 12. Risks & unresolved product decisions

| # | Item | Impact |
| --- | --- | --- |
| 1 | Face `published` still disabled | Curated HoF empty; pack pool eligibility unclear |
| 2 | No tournament/scrim participation ledger | Cannot ship those rewards honestly |
| 3 | FRAGIX daily timezone not locked in code | Propose Asia/Kolkata — **needs product confirm** |
| 4 | Pack pool: `approved` vs `published` | Must lock before P30.8 |
| 5 | Dirty worktree | Preserve; no broad git add |
| 6 | Economy vs publish admin perms | Keep separate in P31.1 |

---

## 13. Exact next milestone & implementation prompt

### Next: **P30.7 — Points ledger and reward engine**

**Prompt (copy-ready):**

```text
# RCCF — FRAGIX P30.7
# Points ledger + reward engine (implement)

Implement ONLY P30.7 per docs/product-development/P30-tcg/P30_6_C_POINTS_REWARD_ENGINE_SPEC.md
and P30_6_F_DATABASE_AND_SECURITY_PROPOSAL.md / P30_6_H_IMPLEMENTATION_ROADMAP.md.

Scope:
- collectibles_currency_balances + collectibles_points_ledger (append-only)
- collectibles_reward_rules + collectibles_reward_claims
- SECURITY DEFINER claim_collectibles_reward with auth.uid(), FOR UPDATE, idempotency
- Rules: daily_login, profile_completion, bgmi_ownership_approved
- Economy kill switch; RLS deny client writes
- Minimal player UI: balance + claim daily + rewards list
- Tests: idempotency, concurrency, eligibility

Out of scope:
- Packs, inventory mint for packs, payments, tournament/scrim rewards
- Face publication enablement
- Migration apply without explicit approval
- Commit/push/deploy unless asked

Verify branch/HEAD/migration head; preserve dirty tree; no git add -A.
Reuse Super Admin patterns; never trust client user_id for grants.
```

---

**P30.6 complete.** Architecture is ready for gated incremental implementation.  
