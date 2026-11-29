# Event taxonomy — P26

Event version: `1`

All events require analytics consent `accepted` except that decline does not emit a journey event after preference is saved as declined.

| Event | Trigger / success | Allowed properties | Idempotency |
|---|---|---|---|
| `registration_started` | Signup submit begins | `intent` | none |
| `registration_completed` | Auth session after signUp | `intent` | none |
| `player_onboarding_started` | Onboarding page mount (authed form) | — | once/mount client |
| `player_onboarding_completed` | Onboarding action persistence succeeds | — | none |
| `player_profile_completed` | Onboarding with bio present (conservative completeness proxy) | `source` | none |
| `profile_share_link_copied` | Clipboard copy succeeds | `surface` | none |
| `profile_card_png_exported` | PNG download succeeds | `surface` | none |
| `discovery_consent_enabled` | Discoverability RPC success on | — | none |
| `discovery_consent_disabled` | Discoverability RPC success off | — | none |
| `organiser_onboarding_started` | Authed organiser onboarding page | — | once/mount |
| `organiser_workspace_viewed` | Workspace page mount | — | once/mount |
| `tournament_directory_viewed` | Directory mount | — | once/mount |
| `tournament_detail_viewed` | Detail resolved | — | once/mount |
| `tool_opened` | Tool detail mount | `tool_slug` | once/mount |
| `tool_completed` | Tool success (prize pool calculated) | `tool_slug`, `completion_kind` | none |
| `analytics_consent_accepted` | Preference accept | — | per accept |

## Not implemented (documented gaps)

- `organiser_onboarding_completed`, tournament create/publish/update/cancel — writers kill-switched
- Roster/tiebreak `tool_completed` variants — prize pool only in v1
- External “profile shared” claims — only copy/PNG local success

## Forbidden properties

`email`, `phone`, `name`, `display_name`, `handle`, `ign`, `game_user_id`, `claimed_game_user_id`, `password`, `token`, `evidence`, `storage_path`, `ip`, `user_agent`, `ua`, `fingerprint`, `location`, `lat`, `lng`
