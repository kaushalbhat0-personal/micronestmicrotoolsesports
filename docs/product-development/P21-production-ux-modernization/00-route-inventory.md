# P21 — Route inventory (active platform)

Baseline HEAD: `c19215f`. Scope excludes `legacy/`.

## Public discovery

| Route | Status |
|-------|--------|
| `/` | Live — marketing homepage |
| `/about` | Live |
| `/players` | Live — registry directory |
| `/players/[handle]` | Live — public profile |
| `/teams` | Directory live |
| `/teams/[slug]` | Directory live |
| `/teams/new` | Auth create |
| `/organizations` | Directory live |
| `/organizations/[slug]` | Directory live |
| `/organizers` | Directory live |
| `/organizers/[slug]` | Directory live |
| `/brands` | Directory live |
| `/brands/[slug]` | Directory live |
| `/tournaments` | Directory live |
| `/tournaments/[slug]` | Directory live |
| `/news` | Directory live |
| `/news/[slug]` | Directory live |
| `/tools` | Live — static catalog |
| `/tools/[slug]` | Live — three tools |
| `/campaigns/bgmi-season` | Live |

## Account

| Route | Status |
|-------|--------|
| `/signup` | Live |
| `/login` | Live |
| `/forgot-password` | Live |
| `/onboarding/profile` | Live |
| `/settings/profile` | Live — Identity Studio |

## Workspace

| Route | Status |
|-------|--------|
| `/workspace/teams` | Live |
| `/workspace/teams/[id]` | Live |
| `/workspace/teams/[id]/roster` | Live |
| `/workspace/teams/[id]/settings` | Live |
| `/workspace/organizer` (+ tournaments CRUD) | Live |
| `/workspace/articles` (+ new) | Live |
| `/workspace/moderation` (+ queues) | Shell / disabled honesty |
| `/workspace/moderation/bgmi-ownership` | Live review |

**Total active `page.tsx` routes inventoried:** 40 (non-legacy).
