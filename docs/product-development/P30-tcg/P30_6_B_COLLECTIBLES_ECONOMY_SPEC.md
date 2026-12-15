# P30.6-B — Collectibles Economy Specification

**Status:** Architecture proposal (not implemented)  
**Depends on:** P30.6-A audit  
**Initial game:** BGMI (multi-title extensible via `game_key` on packs/pools)

---

## 1. Product framing

FRAGIX Collectibles is an **esports collection & engagement** layer:

1. **Earn** — points from genuine participation.  
2. **Open** — spend points on packs (server RNG).  
3. **Collect** — personal inventory of **canonical CMS faces**.  
4. **Showcase** — curated Hall of Fame + optional community ownership showcase.

**Ownership meaning:** A FRAGIX member collected a card depicting an esports player/achievement.  
**Not:** The member personally achieved that feat; not combat power; not skill ratings; not PvP advantage.

---

## 2. Locked initial-release rules

| Locked | Detail |
| --- | --- |
| Earn-only points | No real-money pack purchase |
| No wallet top-up / checkout / payment APIs | Future-compatible schema only |
| No trading / marketplace / transfers | Inventory non-transferable |
| No card dismantle → currency | Unless later approved |
| No combat / ratings economy | Reuse Collectibles rarities as **collectible rarity only** |
| Server authority | All earn/spend/open on server |
| CMS is source of truth for card identity | Inventory stores face IDs, not duplicate card schemas |

---

## 3. Currency model (multi-currency ready)

| Currency code | Initial release | Future |
| --- | --- | --- |
| `earned_points` | **Active** | Remains |
| `purchased_credits` | Schema-ready, **client unavailable** | Payment grant path |
| `promo_grant` | Optional grant class on ledger | Campaigns |

**Never** merge earned + purchased into one ambiguous “balance” field without `currency_code`.

Balances are **per user × currency**.

---

## 4. Economic loop (initial)

```
Platform activity (authoritative)
  → reward_claim (idempotent)
  → points_ledger CREDIT earned_points
  → balance projection
  → pack_open (DEBIT + inventory INSERT) atomic
  → My Collection / optional showcase
```

Curated Hall of Fame cards remain **CMS-published faces**, independent of who owns copies.

---

## 5. Proposed initial numbers (configurable, not locked)

### Rewards (earned_points)

| Rule | Amount | Frequency | Source readiness |
| --- | --- | --- | --- |
| Daily login | 25 | 1 / FRAGIX day | Needs login claim table |
| Profile completion | 150 | Once / account | `player_profile_is_complete` |
| BGMI ownership approved | 200 | Once / account | Ownership case approved |
| Tournament participation | TBD | Per verified entry | **Blocked** — no participation ledger |
| Scrim participation | TBD | — | **Blocked** — no schema |

**Daily earn soft cap (proposal):** 100 earned_points / day from daily+repeatable rules (milestone once-rewards exempt).  
**Weekly soft cap (proposal):** 500 (excluding once-milestones).

### Packs (spend earned_points)

| Pack | Cost | Cards | Intent |
| --- | --- | --- | --- |
| Standard | 100 | 3 | First pack ~4 active days or 1 milestone + dailies |
| Elite | 250 | 5 | Mid progression |
| Special / Event | 150–300 | 3–5 | Time-boxed pool |

Expected first pack: **conservative** ~4–7 days; **average** 3–5; **highly active** 1–2 if milestones available.

### Rarity weights (example Standard pack — per card draw)

| Rarity | Weight | Approx % |
| --- | --- | --- |
| Common | 55 | 55% |
| Uncommon | 25 | 25% |
| Rare | 14 | 14% |
| Epic | 5 | 5% |
| Legendary | 1 | 1% |

Odds disclosed in UI. No pity unless implemented + versioned.

---

## 6. Sustainability notes

- Daily login must not dominate: cap + lower weight vs milestones.  
- Avoid streak-loss punishment / points expiry (initial).  
- High rarity remains rare: Legendary ~1% per draw ⇒ ~3% chance ≥1 Legendary in a 3-card Standard pack (approx \(1-(0.99)^3\)).  
- Duplicate ownership allowed; collection progress = unique faces / eligible pool size.  
- Pool size must grow via CMS; empty rarity buckets must fail pack config validation.

---

## 7. Anti-goals

- Client-side RNG or client-submitted “I earned 50 points”.  
- Organiser-issued points without Super Admin economy permission.  
- Paying for packs in v1.  
- Using TCG `level` as earnable power.  

---

## 8. Open product decisions

1. FRAGIX calendar timezone for “daily” (propose `Asia/Kolkata`, confirm).  
2. Whether inventory can hold non-published `approved` faces.  
3. Whether duplicates convert later (craft/dust) — **out of v1**.  
4. Community showcase default visibility (private / friends / public).  
5. When to enable face `published` for Hall of Fame population.  
