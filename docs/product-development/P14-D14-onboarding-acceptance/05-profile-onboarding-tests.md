# 05 — Profile Onboarding Tests (P14-D14)

**Route:** `/onboarding/profile` on committed Preview  
**Backend:** existing G1 player / game-profile RPCs (no schema changes this run)

## Results

| Case | Result |
|---|---|
| Required field validation (empty Handle) | PASS |
| Display name + country/region (`IN`) | PASS |
| BGMI game profile (IGN, role IGL, region india, squad mode) | PASS |
| Successful completion → `/settings/profile` | PASS |
| Existing profile UI (`Profile ready`) | PASS |
| Copy: complete, **not verified** | PASS — “not a verification badge”; no “verified identity” claims |
| Soft gate before complete on `/teams/new` | PASS — finish-profile messaging |
| Soft gate after complete | PASS — Create a team form; finish-profile prompt gone |
| Duplicate submission / re-visit | PASS — complete state, not a second create path |

## Failure recovery

Validation errors stay on the form without forcing logout. Happy-path save recovers to settings. No Auth or RLS changes were required for this path.

## Screenshots

- `shots-03-desktop-onboarding-filled.png`
- Related: `shots-04-desktop-authed-workspace.png`
