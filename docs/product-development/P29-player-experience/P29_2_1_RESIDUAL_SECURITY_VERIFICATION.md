# P29.2.1 — Residual Security Verification

**Date:** 2026-12-07  
**Mode:** Audit and controlled verification. No commit, push, deploy, new migration, schema change, storage-policy change, or feature-flag change.  
**Repository:** `kaushalbhat0-personal/micronestmicrotoolsesports`  
**Branch:** `feat/organiser-verification-discord`  
**HEAD:** `d229155e351d983a22a9d75cbcb8627155d1e3aa`  
**Supabase project:** `knniommcyyhbyiwljisk`  
**Prior migration:** `20261207000001_p29_2_privacy_authorization.sql`  
**Prior SHA-256:** `1B261865BB8733656EAEBBAC86E8E439E6697E1A1505F3D1B1A6F7093DB6C925`

Personal identifiers, credentials, tokens, signed URLs, ownership evidence, and fixture emails are omitted. Disposable fixtures used labels only. Real player and organiser accounts were not mutated.

---

## 1. Executive verdict

**CONDITIONAL PASS**

P29.2 production boundaries still hold. Concurrent ownership limiting, incomplete/non-discoverable search exclusion, player-only organiser-create denial, blank-account organiser create, member roster visibility, and public directory field contracts were verified live. No critical P29.2 privacy or authorization failure was found.

The verdict stays conditional because inactive-account live search had no production fixture, reviewer signed-URL minting was not executed, the deployed app is still the pre-P29.2 source, and a separate pre-existing `add_team_roster_member` defect was confirmed.

---

## 2. Repository branch, HEAD, and dirty-tree preservation

| Item | Value |
|---|---|
| Branch | `feat/organiser-verification-discord` |
| HEAD | `d229155e351d983a22a9d75cbcb8627155d1e3aa` |
| Linked ref | `knniommcyyhbyiwljisk` |
| Migration hash | Matches the applied P29.2 file |

The dirty tree was preserved, including P29.1 recovery files, P29.2 implementation, P28 release documentation, and unrelated user work. No stash, reset, clean, checkout, amend, commit, or push was performed.

Remote `migration list --linked` records `20261207000001` on both local and remote. No other migration was applied.

---

## 3. Exact Supabase project identity

| Check | Result |
|---|---|
| `supabase/.temp/project-ref` | `knniommcyyhbyiwljisk` |
| Live API host | `knniommcyyhbyiwljisk.supabase.co` |
| Sibling LMS project | Not accessed |

CLI operations used `--linked` only. Secrets were not printed.

---

## 4. Public `user_id` exposure analysis and recommendation

### Classification of the earlier probe

The earlier live keys `user_id`, `handle`, `display_name` came from authenticated `search_fragix_players_for_roster`, not from a public directory RPC. Anonymous execute on that function remains denied.

### What `user_id` is

Live catalog:

- `player_profiles.user_id` is the primary key and references `app_users(id)`.
- `app_users.id` references `auth.users(id)`.

The value is the Supabase Auth UUID. It is not a separate public identifier.

### Where it is exposed

| Surface | Live return | `user_id` present |
|---|---|---|
| Public `search_player_directory` | Frozen 12 public columns | No |
| Public `get_player_by_handle` | Same 12 columns | No |
| Authenticated roster search | `user_id`, `handle`, `display_name` | Yes, SQL return type |
| Authenticated member roster list | `user_id`, `role`, `game_role`, `handle`, `display_name` | Yes, SQL return type |

Application mapping:

- `searchFragixPlayersForRosterOp` maps `user_id` to opaque hit `key`.
- `RosterAddForm` uses that key as a React key, existing-member filter, and hidden `member_user_id` input.
- The visible UI shows `@handle` and display name only.
- `listTeamRoster` maps `user_id` to opaque roster `key` and `is_self`. The UI does not render the UUID as copy.

Public handle lookup does not expose the Auth UUID. Live handle lookup returned only the frozen public columns. No email, `game_user_id`, evidence, or discoverability flag appeared.

### Is it required?

Yes, for the current authenticated captain-add flow. `add_team_roster_member` takes `p_member_user_id`. Removing `user_id` from roster search would break that flow unless add-by-handle is added later.

Public discovery, player cards, and public team pages do not need this UUID. Those surfaces already use handle routing and the 12-column projection.

### Recommendation

Do not change the production RPC response shape in this phase.

`user_id` on the authenticated roster RPCs is an authorization identifier for a private team-management flow, not a public discovery leak. A later optional change could accept handle on add and omit the UUID from search, after a separate migration approval. That change is not required to close P29.2.

No local code change was made.

---

## 5. Concurrency rate-limit analysis and live test evidence

### Live implementation

`assert_bgmi_ownership_rate_limit` is SECURITY DEFINER with `search_path=""`.

Order of operations:

1. Require `auth.uid()`.
2. Reject unknown event types before lock, count, or insert.
3. Ignore caller `p_limit` / `p_window_seconds` and use the existing thresholds: create_case 5/3600s, upload 10/900s, submit 5/3600s, withdraw 20/3600s, signed_url 30/900s.
4. Take `pg_advisory_xact_lock(hashtextextended(uid || ':' || event_type))`.
5. Count that user's events in the window.
6. Reject when count is at the threshold.
7. Insert one rate-event row for `auth.uid()`.

The lock is transaction-scoped and released at commit or rollback. The key includes user id and event type, so one account cannot block another account. Direct PostgREST RPC calls use the same function. Create/upload also hit BEFORE INSERT triggers. Submit/withdraw call the assert after eligibility.

A failed limiter call raises before insert, so invalid events do not consume quota. A later unique-constraint failure on case insert would roll back the same transaction, including the rate-event insert.

### Live disposable concurrency test

Two disposable confirmed Auth users were created, bootstrapped with `ensure_app_user`, and deleted afterward. No ownership case or evidence row was created.

| Probe | Result |
|---|---|
| Invalid event with inflated caller arguments | Rejected, `invalid event type` |
| 35 concurrent `signed_url` limiter calls, same identity, inflated caller arguments | 30 accepted, 5 `rate limit exceeded`, 0 other failures |
| Rate-event rows for fixture A | 30 |
| Ownership cases for fixture A | 0 |
| 5 concurrent `signed_url` calls from fixture B while A was at threshold | 5 accepted, 0 rejected |
| Rate-event rows for fixture B | 5 |
| Cleanup | Fixture users and rate-event rows removed |

This used the existing `signed_url` threshold so the test could exceed the limit without creating ownership cases. Direct RPC enforcement matched the database function.

---

## 6. Legitimate team roster access matrix

Product policy: roster listing is authenticated and member/owner gated. Discoverability consent hides a player from search and public handle lookup. It does not remove that player from an existing team relationship. Roster output stays limited to role, game role, handle, and display name.

The authorized P28 player account had no active team membership, so cases 3 and 4 used disposable fixtures. The add RPC could not seed the member because of a separate defect recorded below. Membership for the disposable non-discoverable player was inserted only on the disposable team, then removed.

| Case | Path | Result |
|---|---|---|
| Anonymous roster RPC | Live PostgREST | PASS — denied, permission denied for function |
| Authenticated unrelated user | Disposable outsider against disposable team | PASS — 403 `not authorized` |
| Authorized existing team member | Disposable captain and disposable member | PASS — both received 2 roster rows |
| Non-discoverable existing member | Disposable member `is_discoverable=false` | PASS — visible to captain and to self |
| Non-member enumeration | Outsider RPC | PASS — no roster rows |
| Private fields | Captain/member roster payloads | PASS — no `game_user_id`, bio, email, or discoverability flag |

`list_team_roster_public` remains unchanged from P29.2. Roster keys stayed `user_id`, `role`, `game_role`, `handle`, `display_name`.

### Separate confirmed defect: roster add RPC

Live `add_team_roster_member` failed with `column reference "team_id" is ambiguous`. The live function returns `TABLE(team_id uuid, user_id uuid, role text)` and then references `team_id` in inserts and the final select. That is a genuine add-path defect. P29.2 did not change this function. Listing of existing members still works.

No production migration was applied. Fixing this requires a later approved function replacement that qualifies or renames the OUT columns.

---

## 7. Organiser authorization matrix

| Case | Path | Result |
|---|---|---|
| Player-only create via `create_own_organizer` | P28 player and disposable player-only fixture | PASS — 403 `not authorized` |
| Eligible blank account create | Disposable confirmed account, no player profile | PASS — RPC succeeded and owner membership count was 1 |
| Existing organiser member workspace data | P28 organiser memberships/orgs | PASS — membership count 1, own organiser count 1 |
| Unrelated account access | P28 player reading the organiser's organiser row | PASS — 0 rows |
| Super Admin privilege | P28 Super Admin `is_super_admin` | PASS — `true`. Player and organiser remained `false` |
| Direct RPC bypass | Player `create_own_organizer` | PASS — denied |
| Direct table insert bypass | Player PostgREST insert of a unique probe slug | PASS — 403 RLS violation. Public slug lookup returned 0 rows |
| Anonymous create | Anon RPC | PASS — denied in the prior P29.2 apply verification; not repeated as a write after deny was already proven |

The successful create used a disposable blank account and unique slug. Cleanup required a scoped delete of that fixture organiser and membership because owner membership rows are immutable to ordinary deletes. After cleanup, leftover `p2921-%` organisers, teams, and Auth users were 0.

No real organiser, membership, verification, or moderation row was changed.

Local source still gates create UX and `createOrganizerOp`. Production app deploy remains outstanding from P29.2. Database deny is live.

---

## 8. Incomplete / inactive player search matrix

Live population, labels only:

| Population | Count |
|---|---|
| Eligible active discoverable complete | 2 |
| Complete non-discoverable | 4 |
| Incomplete active | 5 |
| Inactive with profile | 0 |
| Complete profiles missing a game profile | 0 |

Completeness already requires handle, display name, avatar or bio, and at least one game profile. A complete profile cannot lack game identity.

| Target | Authenticated roster search | Public handle lookup |
|---|---|---|
| Eligible discoverable complete | PASS — 1 row, public roster keys only | PASS — 1 row, 12 public columns, no `user_id` |
| Complete non-discoverable | PASS — 0 rows | PASS — 0 rows |
| Incomplete active | PASS — 0 rows | PASS — 0 rows |
| Inactive account | NOT TESTED live — no inactive profile fixture exists | NOT TESTED live |
| Missing game identity | Covered by completeness. Live complete-missing-game count is 0 | Same |

Anonymous roster search remains denied. Direct authenticated PostgREST search used the same RPC as the UI.

---

## 9. Signed-URL limiter analysis

Owner preview path:

- `mintBgmiOwnershipEvidenceSignedUrl` requires an active owner session, calls the app limiter for `signed_url`, loads the owner's case and evidence, then mints a 60-second URL.
- The action returns the URL to the owner UI. Source comments state the URL is not logged.

Reviewer path:

- `mintReviewerBgmiOwnershipEvidenceSignedUrl` requires Super Admin, rejects self-review, then mints with the service-role client after that gate.
- Reviewer minting does not call the owner `signed_url` limiter.

Storage boundary:

- Live policies allow authenticated SELECT/INSERT/DELETE only when the first folder equals `auth.uid()`.
- Live owner Storage sign of the owner's evidence object succeeded.
- Live unrelated organiser Storage sign of that object failed.
- Because owner SELECT is already granted, the owner can mint a signed URL through the Storage API without passing the application limiter.

Assessment:

This is a residual abuse-control gap, not a confidentiality bypass. An owner can already read their own private objects. The limiter reduces repeated app minting; it does not keep the owner from their own evidence. Unrelated accounts cannot sign those objects. Reviewers still need the Super Admin gate before service-role mint.

Recommendation: keep the current control documented. If signed-URL mint volume itself must be quota-bound at the storage boundary, a later approved change should mint only through a SECURITY DEFINER or server path that records `signed_url` and deny direct Storage sign. Do not change storage policies in this phase.

Reviewer live mint was not executed, because it would create a signed evidence URL. Owner app-action mint was not repeated after the Storage bypass was confirmed. Signed URLs were not printed.

---

## 10. Regression test results

| Check | Result |
|---|---|
| `npm run typecheck` | PASS |
| `npm test` | PASS — 162 files, 1378 tests |
| `npm run lint` | PASS — 0 errors, 66 pre-existing warnings |
| `npm run build` | PASS |

Integrity:

- P29.1 recovery routes remain in the production build: `/forgot-password`, `/reset-password`, `/auth/callback`.
- P29.2 roster filtering remains live.
- Player-only organiser isolation remains live at the RPC boundary.
- Organiser member data and Super Admin flag remain intact.
- Tournament moderation and organiser verification source flags were not changed.
- `ORGANIZER_WRITES_ENABLED=false`, `TOURNAMENT_WRITES_ENABLED=false`, `MODERATION_WRITES_ENABLED=false`, `TOURNAMENT_MODERATED_PUBLISHING_ENABLED=true`, `ORGANIZER_SELF_CREATE_ENABLED=true`, `WORKSPACE_WRITES_ENABLED=true`.

---

## 11. Local fixes and tests

No product code, migration, storage policy, or feature flag was changed.

Confirmed defects recorded, not fixed in this phase:

1. `add_team_roster_member` ambiguous `team_id` — later migration required.
2. Owner Storage sign can bypass the application signed-URL limiter — later optional storage/RPC boundary.

No regression test was added because no local correction was applied.

---

## 12. Production changes made

Expected: none that remain.

Temporary disposable fixtures were created for concurrency, organiser create, and roster listing, then removed. After cleanup:

- leftover `p2921-%` organisers: 0
- leftover `p2921-%` teams: 0
- leftover `p2921-` Auth users: 0

No real-user ownership case, evidence, organiser, membership, verification, or moderation state was altered. No migration, schema, storage policy, environment variable, or feature flag was changed.

---

## 13. Outstanding risks and untested cases

| Item | Class |
|---|---|
| Inactive-player live roster search | NOT TESTED — no inactive profile exists |
| Reviewer signed-URL mint | NOT TESTED — would create a live evidence URL |
| Owner app-action signed-URL mint | NOT TESTED after Storage bypass confirmation |
| Deployed-app create UX | NOT TESTED — production app was not deployed |
| `add_team_roster_member` live success | FAIL — ambiguous `team_id`; listing still works |
| Existing P28 player member-roster read | NOT TESTED — that account has no team; disposable fixtures were used instead |
| Captain add of a real player | Not executed |

Remaining documented limitations from P29.2 still stand: search still returns Auth UUID for authenticated roster add; captain add-by-UUID remains unilateral once the add RPC is repaired; P29.0 H1/H4 stay outside this phase.

---

## 14. Final verdict

**CONDITIONAL PASS**

P29.2 residual privacy and authorization checks that could be executed safely passed. Concurrent limiting held at the existing threshold and did not leak across users. Public discovery still omits Auth UUIDs. Member roster visibility still includes non-discoverable existing members. Player-only organiser create remains denied, including direct table insert. Local typecheck, 1,378 unit tests, lint, and production build passed.

Sign-off stays conditional because inactive live search, reviewer URL minting, production app deploy, and the separate roster-add RPC defect remain outstanding. Stop after this verification and report.
