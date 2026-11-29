# Organiser Verification (Discord) — Audit

**Date:** 2026-11-30  
**Scope:** Activate inert P10/P11 organiser verification with FRAGIX-first request + Discord evidence + Super Admin decide.  
**Not:** Roadmap P27.2 native tournament publication.

## Reused

- `organizers.trust_state` + trust guard (`is_super_admin` + narrow owner/admin → `submitted`)
- `verification_cases` (extended; was RLS-on / no policies)
- Super Admin via `requireSuperAdmin` / `is_super_admin`
- BGMI ownership pattern for DEFINER decide + append-only decisions + Control Center queue
- Organiser workspace membership context (`resolveOrganizerContext`)

## Added

- Migration `20261130100001_organiser_verification_discord.sql` (local only until authorized)
- `organizer_verification_decisions` append-only history
- Narrow flag `ORGANIZER_VERIFICATION_ENABLED`
- Discord URL config `NEXT_PUBLIC_DISCORD_VERIFICATION_URL` / `src/config/community.ts` (null = configuration required)

## Explicitly unchanged

- `ORGANIZER_WRITES_ENABLED = false`
- `MODERATION_WRITES_ENABLED = false`
- P27.1 `create_own_organizer` / onboarding
- P0-5 account-identity capability rules
- No Discord OAuth/bots/scraping
