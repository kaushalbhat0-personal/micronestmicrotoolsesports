# P30.6-G — UX Blueprint

**Status:** Architecture / product UX — not implemented  
**Brand:** Arena `#0A0E14` · Saffron `#FF9933` · White `#FFFFFF` · Green `#138808` (verified/success only) · Navy `#000080` · Silver `#EAE7E5` / `#B0AAA5`

Avoid neon gradients, purple glow, cluttered stat strips.

---

## 1. User journeys

### 1.1 First-time earn → open → collect

1. Land on Collectibles hub → see **0 points**, empty collection.  
2. Complete **Daily login** / **Profile** / **Verification** (server-gated).  
3. Balance updates; **Standard Pack** unlocks when cost met.  
4. Confirm open → **wait for server result** → reveal animation.  
5. Card lands in **My Collection**; optional feature.  

### 1.2 Return visitor

Hub shows balance, daily claim state, recent pulls, progress toward next pack.

### 1.3 Public visitor

Hall of Fame: curated cards first; optional community showcase strip below fold.

---

## 2. Screens

### A. Collectibles Hub (`/workspace/player/collectibles`)

**First viewport (one composition):**

- Brand mark / “FRAGIX Collectibles”  
- One line: balance + currency label (“Arena Points”)  
- One CTA: Open packs **or** Claim daily  
- Subtle arena texture (not flat)  

**Below fold:**

- Daily reward status  
- Activity opportunities (only trustworthy sources)  
- Available packs (cost + odds link)  
- Recent acquisitions (3–6)  
- Collection summary (unique / total)  
- Featured row  

**States:** empty / loading / error / suspended account.

### B. Rewards (`…/collectibles/rewards`)

- List rules: available / claimed / locked (reason)  
- Daily login: server date in FRAGIX timezone (document: Asia/Kolkata **proposal**)  
- No client “I logged in” button without server session proof  
- History of claims (read-only)

### C. Pack store & opening (`…/collectibles/packs`)

1. Pack cards: name, cost, active window, **Odds** disclosure.  
2. Confirm modal: cost, balance after, odds summary, no guarantee copy unless pity exists.  
3. Opening: spinner/lock UI while RPC runs → on success start reveal.  
4. Reveal: rarity flash → card face (P30.4-B1) → duplicate badge if applicable → “Add to collection” (already added).  
5. Failure: toast; balance unchanged.

**Critical:** Animation never chooses the card.

### D. My Collection (`…/collectibles/collection`)

- Search + rarity + family tabs  
- Grid of canonical cards  
- Duplicate count badge  
- Feature / unfeature (max N)  
- Progress: unique / pool size  
- Pack history link  
- Visibility toggle (private/public)

### E. Public Hall of Fame (`/collectibles` or `/hall-of-fame`)

**Area 1 — Curated:** CMS-published faces; player + achievement sections.  
**Area 2 — Community:** “Collected by” galleries; ownership ≠ achievement.

Detail: shareable view; signed art via existing delivery.

### F. Super Admin Economy (later P31.1)

Separate from Collectibles CMS publish:

- Reward rules CRUD + version  
- Pack versions + probability editor  
- Ledger inspector + manual adjust (reason required)  
- Suspicious activity queue  

---

## 3. Component hierarchy (reuse)

```text
CollectiblesHubPage
  BalanceHeader
  DailyRewardCard
  ActivityOpportunityList
  PackStoreStrip
  RecentAcquisitions
  CollectionSummary

PackOpenFlow
  PackOddsDisclosure
  ConfirmSpendDialog
  OpeningReveal (props: serverOpeningResult)
  CollectibleCard | GalleryAchievementCard  // P30.4-B1

MyCollectionPage
  CollectionFilters
  CollectionGrid
  FeaturedEditor
  VisibilityPrefs

HallOfFamePage
  CuratedGallery  // listPublishedGalleryFaces
  CommunityShowcase  // new list RPC
```

Do **not** fork a second card component set.

---

## 4. Mobile-first wireframe notes

| Breakpoint | Behavior |
| --- | --- |
| <640 | Single column; pack confirm full-screen sheet; card grid 2-col |
| ≥768 | Hub split balance + packs; collection 3–4 col |
| ≥1024 | HoF curated masonry / grid; community secondary |

Touch targets ≥44px; odds text readable; focus rings for a11y (WCAG AA).

---

## 5. Copy principles

- “You collected this card” ≠ “You earned this achievement.”  
- Disclose odds before open.  
- No streak-loss punishment.  
- No “buy points” affordances in v1.  

---

## 6. Empty / error

| State | Message direction |
| --- | --- |
| No points | Point to daily + profile completion |
| No cards | CTA to packs when affordable |
| Gallery empty (CMS) | Soft empty — publication gate, not user failure |
| Claim denied | Specific server reason (cooldown / already claimed) |
