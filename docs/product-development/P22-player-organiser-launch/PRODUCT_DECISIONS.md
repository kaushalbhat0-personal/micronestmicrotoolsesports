# P22 Product Decisions

## Launch audience

Primary acquisition targets:

1. Competitive players
2. Tournament organisers (individuals or independent event operators)

Organizations and brands remain in the product model but are **not** public acquisition surfaces for this launch.

## Homepage

- Replace single demo portrait with four illustrative demo player cards.
- CTAs prioritize player signup, organiser signup, player discovery, tournaments, and teams.
- No claim that FRAGIX officially operates or endorses tournaments beyond discovery listing.

## Organization / brand visibility

- Controlled launch visibility decision — **not** a permanent deletion.
- Flag: `PUBLIC_ORG_BRAND_DISCOVERY_ENABLED` (default `false`).
- Preserve tables, migrations, feature modules, workspace authz, and data.

## Signup intent

- UX routing only (`player` | `organiser`).
- Never grants privileges from client-supplied role values.
- Existing accounts are not force-converted through destructive onboarding.

## Team roster

- Roster members must be existing FRAGIX player accounts (`app_users` + `player_profiles`).
- No external IGN / Player ID placeholders.
- Captains/owners search public handle/display fields and add via RPC.
