# P24 — Security and authorization

## Gate

Every privileged read/write starts with session `auth.getUser()` + `rpc("is_super_admin")` via `requireSuperAdmin` / `gateAdminPage`.

- No caller-supplied user id or role.
- No client `isAdmin` trust.
- Hidden nav is not authorization — direct routes re-check.

## Elevated reads

`admin_audit_logs` and broad inventory tables have no authenticated SELECT for ordinary users. Control Center uses `createAdminClient()` **only after** `requireSuperAdmin`, matching the existing evidence signed-URL pattern.

## Writes

Ownership approve/reject unchanged: existing `decide_player_bgmi_ownership_case` RPC + atomic `admin_audit_logs` insert. No new mutation surface.

## Privacy

Audit reader scrubs `claimed_game_user_id`, storage/evidence paths, and sha256 before projection. Player directory shows handle/display/country/consent only.

## Untouched

- Permanent super-admin grant
- `platform_admins` rows
- Append-only audit triggers
- RLS policies
- No migrations applied
