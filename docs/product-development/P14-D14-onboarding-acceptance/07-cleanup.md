# 07 — Cleanup (P14-D14)

## Disposable accounts / fixtures

- Signup users used `@micronest-esports.invalid` with `p14d14-` prefixes.
- Playwright `finally` deleted: `player_game_profiles`, `player_profiles`, `app_users`, then Auth admin user.
- Post-run leftover scan earlier in the session: `leftover_count 0`.
- No existing (non-disposable) user data was modified.

## Temporary tooling

| Artifact | Disposition |
|---|---|
| `e2e/p14d14-preview.spec.ts` | Removed after PASS |
| `scripts/tmp-*.mjs` | Removed |
| Vercel automation bypass issued for Preview | Revoked after acceptance |
| `_vercel_share` (if still listed on deployment) | Owner: revoke in Vercel UI if present |

## Preserved

- Dirty worktree outside this docs pack
- Production deployment, Auth settings, DB schema/RLS
- Existing user accounts

## Docs retained (this pack)

Screenshots, `browser-evidence.json` (no passwords/tokens), and markdown 01–08.
