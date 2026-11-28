# P22 Security & Data Impact

## Authorization

| Surface | Authority |
|---|---|
| Signup `intent` | UX routing only — not a privilege grant |
| Organiser onboarding | Existing organizer writers / session |
| Team settings / create | Existing `create_team` / `update_team_settings` + `WORKSPACE_WRITES_ENABLED` |
| Roster search/add | `is_team_captain` inside SECURITY DEFINER RPCs |
| Org/brand hide | Product flag; modules & RLS unchanged |

## Privacy

- Roster search returns `user_id` (opaque key), `handle`, `display_name` only
- Never returns BGMI Player ID, evidence, reviewer notes
- Homepage demos are local illustrative assets, not registry rows
- Public profiles / Share Kit policies unchanged

## Database

Migration `20261129000001_p22_team_roster_member_rpcs.sql`:

- `search_fragix_players_for_roster(text)`
- `add_team_roster_member(uuid, uuid, text, text)`
- `list_team_roster_public(uuid)`

No table drops, no data rewrites, no RLS weakening on base tables. Client DML on `team_members` remains revoked.

## Rollback

```sql
drop function if exists public.search_fragix_players_for_roster(text);
drop function if exists public.add_team_roster_member(uuid, uuid, text, text);
drop function if exists public.list_team_roster_public(uuid);
```

Org/brand visibility rollback: set `PUBLIC_ORG_BRAND_DISCOVERY_ENABLED = true`.
