# P22 Player Showcase

## Source assets (do not delete)

Directory: `public/assets/demo assets/homepage demos/`

| Semantic role | Source filename |
|---|---|
| IGL | `IGL_Demo_profile.png` |
| Assaulter | `Assaulter_Demo_profile.png` |
| Sniper | `Sniper_Demo_profile.png` |
| Support | `Support_Demo_profile.png` |

Approximate source specs (inspected at conversion time): ~530×640 PNG, ~550KB each.

## Public homepage assets

| Handle | Path |
|---|---|
| DEMO_IGL | `/assets/demo-players/demo-igl.webp` |
| DEMO_ASSAULTER | `/assets/demo-players/demo-assaulter.webp` |
| DEMO_SNIPER | `/assets/demo-players/demo-sniper.webp` |
| DEMO_SUPPORT | `/assets/demo-players/demo-support.webp` |

Converted to WebP (~512px, ~35–42KB) for LCP; originals retained.

## Card fields (demo only)

- Avatar, demo handle, game (BGMI), primary role, illustrative region, “Illustrative demo” status
- No fake rankings, match stats, tournament results, or verification badges
- Alt text states specimens are not real FRAGIX players

## Layout

- Desktop: four-card grid beside hero copy
- Mobile: swipeable/compact carousel without page overflow (`DemoPlayerShowcase`)

## Future live-player boundary

Config: `src/config/demo-players.ts`

- `SHOWCASE_PUBLIC_FIELDS` — safe projection keys
- `SHOWCASE_FORBIDDEN_FIELDS` — never expose (`game_user_id`, evidence, reviewer, ownership_case)

Eligible live players must reuse existing registry rules:

- Profile complete
- `is_discoverable = true`
- BGMI ownership approved
- Current BGMI Player ID matches immutable approved claim
- No invalidating state

No second independent eligibility engine. No manual featured curation.
