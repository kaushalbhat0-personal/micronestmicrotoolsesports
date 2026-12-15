# P30.6-H — Implementation Roadmap

**Status:** Plan only — no implementation in P30.6  
**Sequence:** Controlled milestones; each production migration requires **separate explicit approval**.

---

## Milestone map

| ID | Name | Depends on |
| --- | --- | --- |
| **P30.6** | Architecture & economy spec | P30.5.x CMS + delivery | ✅ this milestone |
| **P30.7** | Points ledger + reward engine | P30.6 | |
| **P30.8** | Pack engine + secure open | P30.7 + pack pool decision | |
| **P30.9** | User inventory + My Collection | P30.8 (or shared inventory insert from 8) | |
| **P31.0** | Public HoF + community showcase | P30.9 + face publish policy | |
| **P31.1** | Super Admin economy ops | P30.7–9 | |

**Merge recommendation:** Keep P30.7 and P30.8 separate (security blast radius). Inventory tables may ship **with** P30.8 if pack open must insert inventory atomically — then P30.9 is primarily UI + featured/visibility.

---

## P30.7 — Points ledger & reward engine

### Scope

- `collectibles_currency_balances`, `collectibles_points_ledger`  
- `collectibles_reward_rules`, `collectibles_reward_claims`  
- Daily login claim (server day + FRAGIX TZ)  
- Once rewards: profile complete, BGMI ownership approved  
- Soft caps; economy runtime kill switch  
- **No** packs, **no** inventory UI  

### Schema

As P30.6-C / F §2.1–2.2. Triggers reject ledger UPDATE/DELETE.

### RPCs / API

- `claim_collectibles_reward(rule_slug, idempotency_key)`  
- Optional read: `get_my_collectibles_balance`, `list_my_reward_claims`  
- Server Actions only; Zod-validated  

### UI

- Hub stub: balance + claim daily + locked “packs coming”  
- Rewards page (available / claimed)  

### Security gates

- RLS deny writes; DEFINER claim with `auth.uid()`  
- No tournament/scrim rewards until sources exist  
- Feature flag / `collectibles_runtime.economy_writes_enabled`  

### Tests

- Idempotent double-claim  
- Concurrent claim race  
- Insufficient / inactive rule  
- Non-admin cannot adjust  
- Profile/ownership eligibility true/false  

### Acceptance

- User can claim daily once per FRAGIX day  
- Balance = sum of ledger; projection matches  
- Browser cannot INSERT ledger  

### Migration / rollback

- Apply after approval; rollback = disable RPC + flag (retain tables)  

---

## P30.8 — Pack engine

### Scope

- Pack definitions, versions, pool entries, openings, results  
- `open_collectibles_pack` atomic debit + CSPRNG + inventory inserts  
- Odds disclosure API  

### Schema

As P30.6-D; include `collectibles_inventory_items` if required for FK from results.

### RPCs

- `open_collectibles_pack(pack_slug, idempotency_key)`  
- `list_active_collectibles_packs` (includes odds snapshot for UI)  

### UI

- Pack store, confirm, reveal (result-before-animation)  

### Security

- Ignore client rarity/card ids  
- Empty rarity bucket aborts TX  
- Max opens enforced  

### Tests

- Atomic failure (no debit without cards)  
- Concurrent opens  
- Version snapshot immutability  
- Distribution smoke (statistical, non-flaky bounds)  

### Acceptance

- Open deducts exact cost; inventory rows match results  
- Re-open same idempotency returns same cards  
- Odds shown before confirm  

### Product lock required

- Pool eligibility: `approved` vs `published` faces  

### Rollback

- Deactivate packs; disable open RPC  

---

## P30.9 — My Collection

### Scope

- Collection UI, filters, featured, visibility prefs  
- Pack history  
- Duplicate counts  

### Schema

- `collectibles_user_featured`, `collectibles_user_collection_prefs` (if not earlier)  

### RPCs

- list/filter inventory; set featured; set visibility  

### UI

- Full My Collection page using P30.4-B1 cards + signed delivery  

### Security

- Feature only owned items; private default  

### Acceptance

- Empty/loading/error states; cannot feature unowned  

---

## P31.0 — Hall of Fame & community showcase

### Scope

- Curated gallery (existing `listPublishedGalleryFaces`) live when publish enabled  
- Community showcase RPC + page section  
- Shareable detail routes  
- Copy: ownership ≠ achievement  

### Dependencies

- **Controlled face `published` enablement** (separate security gate)  
- Likeness + asset eligibility unchanged  

### Acceptance

- Curated vs community visually/structurally distinct  
- Private collections never leak  

---

## P31.1 — Super Admin economy

### Scope

- Reward rule + pack version CMS  
- Ledger inspector, manual adjust + reason  
- Suspicious activity views  
- Permissions separate from collectible **publication**  

### Acceptance

- Odds change creates new version; old openings unchanged  
- Adjust creates ledger row, never mutates history  

---

## Cross-cutting

| Concern | Policy |
| --- | --- |
| Commits / deploy | Only on explicit user ask |
| Migration apply | Explicit approval per file |
| Dirty tree | Preserve unrelated files; never `git add -A` |
| Payments | Documented extension only — no checkout |
| Local DB | Forbidden; prod verify + optional embedded SQL unit |

---

## Exact next step after P30.6

**Start P30.7** with implementation prompt focused on ledger + three reward rules (daily, profile, BGMI ownership) — see Final Report §13.  
