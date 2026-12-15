# P30.6-E — Inventory & Hall of Fame Spec

**Status:** Architecture proposal (not implemented)

---

## 1. Canonical card source

**One** document family powers all surfaces:

- `collectible_player_faces`  
- `collectible_achievements`  

Mapped through **`CollectibleCardViewModel`** (+ achievement chrome) and P30.4-B1 visuals.

Inventory stores **references** to face IDs — never a second card schema, never Storage paths in client DTOs (use signed delivery / asset ids).

---

## 2. User inventory

### `collectibles_inventory_items`

| Column | Notes |
| --- | --- |
| id | uuid |
| user_id | FK app_users |
| face_kind | `player` \| `achievement` |
| face_id | uuid |
| quantity | int ≥ 1 (v1: increment on duplicate) **or** one row per copy — prefer **one row per copy** for audit simplicity |
| acquired_via | `pack_open` \| `admin_grant` \| `migration` |
| opening_id | null unless pack |
| created_at | |

**Unique:** none on (user, face) if one-row-per-copy; else unique (user, face_kind, face_id) with quantity.

**Recommendation v1:** **one row per copy** (immutable grant). Duplicates = multiple rows. Simpler audit; `COUNT(*)` / `COUNT(DISTINCT face_id)`.

### Derived stats (query or materialized later)

- Total cards, unique cards, duplicates  
- Rarity histogram  
- By family  
- Recent acquisitions  
- Completion = unique owned / eligible published (or approved) pool  

### Featured cards

`collectibles_user_featured`

| Column | Notes |
| --- | --- |
| user_id | |
| inventory_item_id | Must belong to user |
| sort_order | |
| UNIQUE (user_id, inventory_item_id) | |
| Max N featured | Enforce in RPC (e.g. 5) |

Cannot feature what you do not own.

### Visibility

| Setting | Notes |
| --- | --- |
| collection_visibility | `private` \| `public` (profile-linked) |
| Respect account suspension | Hidden if `app_users.status != active` |

Reuse profile discoverability patterns where they exist; **do not** invent social graph.

---

## 3. My Collection UX (dashboard)

Routes (proposal): `/workspace/player/collectibles` or `/collectibles/me`

Sections:

1. Balance + CTA to packs  
2. Summary chips (total / unique / rarities)  
3. Tabs: Player \| Achievement  
4. Grid of `CollectibleCard` / `GalleryAchievementCard`  
5. Filters: rarity, search, game  
6. Feature toggle  
7. Pack history drawer  

States: empty (earn first pack), loading, error, filtered-empty.

---

## 4. Public Hall of Fame — two areas

### A. Curated Hall of Fame

- Source: CMS faces with `status = published` + eligible assets + likeness gates (existing `listPublishedGalleryFaces`).  
- Independent of user inventory.  
- Super Admin publication / likeness / verification unchanged.  

### B. Community Collection Showcase

- Source: users with `collection_visibility = public` + active account.  
- Shows **owned copies** of canonical faces (signed art).  
- Caption must clarify: “Collected by @{handle}” — **not** “Achieved by”.  
- Ownership never alters claim verification or historical status.  
- Users cannot create historical achievements via ownership.  

### Separation

| Concern | System |
| --- | --- |
| Player discoverability | Existing profile/directory |
| Card publication | CMS face status |
| Ownership | Inventory |
| Consent / likeness | `likeness_permissions` |

---

## 5. Duplicate policy (v1)

- Duplicates **allowed**.  
- Show duplicate count on card tile.  
- No trade / sell / transfer / dismantle.  
- Future conversion = new milestone + ledger credits (not now).

---

## 6. Shareable views

- Same ViewModel → detail route `/collectibles/[slug]` (curated) and `/u/[user]/collectibles/[item]` (community, if public).  
- Future PNG export consumes same ViewModel (out of P30.6).  

---

## 7. Dependencies on publication

Until face `published` is enabled:

- Curated HoF remains empty (current production).  
- Inventory can still grant faces that are `approved` **if product allows** — recommend: **only pool faces that are `published`** for pack opens targeting public showcases; admin playtest packs may use `approved`.  

**Unresolved:** pack pool eligibility status — lock in P30.8 kickoff.  
