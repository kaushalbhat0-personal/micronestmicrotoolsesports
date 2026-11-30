# Player & Team Integration

## 1. Existing identity stack (verified)

| Layer | Objects / modules | Status |
|---|---|---|
| Account | `app_users`, Auth session via `getUser()` | Implemented |
| Player profile | `player_profiles` + `src/features/player-profile/` | Implemented |
| Game profile | `player_game_profiles` (`ign`, `game_user_id`, role, region, visibility) | Implemented |
| Discoverability consent | Separate from completeness; RPCs enforce | Implemented |
| BGMI ownership verification | cases/evidence/decisions tables + moderation | Implemented (private) |
| Teams | `teams`, `team_members`, workspace RPCs | Implemented |
| Team workspace writes | `WORKSPACE_WRITES_ENABLED = true` in `src/features/teams/domain/workspace.ts` | Implemented (contrast: organiser/tournament writers remain OFF) |
| Captain/owner helpers | `is_team_owner`, `is_team_captain`, `is_team_active_member` | Implemented |

Production games catalogue: **BGMI only**.

## 2. Distinctions (locked for P27)

| Concept | Meaning |
|---|---|
| Player identity | FRAGIX account + player profile |
| Game identity | Per-game profile (`player_game_profiles`) |
| Public profile | Directory/RPC masked projection |
| Private BGMI Player ID | `game_user_id` / ownership claims — not public |
| Discovery consent | Opt-in to be findable; **not** required merely to register |
| Tournament registration | Competition application; not discovery |
| Verification evidence | Moderator/admin only; never organiser-facing |

## 3. Completeness vs registration

Existing soft gates (`access-policy.ts`):

- Profile completion required for discoverability opt-in and team create UX guidance.  
- Hard team create still DB-enforced (`email_confirmed_at`, active user).

**P27 recommendation:** define an explicit `canRegisterForTournament` checklist:

1. Authenticated + active  
2. Player profile exists with handle + display name  
3. Game profile exists for tournament `game_key` with IGN  
4. Format eligibility (individual vs team)  
5. Discoverability **not** required  
6. Verification **not** required unless a future competition policy says otherwise

## 4. Team registration authority

Confirmed permission matrix:

| Actor | Can manage team settings / roster (existing) | Should register team (proposed) |
|---|---|---|
| Owner (`teams.owner_user_id`) | Yes | Yes |
| Active `role=captain` | Yes (via `is_team_captain`) | Yes |
| `co_captain` | No admin rights | **No** |
| `player` / `sub` | Member | **No** (may view own application state) |

Evidence: `src/features/teams/domain/workspace.ts`, `is_team_captain` SQL.

## 5. Roster handling

- Live roster: `team_members` (RPC mutations only; client DML revoked).  
- Registration should **snapshot** eligible active members at submit (`REGISTRATION_ARCHITECTURE.md`).  
- Public roster fields stay governed by team publicity + existing masked readers.  
- Organiser sees snapshot for **their tournament’s applications only**.

## 6. Organiser visibility boundaries (proposed)

After a valid application, organiser members may see:

- Player: handle, display name, avatar URL (if public/self), IGN, region, primary role  
- Team: name, slug, region, roster snapshot rows (same fields)  
- Application: status, timestamps, decision reason they authored  

Organiser must **not** see:

- Email/phone  
- `game_user_id` unless explicitly approved as competition-necessary private field  
- Ownership evidence, storage paths, reviewer notes  
- Other organisers’ applicants  
- Analytics raw events  
- Private profiles of non-applicants

## 7. Privacy regression risks

| Risk | Mitigation |
|---|---|
| Registration UI joins widen public RPCs | Keep separate organiser-scoped RPCs; never expand `search_players` |
| Share Kit exports Player ID | Existing share field bans include `game_user_id` — keep |
| Discovery forced for registration | Explicitly forbid coupling |
| IDOR via application id | RLS: submitter OR organiser member of tournament’s organiser_id |

## 8. Integration points for P27 services

- `ensureAppUser`  
- Player profile/game profile readers  
- `is_team_captain` / owner checks  
- Organiser membership checks  
- Do not invent parallel identity tables for applicants
