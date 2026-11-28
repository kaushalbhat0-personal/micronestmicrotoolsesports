# P24 — Metrics definitions

All metrics: `requireSuperAdmin(session)` then `createAdminClient()` aggregate read. Failures isolate to `{ count: null, error: "Unavailable" }` — never fabricated.

| Metric | Meaning | Source |
|--------|---------|--------|
| Players | Total `player_profiles` rows | `count` head |
| Complete profiles | D-G1-08: handle + display name + (avatar OR bio) + ≥1 `player_game_profiles` | Bounded scan (≤5000) + in-memory completeness |
| Discoverable | `player_profiles.is_discoverable = true` (consent, not eligibility) | filtered count |
| Pending ownership | `player_bgmi_ownership_cases.status = pending_review` | filtered count |
| Approved ownership | `status = approved` | filtered count |
| Rejected ownership | `status = rejected` | filtered count |
| Invalidated ownership | `status = id_mismatch` | filtered count |
| Active teams | `teams.lifecycle_status = active` | filtered count |
| Tournament listings | All `tournaments` rows (any lifecycle) | count |
| Organisers | All `organizers` rows | count |

## Omitted

- No demo/fixture metrics.
- Complete-profile metric returns unavailable if profile scan exceeds 5000 (would need a dedicated aggregate RPC — not authorized in P24).
