# P22.2 — Production Copy & Terminology Cleanup

Polish FRAGIX production-facing copy so the site reads like a finished global esports network, not a development build — while keeping honest sample/example disclosures for fictional homepage content.

## Scope

- Marketing homepage, about, campaign, footer, deferred org/brand shells
- Directory empty states (tournaments)
- Team/org/brand public profile notes
- Workspace permission and editorial status copy (presentation only)
- Copy-contract unit tests and homepage Playwright assertions

## Out of scope

- Auth, signup intent, onboarding, roster RPCs, verification, registry eligibility
- Schema, RLS, Share Kit rendering, carousel behavior, org/brand visibility gates
- Layout/styling beyond wording

## Deliverables

| File | Purpose |
|------|---------|
| `COPY_AUDIT.md` | Hotspots found and disposition |
| `COPY_DECISIONS.md` | Terminology system and retained disclosures |
| `CHANGED_ROUTES.md` | Routes/surfaces touched |
| `TEST_AND_RELEASE_REPORT.md` | Gates, commit, deploy |

## Commit

`refine(content): polish FRAGIX production copy`
