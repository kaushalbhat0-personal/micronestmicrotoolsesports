# P25 — Security and privacy

## Authorization

- Every growth read starts with session `requireSuperAdmin` / `gateAdminPage`.
- No client role flags. Direct route access re-checks.
- Service-role (`createAdminClient`) only after the gate, matching P24.

## Private data exclusions

Growth report JSON and UI never include:

- BGMI Player IDs / `game_user_id` / `claimed_game_user_id` values
- Evidence storage paths / hashes
- Reviewer internal reasons
- Team roster member identities
- Emails or auth tokens

Eligibility matching compares IDs only in memory on the server.

## Policy preservation

- `is_discoverable` = consent, not eligibility
- Registry eligibility reuses FRAGIX-C1A predicate (approved + live ID match)
- No ownership review mutations added
- No consent clearing
- No schema / RLS / RPC changes
- Permanent super-admin grant untouched

## Query posture

- Prefer `count` head queries
- Bounded scans (≤5000) for completeness / eligibility / roster distincts
- Invalid `window` coerced server-side
- Errors surface as “Unavailable” without SQL/stack leakage
