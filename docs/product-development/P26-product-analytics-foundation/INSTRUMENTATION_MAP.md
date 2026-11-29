# Instrumentation map — P26

Produced before implementation against HEAD `9fe9546` (post P25.1).

## Success-condition hooks

| Event | Success condition | Source |
|---|---|---|
| `registration_started` | Signup form submit begins after local validation entry | `signup-form.tsx` |
| `registration_completed` | `signUp` returns a session | `signup-form.tsx` |
| `player_onboarding_started` | Authenticated onboarding form page rendered | `onboarding/profile/page.tsx` |
| `player_onboarding_completed` | Profile + game profile persistence path finishes | `completeProfileOnboardingAction` |
| `player_profile_completed` | Onboarding includes bio (proxy for D-G1-08 avatar_or_bio) | same action (conservative) |
| `discovery_consent_enabled/disabled` | `setDiscoverability` returns ok | `setDiscoverabilityAction` |
| `profile_share_link_copied` | Clipboard write succeeds | `player-share-card.tsx` |
| `profile_card_png_exported` | PNG blob rendered + downloaded | `ShareDownloadButton` |
| `organiser_onboarding_started` | Authenticated organiser onboarding page | `onboarding/organiser/page.tsx` |
| `organiser_workspace_viewed` | Organiser workspace page mount | `workspace/organizer/page.tsx` |
| `tournament_directory_viewed` | Directory page mount | `tournaments/page.tsx` |
| `tournament_detail_viewed` | Detail resolved (not notFound) | `tournaments/[slug]/page.tsx` |
| `tool_opened` | Tool detail mount | `tools/[slug]/page.tsx` |
| `tool_completed` | Prize pool calculate succeeds | `prize-pool-runner.tsx` |

## Intentionally not instrumented (blocked)

| Candidate | Reason |
|---|---|
| Organiser create completed | `ORGANIZER_WRITES_ENABLED = false` |
| Tournament create/publish/update/cancel | `TOURNAMENT_WRITES_ENABLED = false`; no cancel op |
| DAU/WAU | Active-user definition not product-approved |

## Patterns reused

- Super-admin → `createAdminClient` for privileged reads
- BGMI rate-limit DEFINER RPC pattern for ingest abuse brake
- Server Actions for durable product success
- Client beacon only for browser-only successes
