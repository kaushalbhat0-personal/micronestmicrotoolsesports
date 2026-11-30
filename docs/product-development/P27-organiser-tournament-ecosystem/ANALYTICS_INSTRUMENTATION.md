# Analytics Instrumentation (P26 compatibility)

## 1. Existing P26 foundation (PASS)

| Component | Evidence |
|---|---|
| Event allowlist | `src/features/product-analytics/domain/taxonomy.ts` |
| Consent cookie | `fragix_analytics_consent` |
| Client track helper | `src/features/product-analytics/client/track.ts` |
| Server record helper | `src/features/product-analytics/server/record-event.ts` |
| Endpoint + persistence | migration `20261129000002_p26_product_analytics_foundation.sql` |
| Rate limit | 60 / 60s in taxonomy |
| Idempotency | P26 design (event id / server helper) |
| RPC grant hardening | P26.1 `20261129000003` @ HEAD |
| Admin aggregation | growth/activation admin surfaces (aggregates, not organiser-facing raw feeds) |

### Current tournament/organiser events

| Event | Properties |
|---|---|
| `organiser_onboarding_started` | none |
| `organiser_workspace_viewed` | none |
| `tournament_directory_viewed` | none |
| `tournament_detail_viewed` | none |
| `registration_started` / `registration_completed` | `intent` — **account signup intent**, not tournament registration |

Important: do **not** overload `registration_*` for tournament applications.

### Confirmed instrumentation gaps (existing P26)

| Gap | Evidence |
|---|---|
| `tool_completed` fires only from Prize Pool Splitter | `prize-pool-runner.tsx`; roster/tiebreak runners do not emit it |
| `analytics_consent_declined` allowlisted but not emitted after decline | `consent.ts` notes recording would fail the consent gate |
| Organiser/tournament **write-success** events absent | Write switches remain OFF; activation intelligence documents this limitation |
| Shared PNG download may emit `profile_card_png_exported` for tool cards | `share-download-button.tsx` reused — taxonomy does not yet distinguish tool vs profile export |

## 2. Proposed tournament registration funnel events

All subject to P26 consent. Names require taxonomy + DB allowlist migration (do not create in P27.0).

| Proposed event | When | Allowed properties (draft) |
|---|---|---|
| `tournament_page_viewed` | Prefer alias/clarify vs existing `tournament_detail_viewed` — **reuse existing** unless rename approved | none or `game_key` |
| `tournament_register_cta_clicked` | CTA click | `format` |
| `tournament_auth_required` | CTA blocked by auth | none |
| `tournament_registration_form_started` | Form open | `mode` (`individual`\|`team`) |
| `tournament_registration_submitted` | Successful submit | `mode` |
| `tournament_registration_rejected` | Organiser reject | `mode` |
| `tournament_registration_cancelled` | Withdraw/cancel | `mode` |
| `tournament_team_registration_submitted` | Optional if not covered by mode prop | — prefer single submitted + `mode` |
| `tournament_registration_reviewed` | Organiser opens review | none |
| `tournament_registration_approved` | Approve action | `mode` |
| `tournament_registration_waitlisted` | Only if waitlist ships | `mode` |
| `tournament_share_initiated` | Copy/share sheet | `channel` (`copy`\|`system_share`) |
| `tournament_whatsapp_share_initiated` | WhatsApp button | none |

**Reuse recommendation:** keep `tournament_detail_viewed`; add CTA/funnel events; avoid duplicate page-view names.

## 3. Privacy constraints (non-negotiable)

Forbidden in properties (already in `FORBIDDEN_PROPERTY_KEYS` + extend as needed):

- emails, phones, names, handles, IGNs  
- `game_user_id` / claimed IDs  
- roster contents, evidence, tokens, IPs, fingerprints  

Also forbid:

- application form free-text  
- raw registration payloads  
- exposing raw event histories to organisers  

Organiser Insights may consume **aggregates only** (counts, conversion rates) via server-side rollups under organiser membership RLS — never client query of `analytics_events`.

## 4. Semantic honesty

| Signal | Does **not** mean |
|---|---|
| Share / WhatsApp initiated | Share completed |
| Page view | Registration |
| Form started | Submit |
| Submit | Approval |
| Signup `registration_completed` | Tournament registration |

## 5. Migration note

Taxonomy changes need:

1. Update `ANALYTICS_EVENT_NAMES` + property allowlist  
2. Update DB `analytics_event_name_allowed()` (or equivalent) in a new migration  
3. Tests in `taxonomy.test.ts` / `events.test.ts`  
4. Instrumentation map update under P26 docs or P27 release notes  

**Not done in P27.0.**
