# P22 Team Roster Rules

## Requirement

A team roster consists of **FRAGIX player accounts**. Players must exist on the platform before they can be added.

## Allowed flow

1. Owner/captain opens `/workspace/teams/[id]/roster`.
2. Searches by public **handle** or **display name** (`search_fragix_players_for_roster`).
3. Selects a hit and adds with role `player` | `sub` | `co_captain` (optional game role).
4. `add_team_roster_member` inserts/reactivates `team_members` only when:
   - Caller is team captain/owner (`is_team_captain`)
   - Target `app_users.status = active`
   - Target has a `player_profiles` row
   - Target is not already an active member

## Not allowed

- Arbitrary external IGN / BGMI Player ID text as roster identity
- Fabricated / placeholder profiles
- Client-direct table writes (RPC only)
- Granting captain via add form (captain remains create_team seed / future appoint RPC)
- Exposing private game identifiers in search results

## Players not on FRAGIX

UI message: they must create a FRAGIX player account first. After registration, captains can search and add the real account. No invite-email fabrication was added beyond existing product surfaces.

## Duplicate protection

- Application check for active membership
- Primary key `(team_id, user_id)`
- Unique violation mapped to validation error

## Migration

`supabase/migrations/20261129000001_p22_team_roster_member_rpcs.sql`

- Adds three SECURITY DEFINER RPCs
- No destructive DDL
- Rollback: drop the three functions (data unchanged)
