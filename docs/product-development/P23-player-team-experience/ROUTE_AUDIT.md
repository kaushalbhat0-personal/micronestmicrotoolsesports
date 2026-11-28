# P23 — Route audit

## Inspected routes

| Route | Finding | Action |
|-------|---------|--------|
| `/teams` | Light directory vs player Arena | Hero, disclosure, empty CTAs |
| `/teams/[slug]` | Generic light profile | Arena identity + share |
| `/teams/new` | Create works; weak post-success | Roster nextHref CTA |
| `/players` | Strong filters already | Shared disclosure + chevron |
| `/tournaments` `/organizers` `/news` `/tools` | Always-open filters on mobile | Shared disclosure + 44px |
| `/onboarding/profile` | Weak progress/next steps | Step framing + privacy list |
| `/onboarding/organiser` | Thin but honest | Clearer capabilities copy |
| `/signup` | Intent gate OK | Step labels + login next |
| `/workspace/teams*` | Functional | Overflow clip + roster help |
| `/workspace/organizer*` | Wrong sign-in CTA; empty dead-end | Login next + browse CTAs |
| `/` demo carousel | Intact | Unchanged (deferred live showcase) |

## Problems found

1. Public team detail lacked Competitive Arena composition.
2. Filter disclosure existed only on `/players`.
3. Onboarding lacked step framing and completeness guidance.
4. Organiser workspace signed-out CTA pointed at settings, not login.
5. Team create success did not guide into roster management.
