# P22 — Player & Tournament Organiser Launch Experience

## Goal

Ship FRAGIX’s initial public launch for **competitive players** and **tournament organisers**:

1. Four-player illustrative homepage showcase (local assets).
2. Hide public organization/brand discovery (reversible).
3. Signup intent: player vs organiser on existing auth.
4. Team roster membership from existing FRAGIX player accounts only.

## Documents

| File | Contents |
|---|---|
| `PRODUCT_DECISIONS.md` | Audience, demo vs live, reversible visibility |
| `ROUTE_AND_NAVIGATION_CHANGES.md` | Public nav + deferred routes |
| `SIGNUP_AND_ONBOARDING.md` | Intent routing + organiser path |
| `TEAM_ROSTER_RULES.md` | FRAGIX-account roster membership |
| `PLAYER_SHOWCASE.md` | Demo assets + future registry boundary |
| `SECURITY_AND_DATA_IMPACT.md` | Authz, privacy, migration |
| `TEST_AND_RELEASE_REPORT.md` | Gates, commit, production verify |

## Re-enable organizations/brands later

Set `PUBLIC_ORG_BRAND_DISCOVERY_ENABLED = true` in `src/config/launch.ts`, restore nav/footer links if desired, and remove deferred shells on `/organizations` and `/brands`. No table/module deletion was performed.
