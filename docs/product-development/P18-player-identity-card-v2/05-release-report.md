# P18.1 — Release Report

## Starting / ending SHAs

| | SHA |
|---|---|
| Start | `fc4d83d2302de04bae1c11d6547f69d593cbf8c5` |
| End (local = origin/main) | `280976182e0bef9c3b310cb4c1b270113599da75` |

## Commit

- **SHA:** `280976182e0bef9c3b310cb4c1b270113599da75`
- **Message:** `feat(share-kit): launch FRAGIX player identity card v2`
- **Diffstat:** 70 files changed, 3772 insertions(+), 246 deletions(-)

## Included

Share Kit C+ renderer split (`render-player` / `render-tool` / `mark`), portrait/font updates, player card model + tests, Identity Studio live preview, full P18 docs/evidence package.

## Explicitly excluded (preserved dirty)

- `docs/product-development/P14-D14-onboarding-acceptance/`
- P15 E2E screenshot churn (`moderation-*.png`, `settings-anon-gate.png`)
- P17.1 / P17.2 auth screenshots, temp-user scripts/manifests, stitch helpers
- `.env` / secrets
- No private ownership evidence or credentials

## Quality gates

| Gate | Result |
|---|---|
| typecheck | PASS |
| lint | PASS (0 errors; docs console warnings) |
| unit tests | PASS — **1109** / 118 files (matches P18 baseline) |
| build | PASS |

## Push

- `git push origin HEAD` → `fc4d83d..2809761` on `main`
- Local HEAD equals `origin/main` = `2809761…`
- No force-push

## Vercel

| Item | Value |
|---|---|
| Deployment | `dpl_8kJhv8efY3u8xm98xcnUSYEJnBta` |
| State | **READY** |
| Deployed SHA | `280976182e0bef9c3b310cb4c1b270113599da75` |
| Alias | `micronestmicrotoolsesports.vercel.app` (and team aliases) |
| Source | Automatic git production deploy |

## Production smoke

| Check | Result |
|---|---|
| Public profile `/players/kaushal1701` | PASS — accessible |
| Download player PNG | PASS — 1080×1080 C+ composition |
| Avatar on card | PASS — real portrait loaded |
| Disclaimer / brand / URL | PASS |
| No BGMI Player ID / evidence on profile or card | PASS |
| Share without ownership approval | PASS (copy + disclaimer) |
| Tool PNG (prize pool) | PASS — 1080×1080 legacy layout retained |
| Authenticated `/settings/profile` studio | **NOT TESTED** (signed-out gate: “Sign in to manage…”) |
| Player directory listings | Empty (no discoverable players) — profile still shareable by URL |

Evidence: `evidence/impl/prod/prod-player-cplus.png`, `prod-tool-card.png`

## Runtime errors

One historical cluster: `Body exceeded 1 MB limit` on `/settings/profile` (count=1, lastDeployment older than this release). Not attributed to P18 C+ card rendering.

## Final Git status

`main` synced with `origin/main` at `2809761`. Unrelated dirty/untracked files remain (P14/P15/P17 artifacts).

## Database

**No Supabase/database mutations, migrations, user create/delete, or ownership changes.**

## Limitations

- Authenticated Identity Studio UI on production not smoke-tested in this release.
- Game chip may truncate long `game_name` values (e.g. full “Battlegrounds Mobile India”) via `fitText` — expected.
