# P24 — Admin route audit

## Pre-existing (baseline `87f0587`)

| Route | Gate | State |
|-------|------|-------|
| `/workspace/moderation` | session only | Disabled shell + queue links |
| `/workspace/moderation/reports` | session | Disabled |
| `/workspace/moderation/tournaments` | session | Disabled |
| `/workspace/moderation/organizers` | session | Disabled |
| `/workspace/moderation/bgmi-ownership` | `requireSuperAdmin` | Operational review queue |

Foundation: `platform_admins`, `is_super_admin()`, append-only `admin_audit_logs`, BGMI decide/list RPCs.

## Added in P24

| Route | Gate | Purpose |
|-------|------|---------|
| `/workspace/admin` | `gateAdminPage` → `requireSuperAdmin` | Overview metrics |
| `/workspace/admin/activity` | same | Audit log browser |
| `/workspace/admin/players` | same | Read-only players |
| `/workspace/admin/teams` | same | Read-only teams |
| `/workspace/admin/organisers` | same | Read-only organisers |
| `/workspace/admin/tournaments` | same | Read-only tournaments |
| `/workspace/admin/settings` | same | Explicit deferred notices |

All Control Center routes set `robots: { index: false, follow: false }`.

## Gaps closed

- No Control Center shell → Arena shell + nav.
- No overview metrics → `getAdminOverviewMetrics`.
- No audit UI → `listAdminAuditLogs` (service-role after gate).
- No platform inventory → safe directory readers.
- No nav entry → header Control Center link when `rpc is_super_admin === true`.

## Still deferred

- Report / tournament / organizer moderation writes (kill switch OFF).
- Platform admin grant management (operator SQL only).
- Authenticated browser visual QA (no session in this release lane).
