# P26 — Product Analytics & Activation Foundation

First-party, opt-in analytics foundation for FRAGIX activation journeys. Prepares measurement for P27 Organiser Dashboard.

## Baseline

- Pre-implementation HEAD: `9fe9546`
- Prior: P25.1 brand `e7eadf4`, P25 growth `8d17796`
- Supabase project: `knniommcyyhbyiwljisk`

## Deliverables

| File | Purpose |
|---|---|
| [EVENT_TAXONOMY.md](./EVENT_TAXONOMY.md) | Event definitions |
| [PRIVACY_AND_CONSENT.md](./PRIVACY_AND_CONSENT.md) | Consent, identity, legal gaps |
| [DATA_DICTIONARY.md](./DATA_DICTIONARY.md) | Tables / RPCs |
| [INSTRUMENTATION_MAP.md](./INSTRUMENTATION_MAP.md) | Success hooks |
| [QA_REPORT.md](./QA_REPORT.md) | Test results |
| [RELEASE_REPORT.md](./RELEASE_REPORT.md) | Release decision |

## Architecture (summary)

- Cookie + optional authenticated `analytics_consent` preference (not preselected)
- Allowlisted events via Zod + DB RPC
- `/api/analytics/consent` and `/api/analytics/events`
- Admin activation panel on existing Growth page (not a second dashboard)
- Migration: `20261129000002_p26_product_analytics_foundation.sql`

## Release blocker

Production **schema migration apply** requires explicit authorization. Code can deploy; event persistence stays unavailable until migration is applied to `knniommcyyhbyiwljisk`.
