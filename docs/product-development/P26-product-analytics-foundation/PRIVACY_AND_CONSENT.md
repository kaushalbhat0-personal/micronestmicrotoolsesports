# Privacy and consent — P26

## Product rules

- Opt-in only; no preselected consent.
- Decline never impairs signup, sharing, discovery, or tournaments.
- First-party only: no advertising pixels, third-party SDKs, or fingerprinting.
- No raw IP storage, precise location, or unnecessary user-agent persistence.
- No emails, handles, BGMI Player IDs, evidence paths, or verification notes in payloads.
- Analytics is never an authorization mechanism.

## Consent UX

- Banner on first unknown preference (`AnalyticsConsentBanner`).
- Preference page: `/settings/analytics`.
- Footer link: Analytics preference.
- Cookies (httpOnly): `fragix_analytics_consent`, `fragix_analytics_anon`, `fragix_analytics_session`.
- Authenticated sync via `set_analytics_consent` RPC into `analytics_consent`.

## Identity

- `actor_user_id` only from verified session after consent.
- `anon_id` / `session_id` are random UUIDs minted server-side after accept.
- Pre-consent activity is never stored or later linked.
- Cross-device identity merge is not implemented.

## Retention / withdrawal (proposed — not finalized legal policy)

| Topic | P26 stance |
|---|---|
| Proposed retention | 90 days (`ANALYTICS_RETENTION_DAYS_PROPOSED`) |
| Purge | RPC `purge_analytics_events_older_than` exists; **not scheduled** |
| Withdrawal | Blocks subsequent collection; historical rows retained until purge/legal decision |
| User deletion | `analytics_consent` cascades; `analytics_events.actor_user_id` set null on app_users delete |

## Legal / disclosure requirements (not claimed complete)

FRAGIX still needs an explicit privacy notice covering:

1. What optional analytics measure (activation journeys listed in taxonomy).
2. Lawful basis / consent language appropriate to jurisdictions served.
3. Retention period once product/legal finalize (90 days is a technical proposal only).
4. How to withdraw and what happens to historical data.

Do **not** claim GDPR/CCPA certification from this milestone alone.
