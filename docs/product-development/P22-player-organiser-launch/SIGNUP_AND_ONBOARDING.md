# P22 Signup & Onboarding

## Intent selection

`/signup` shows an intent picker before the auth form:

- **Join as a Player** → `intent=player&next=/onboarding/profile`
- **Join as a Tournament Organiser** → `intent=organiser&next=/onboarding/organiser`

Intent is parsed by `parseSignupIntent` (`src/config/launch.ts`). Invalid values are ignored.

## Shared authentication

Both journeys use the existing Supabase Auth signup/login foundation. No duplicate auth system.

`next` is validated through `safeSignupNextPath` / `safeNextPath` allowlists (includes `/onboarding/organiser` and `/workspace/organizer`).

## Player journey

1. Account create/login
2. `/onboarding/profile` — player profile
3. Game profile / BGMI identity (existing)
4. Profile completion
5. Optional discoverability consent
6. Optional ownership verification
7. Player workspace / profile

Policy unchanged:

- Profile creation does **not** require ownership verification
- Public profile sharing does **not** require ownership verification
- Public registry discoverability **does** require approved ownership, completeness, and consent

## Organiser journey

1. Account create/login
2. Intent = organiser
3. `/onboarding/organiser` — collect only fields required by existing organiser workflow
4. Route into `/workspace/organizer` / tournament management

Organisers may be individuals; they are not assumed to be esports organizations.

## Existing accounts

- Login continues to work without forced re-onboarding.
- Ambiguous identities are not silently converted.
- Privileges remain server-authoritative (session + RLS/RPC), never from `intent` query params.
