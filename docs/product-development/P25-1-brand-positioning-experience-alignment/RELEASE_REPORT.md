# Release report — P25.1

## Release decision

**PASS**

## Preconditions

| Check | Result |
|---|---|
| Branch is `main` | PASS |
| Baseline HEAD `8d17796` verified before changes | PASS |
| Unrelated dirty worktree preserved | PASS |
| Implementation complete | PASS |
| Mandatory tests pass | PASS |
| Unexpected scope (backend/policy) | PASS — none |

## Git

| Item | Value |
|---|---|
| Commit | `e7eadf40c005a9a8fcc786afdefbb9120fafb9e5` |
| Message | `align(brand): position FRAGIX as a competition-led esports destination` |
| Push | `origin/main` (`8d17796..e7eadf4`) |
| Force push | Not used |

## Vercel

| Item | Value |
|---|---|
| Deployment ID | `dpl_4bDPLoZsWPb9pxAWmwcyDqtRodpd` |
| State | READY |
| Target | production |
| Source | Git integration (no manual deploy) |
| Production URL | https://micronestmicrotoolsesports.vercel.app |
| Commit SHA | `e7eadf40c005a9a8fcc786afdefbb9120fafb9e5` |

## Production smoke

| Check | Result |
|---|---|
| Homepage H1 + brand + tagline | PASS |
| Join as a player / Host a tournament / Explore tournaments | PASS |
| Fictional spotlight ARJUN → RAZOR | PASS |
| No `DEMO_IGL` | PASS |
| About page | PASS |
| Player discovery heading | PASS |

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

## Remaining gaps

- Authenticated settings/onboarding wording not browser-verified (no authorized session)
- Discord / community destination still deferred until a real destination exists
- Organisation and brand public discovery remain deferred
- Unrelated dirty local docs/evidence from prior milestones intentionally left unstaged
