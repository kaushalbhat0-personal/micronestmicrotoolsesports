# Release report — P25.1

## Release decision

CONDITIONAL PASS pending git push + Vercel READY for the release SHA.

## Preconditions

| Check | Result |
|---|---|
| Branch is `main` | PASS |
| Baseline HEAD `8d17796` verified before changes | PASS |
| Unrelated dirty worktree preserved | PASS |
| Implementation complete | PASS |
| Mandatory tests pass | PASS |
| Unexpected scope (backend/policy) | PASS — none |

## Product policies preserved

- BGMI ownership verification requirements
- Public player registry eligibility / ownership gate
- `is_discoverable` consent semantics
- Private BGMI Player ID handling
- Verification evidence privacy
- Public player projection contract
- Team roster privacy
- Admin authorization
- Organiser permissions and tournament workflows
- Route behavior and noindex policies
- Campaign affiliation disclaimers
- Share/PNG ungated; registry discovery ownership-gated

## Commit plan

Selective stage of P25.1 application, test, and documentation files only.

Unrelated dirty/untracked paths (P14–P23 evidence, prior report edits) are left untouched.

## Post-push checklist

1. Confirm commit on `origin/main`
2. Wait for Vercel Git integration deployment (no manual deploy)
3. Smoke production homepage: brand hero, CTAs, fictional spotlight, no fabricated counts
4. Record production SHA / READY status in this file after deploy
