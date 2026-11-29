# Organiser Verification (Discord) — Implementation Report

**Date:** 2026-11-30  
**Verdict:** Code complete locally. Migration **not applied** to production. Commit/push/deploy not performed.

## Implementation summary

FRAGIX-first manual organiser verification:

1. Owner/admin requests verification in organiser workspace → unique `FRAGIX-OV-…` reference.
2. Organiser submits reference + evidence in the configured Discord channel (or sees configuration-required state).
3. Super Admin reviews in Control Center (`/workspace/moderation/organizers`): approve / reject(+reason) / revoke(+reason) / mark under review; records Discord evidence ref; sees decision history.
4. Verification status is independent of tournament publishing. `ORGANIZER_WRITES_ENABLED` remains `false`.

## Files changed (high level)

### Database
- `supabase/migrations/20261130100001_organiser_verification_discord.sql`

### Domain / server
- `src/features/organizers/domain/verification.ts`
- `src/features/organizers/domain/trust.ts` (`revoked`)
- `src/features/organizers/domain/permissions.ts` (comment clarity)
- `src/features/organizers/schemas/verification.ts`
- `src/features/organizers/server/organizer-verification.ts`
- `src/features/moderation/domain/verification.ts` (transitions enabled via narrow flag)
- `src/config/community.ts` + `.env.example` note

### UI
- Organiser workspace verification section + action
- Super Admin queue page + review card + actions
- Control Center nav item “Organiser verification”

### Tests / docs
- `src/features/organizers/tests/verification.test.ts`
- Route audit updates for activated surfaces
- `docs/product-development/organiser-verification-discord/*`

## Migration details

| Item | Status |
|---|---|
| Local migration file | Present |
| Applied on `knniommcyyhbyiwljisk` | **No** — awaiting explicit authorization |
| Extends `verification_cases` | `public_reference`, `discord_evidence_ref`, `updated_at`, `revoked` |
| New `organizer_verification_decisions` | Append-only |
| RPCs | `request_organizer_verification`, `get_organizer_verification_status`, `list_pending_organizer_verifications`, `list_confirmed_organizer_verifications`, `decide_organizer_verification`, `list_organizer_verification_decisions` |
| Trust guard | Super Admin any change; owner/admin may only move retryable → `submitted` |

## RLS and authorization

- Case SELECT: organiser members of that organiser OR `is_super_admin()`
- Decisions SELECT: Super Admin only
- Writes: DEFINER RPCs only (no authenticated INSERT/UPDATE/DELETE policies)
- Self-review banned in `decide_organizer_verification`
- Reject/revoke require reason (DB + app)
- App gates: `resolveOrganizerContext` + `canRequestVerification`; `requireSuperAdmin` for queue/decide

## Test results

- Targeted unit suite: **98 passed** (verification + related moderation/organiser/account-identity/route audits)
- `npm run build`: **succeeded**

## Security findings

- Verification does not grant tournament publish rights (domain publish transitions remain disabled; write kill switch OFF).
- Discord URL is never invented; unset → configuration-required UI.
- Reviewer identity is shown only in Super Admin decision history; organiser status RPC omits reviewer id.
- `MODERATION_WRITES_ENABLED` remains `false` (report queue still gated); organiser verification uses a separate narrow flag.

## Remaining manual setup

1. Local / example env: `NEXT_PUBLIC_DISCORD_VERIFICATION_URL=https://discord.gg/tvmuFTTER6` (set). Hosted production/preview env vars still need the same value if not already configured.
2. Migration `20261130100001_organiser_verification_discord.sql` applied on Esports project `knniommcyyhbyiwljisk`.
3. Confirm Super Admin (`platform_admins`) can open `/workspace/moderation/organizers`.
4. Deploy only with explicit approval.

## Confirmation

**Tournament publishing remains disabled.** Verification status is independent of ownership, player identity, team membership, tournament create/publish, and moderation write gates.
