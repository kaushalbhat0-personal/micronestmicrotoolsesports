# 03 — Stitch audit (do not ship as-is)

Stitch outputs are **visual references**. Bind implementation only to existing `/settings/profile` contracts.

## Stitch project

| Field | Value |
|---|---|
| Project | `projects/288037310388152669` |
| Title | FRAGIX — Player Identity Studio |
| Design system | `assets/2097637075696646739` Competitive Arena — Identity Studio |
| View | https://stitch.withgoogle.com → project `288037310388152669` |

## Canonical screens (product-truth pass)

| Screen | ID | Evidence |
|---|---|---|
| Desktop truth | `f1ef40b870954ffda145d450e4d3adea` | `evidence/desktop-truth.png` |
| Mobile truth | `1ca8701ab65f4f76906219d5c2f42194` | `evidence/mobile-truth.png` |
| Component states | `d855b26e107a4fbb9ec158a468b69dbd` | `evidence/component-states.png` |

Earlier exploratory screens (`0d5d5abb…`, `822cc048…`) kept for history under `evidence/desktop.png` / `mobile.png` — **prefer truth pass**.

## Removed in truth pass (mostly)

- FRAGIX synthetic IDs, Tier/Competitor rank theater, tournament badge shelves
- LFG / Looking for Scrims status on card
- Speculative SCRIMS / LEADERBOARDS-only IA (desktop now Arena / Tournaments / Teams / Players / Identity Studio)

## Residual falsehoods to strip on implement

| Issue | Disposition |
|---|---|
| Country labeled “National Circuit / South Asia Zone” | Use ISO alpha-2 only (`country_code`) |
| Completeness counting ownership as a “field” | Completeness = handle + display name + avatar/bio + ≥1 game — ownership separate |
| Pending ownership “Update proof” | Product: cannot replace evidence while pending — withdraw + resubmit |
| Demo numeric Player ID in private panel | OK as placeholder; never public; use real `game_user_id` shape |
| Mobile exploratory chips inventing modes/roles | Force schema chips only |
| Bottom mobile hubs CIRCUITS / STORE | Use real app chrome / site header |
| Share preview sometimes light-paper card | Match Share Kit dark arena card (`share-kit` / P16) |
| Handle cooldown day counts | Bind `nextEligibleAt` (~30 days), don’t hardcode |
| Avatar “5MB” copy | Bind `AVATAR_MAX_BYTES` |
| Bio 280 vs Stitch counters | Schema max 280 |
| Secondary role UI | Not in schema — omit or Planned/disabled |
| “Account Active” eligibility pill | Not a product gate — Profile / Consent / Ownership only |

## Policy copy that must survive

- Share URL + PNG without ownership verification: **allowed**.
- Public discovery: complete profile + explicit consent + approved BGMI ownership with matching Player ID.
- Ownership evidence: **private**; never on public card / directory / Share Kit.
- Completeness ≠ verification ≠ official BGMI endorsement.
