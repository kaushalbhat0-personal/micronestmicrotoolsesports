# P29.2.2 — Roster Add RPC Repair

**Date:** 2026-12-07  
**Mode:** Production migration application and live verification. No commit, push, or deploy.  
**Repository:** `kaushalbhat0-personal/micronestmicrotoolsesports`  
**Branch:** `feat/organiser-verification-discord`  
**HEAD:** `d229155e351d983a22a9d75cbcb8627155d1e3aa`  
**Supabase project:** `knniommcyyhbyiwljisk`  
**Applied migration:** `supabase/migrations/20261207000002_p29_2_2_roster_add_rpc_repair.sql`  
**SHA-256:** `18B6CBE7195E3B112E3E03DE0F5F5380BA4633CAC4C86D8D9009DC48B3E527BA`  
**Size:** 3869 bytes

Personal identifiers, credentials, tokens, and signed URLs are omitted. Real player and team memberships were not mutated. The dirty tree, including P29.1 recovery and P29.2 privacy work, was preserved.

---

## 1. Root cause

Live production `add_team_roster_member` previously matched the P22 source in `20261129000001_p22_team_roster_member_rpcs.sql`. P29.2 did not replace this function.

`RETURNS TABLE(team_id, user_id, role)` creates PL/pgSQL OUT variables with those names. The insert then used unqualified conflict inference:

```sql
on conflict (team_id, user_id) do update
```

Under `plpgsql.variable_conflict = error`, PostgreSQL treated those names as possibly either OUT variables or `team_members` columns. Local reproduction of the old body failed with `column reference "team_id" is ambiguous`. The failed statement wrote no membership or audit rows.

Application callers expect `{ team_id, user_id, role }`. The compatible repair kept the return shape and named the existing primary-key constraint as the conflict target.

---

## 2. Exact SQL/function change

Only the conflict target changed:

```sql
-- before
on conflict (team_id, user_id) do update

-- after
on conflict on constraint team_members_pkey do update
```

Live catalog confirms `team_members_pkey` is `PRIMARY KEY (team_id, user_id)`.

Authorization, eligibility, duplicate detection, reactivation of a non-active row, audit insert, and result projection stayed the same as the reviewed draft.

---

## 3. Migration filename and checksum

| Item | Value |
|---|---|
| Filename | `supabase/migrations/20261207000002_p29_2_2_roster_add_rpc_repair.sql` |
| Version | `20261207000002` |
| SHA-256 | `18B6CBE7195E3B112E3E03DE0F5F5380BA4633CAC4C86D8D9009DC48B3E527BA` |
| Checksum after apply | Unchanged |

Existing migration history was not edited.

---

## 4. Before/after function signature and security properties

| Property | Before apply | After apply |
|---|---|---|
| Signature | `add_team_roster_member(uuid, uuid, text, text)` | Unchanged |
| Result | `TABLE(team_id uuid, user_id uuid, role text)` | Unchanged |
| Security | DEFINER | Unchanged |
| `search_path` | `""` | Unchanged |
| Execute | `authenticated`, `postgres`, `service_role`; `anon` denied | Unchanged |
| Definition MD5 | `4d0fe1ec46b47aec017250c00023656c` | `bdd817cf7a860a5af309594ba686d5dd` |
| Conflict target | Ambiguous column inference | `team_members_pkey` |

Unrelated live hashes remained unchanged after apply:

| Function | MD5 |
|---|---|
| `list_team_roster_public` | `c870ff2344d72da29b9c4894365768af` |
| `search_fragix_players_for_roster` | `019486b72bae8ab1795771ca2493615d` |
| `assert_bgmi_ownership_rate_limit` | `cd23f059418b35642d84a42217c64418` |
| `create_own_organizer` | `c1340a79ca95e5168a7536745972a51a` |

---

## 5. Authorization invariants preserved

The function still derives the caller from `auth.uid()`. It does not accept captain or owner claims from the client.

| Invariant | Live result after apply |
|---|---|
| Anonymous add | PASS — denied |
| Only captain/owner add | PASS — ordinary member denied |
| Unrelated authenticated user | PASS — `not authorized` |
| Duplicate active member | PASS — `already a member`; still one row |
| Target identity | PASS — missing profile and inactive account rejected |
| Invalid role | PASS — `captain` rejected |
| Roster listing | PASS — captain and member can list; outsider and anonymous denied; result keys unchanged |
| Private fields in add result | PASS — keys remained `team_id`, `user_id`, `role` |
| RLS / table grants | Untouched |
| P29.2 search privacy | Untouched; anonymous search still denied |

Existing add contract requires an active account and a player profile. It does not require discoverability or completeness at add time. Live incomplete-profile add succeeded, matching that contract. Search remains the enumeration gate.

---

## 6. Tests and results

### Preflight

| Check | Result |
|---|---|
| Branch / HEAD | `feat/organiser-verification-discord` / `d229155e351d983a22a9d75cbcb8627155d1e3aa` |
| Project ref | `knniommcyyhbyiwljisk` |
| Checksum | Matched expected SHA-256 |
| SQL scope | Replaces only `add_team_roster_member` plus grant restatement |
| Remote head before apply | `20261207000001` |
| Dry-run | Exactly `20261207000002_p29_2_2_roster_add_rpc_repair.sql` |
| Live body before apply | Old `on conflict (team_id, user_id)` |

### Production apply

| Check | Result |
|---|---|
| `supabase db push --linked` | Applied only `20261207000002` |
| Remote history after apply | Records `20261207000002` |
| Post-apply body | Uses `on conflict on constraint team_members_pkey` |
| Ambiguous conflict clause | Absent |

Docker catalog-cache warning appeared after push because local Docker was unavailable. The migration itself applied and was recorded remotely.

### Live disposable fixture matrix

Disposable Auth users and one isolated private team were created, then removed. Real accounts were used only for read-only integrity probes.

| Case | Result |
|---|---|
| Authorized captain adds eligible player | PASS |
| RPC returns `team_id`, `user_id`, `role` | PASS |
| New membership appears once in roster listing | PASS |
| Duplicate addition | PASS — `already a member`; one row |
| Anonymous add | PASS — denied |
| Unrelated authenticated user | PASS — denied |
| Existing non-captain member | PASS — denied |
| Invalid role | PASS — rejected |
| No player profile | PASS — rejected |
| Inactive account | PASS — rejected |
| Incomplete profile with a profile row | PASS against existing contract — add allowed |
| Failed attempts | PASS — membership stayed 1; add-audit count stayed 0 |
| Captain roster list | PASS |
| Member roster list | PASS |
| Outsider roster list | PASS — denied |
| Anonymous roster list | PASS — denied |

### Cleanup confirmation

Initial service-role cleanup removed membership rows, profiles, and most Auth users. Team delete was blocked by the append-only `team_audit_events` trigger, which prevented cascade deletion of the disposable team. A scoped SQL cleanup then removed only the named `p2922-%` fixture team, its audit rows, and the leftover disposable app user. The leftover disposable Auth user was then deleted.

After cleanup:

- leftover `p2922-%` teams: 0
- leftover `p2922%` profiles: 0
- leftover `p2922-` Auth users: 0
- leftover integrity-probe organiser slug: 0

### Regression checks

| Check | Result |
|---|---|
| Focused tests | PASS — 10 files, 63 tests |
| `npm run typecheck` | PASS |
| `npm test` | PASS — 163 files, 1383 tests |
| `npm run lint` | PASS — 0 errors, 66 pre-existing warnings |
| `npm run build` | PASS |

Integrity:

- P29.1 recovery routes remain in the production build: `/forgot-password`, `/reset-password`, `/auth/callback`.
- P29.2 roster search privacy tests still pass. Live anonymous roster search remains denied.
- Player-only organiser create remains denied live. No integrity-probe organiser was created.
- Existing organiser membership remains present for the authorized organiser account.
- Super Admin flag remains true for the authorized admin account and false for player/organiser accounts.
- Tournament moderation tests still pass. Feature flags were not changed.
- `ORGANIZER_WRITES_ENABLED=false`, `TOURNAMENT_WRITES_ENABLED=false`, `MODERATION_WRITES_ENABLED=false`, `TOURNAMENT_MODERATED_PUBLISHING_ENABLED=true`, `ORGANIZER_SELF_CREATE_ENABLED=true`, `WORKSPACE_WRITES_ENABLED=true`.

---

## 7. Production impact and rollout

Production now has the repaired add RPC. No application deploy was performed. The existing writer already calls this RPC and expects the same result shape.

No RLS, Storage policy, feature flag, or unrelated RPC was changed.

Rollback, if later needed: restore the prior function body. That would reintroduce the ambiguous `ON CONFLICT` defect.

---

## 8. Remaining limitations

| Item | Status |
|---|---|
| Production app deploy of earlier P29.2 source | Still outstanding from the previous phase |
| Incomplete/non-discoverable add-by-UUID | Existing contract. Search still hides those players. |
| Disposable team cleanup | Append-only team audit rows block ordinary cascade delete. Scoped fixture cleanup succeeded. |

No new privacy or authorization defect was found after apply.

---

## Final verdict

**PASS**

Preflight matched the reviewed checksum, live signature, remote head, and dry-run. Only `20261207000002` was applied and is recorded remotely. Live captain add now succeeds and returns the expected membership keys. Authorization denials, duplicate handling, listing behavior, and failed-attempt isolation held on disposable fixtures. Cleanup left zero leftover fixture teams, profiles, or Auth users. Typecheck, 1,383 unit tests, lint, and production build passed.

Stop after this verification. Do not commit, push, or deploy.
