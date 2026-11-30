# Tournament Domain Audit

## 1. Tables and keys

### `public.tournaments` (production-verified)

| Column | Type | Null | Notes |
|---|---|---|---|
| `id` | uuid PK | NO | `gen_random_uuid()` |
| `slug` | text UNIQUE | NO | `^[a-z0-9]+(-[a-z0-9]+)*$`, 2–80; **immutable** |
| `title` | text | NO | 2–120 |
| `game_key` | text FK → `games.key` | NO | **immutable**; production games = `bgmi` only |
| `region_code` | text | NO | app Zod uses BGMI vocabulary |
| `format` | text | NO | `team` \| `individual` \| `both` |
| `starts_at` / `ends_at` | timestamptz | NO | `ends_at > starts_at` |
| `timezone` | text | NO | IANA validated in app schemas |
| `entry_fee_minor` | int | YES | optional money |
| `prize_pool_minor` | int | YES | optional money |
| `currency` | char(3) | YES | required with money at app layer |
| `description` | text | YES | ≤4000 |
| `organizer_kind` | text | NO | `independent` \| `organization` |
| `organizer_name` | text | NO | denormalized |
| `organizer_slug` | text | YES | denormalized |
| `organizer_id` | uuid FK → organizers | YES | preferred relationship; app requires for new rows |
| `lifecycle` | text | NO | `draft\|submitted\|published\|unpublished\|archived` |
| `registration_url` | text | YES | **external https** handoff |
| `contact_instructions` | text | YES | ≤500 |
| `registration_closes_at` | timestamptz | YES | no opens_at |
| `eligibility` | jsonb | YES | min/max team size, regions, age, note |
| `created_by` / `updated_by` | uuid | NO/YES | session-derived expected |
| `created_at` / `updated_at` | timestamptz | NO | |
| `published_at` | timestamptz | YES | |
| `submission_version` | int | NO | default 0; bumped on submit (P13) |

### Related tables

- `public.organizers` — publishing identity  
- `public.organizer_members` — ownership/admin/editor  
- Moderation: `moderation_reports`, `moderation_decisions` (tournament_id FK-free), `verification_cases` (organiser)

No `tournament_registrations`, `tournament_participants`, `tournament_applications`, waitlists, match tables, or artwork tables exist.

## 2. Indexes (from migration)

- `tournaments_organizer_idx` (`organizer_id`)  
- `tournaments_lifecycle_idx` (`lifecycle`)  
- `tournaments_game_idx` (`game_key`)  
- Unique on `slug`

## 3. Public URL / slug system

| Topic | Current state |
|---|---|
| Public route | `/tournaments/[slug]` (not `fragix.com` branded host in code; production host is Vercel app URL) |
| Directory | `/tournaments` |
| Slug uniqueness | DB UNIQUE |
| Slug immutability | Trigger `enforce_tournament_lifecycle` |
| Draft visibility | Public RPCs filter `lifecycle = 'published'` only → drafts not publicly readable |
| Unpublished privacy | Same 404-equivalence as missing slug via reader |
| Preview access | **No** organiser preview-by-token route verified |
| Metadata | Title/description from public card; `robots: { index: false, follow: true }` |
| OG images | **Not implemented** |
| Canonical URL helper | `buildTournamentsCanonicalUrl` in `src/app/tournaments/_lib/query.ts` |

## 4. Lifecycle (database authority)

Organiser-reachable:

- create as `draft` only  
- `draft → submitted` (bumps `submission_version`)  
- `published → unpublished`

Moderator-reserved (`is_super_admin` + decision/snapshot rules):

- `submitted → published`  
- `submitted → draft`  
- `unpublished → published`  
- any → `archived`

Published content freeze (P11 F-02): all material columns frozen while `published` (including `registration_url`).

### Domain code inconsistency

`src/features/tournaments/domain/tournament.ts` exports `LIFECYCLE_STATES = ["draft","published","unpublished"]` — narrower than DB. Organiser permissions domain correctly includes `submitted`/`archived`. P27 writers must use the DB vocabulary.

## 5. Publication requirements (app Zod today)

**Required for draft schema (managed create):**

- `organizerId`, `slug`, `title`, `gameKey` (`bgmi`), `regionCode`, `format`  
- `startsAt`, `endsAt`, `timezone`  
- `registration.method = "external"` + `registration.url` (https)

**Optional:** description, entryFee, prizePool, eligibility, registrationClosesAt, contactInstructions

**Gap vs P27:** requiring an external URL is incompatible with native-only registration. Publication contract must change (product decision).

## 6. Multi-game readiness

| Layer | Assessment |
|---|---|
| Schema | Game-agnostic via `games` FK — **can** support multiple titles without a separate tournament system |
| Catalogue seed | Only `bgmi` in production |
| App Zod | Hard-coded `gameKey: z.literal("bgmi")` |
| Eligibility regions | BGMI vocabulary |
| Conclusion | Architecture is multi-game capable; **product/app currently BGMI-only**. Do not claim other titles are supported. |

## 7. Schema gaps for P27 native ecosystem

| Gap | Why it matters |
|---|---|
| No native registration method column/enum | Only external URL model |
| No capacity / max entries | Cannot enforce slots |
| No registration opens_at | Only closes_at |
| No roster size on tournament beyond eligibility jsonb | Team lineup enforcement weak |
| No banner/media | Weak shareable tournament identity |
| No rules document field beyond description/eligibility.note | Rules UX limited |
| No cancellation reason / soft-cancel state beyond unpublish/archive | Ops clarity |
| No registration mode (`individual`/`team`/`both`) separate from format | format exists but not registration workflow binding |
| TypeScript lifecycle drift | Risk of incorrect app checks |

## 8. Production reality

- Migrations applied through P26.1.  
- **0** tournament rows.  
- Public directory/detail will render empty / not-found honestly — no fake listings observed in code paths reviewed.
