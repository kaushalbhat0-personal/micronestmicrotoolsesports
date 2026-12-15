# P30.6-A — Existing Architecture Audit

**Date:** 2026-12-16  
**Branch:** `feat/organiser-verification-discord`  
**Verified HEAD:** `d4aa43a28c9070514b7d107794b07010f7f709b1`  
**Production project:** `knniommcyyhbyiwljisk`  
**Verified production migration head:** `20261216000002`  
**Mutations this milestone:** none

---

## 1. Verdict

FRAGIX already has a **curation + publication foundation** for Collectibles (CMS faces, assets, signed delivery, public gallery wiring). It does **not** have a **user economy** (points, packs, inventory ownership). P30.6 must extend the CMS foundation — not fork a parallel card system.

---

## 2. Verified Collectibles stack (reuse)

| Layer | Confirmed artifacts | Notes |
| --- | --- | --- |
| Identity | `app_users`, `ensure_app_user`, Auth SSR | Economy user FK → `app_users.id` |
| Super Admin | `platform_admins`, `is_super_admin()`, `requireSuperAdmin` | Economy admin gate |
| Historical registry | `historical_players`, `collectible_subjects` | Canonical subjects |
| Claims | `historical_player_achievement_claims` | Achievement face source |
| Likeness | `likeness_permissions`, evidence under `private-verification` | Publication gate |
| CMS documents | `collectible_editions`, `collectible_player_faces`, `collectible_achievements`, `collectible_career_facts`, `collectible_display_assets` | **Canonical cards** |
| Kill switch | `collectibles_runtime.curated_writes_enabled` + app `flags.ts` | Pattern for economy runtime |
| Audit | `collectible_curation_audit`, `admin_audit_logs` | Pattern for economy audit |
| Storage | `collectibles-display` private; public SELECT **dropped** (`000002`) | App-gated signed URLs only |
| Delivery | `resolvePublicDisplayAssetDelivery`, `/api/collectibles/display-assets/[id]/delivery` | Gallery art |
| ViewModel | `CollectibleCardViewModel` + P30.4-B1 chrome | One schema for all surfaces |
| Gallery | `listPublishedGalleryFaces` | Empty until faces `published` |
| CMS UI | `/workspace/admin/collectibles` | Super Admin only |

### Publication reality (critical)

- Face RPCs **reject** `status = published` (`published disabled in P30.5-A2`).
- Gallery filters `status = published` → **0 faces** in production (verified counts).
- Historical player `published` is a **separate** lifecycle from face documents.
- **Product decision required before economy inventory references live gallery cards:** enable controlled face publication (future milestone), or allow inventory of `approved` faces that are not yet public (not recommended).

---

## 3. Adjacent systems (do not duplicate)

| System | Role | Economy relevance |
| --- | --- | --- |
| TCG identity (`tcg_*`, `20261214000003`) | Opt-in participation + cosmetic identity card | **Not** XP/wallet; may future-link subject↔card; do not treat as inventory |
| BGMI ownership cases | Verified game identity | Predicate for “verification” reward **if** approved |
| `player_profile_is_complete` | Derived completeness | Predicate for profile reward; **no** event ledger |
| Tournaments | Listing / moderation / external `registration_url` | **No** in-platform participation ledger → tournament rewards **blocked** until participation exists |
| Scrims | Copy/intent only | **Absent** as data → scrim rewards **blocked** |
| Team roster | Membership | Weak proxy for activity; not attendance |
| Analytics (`analytics_events` + idempotency) | Product analytics | Pattern for idempotent inserts; not a points ledger |
| Billing / Stripe / Razorpay | Marketplace tools | Exists for other tools — **do not** wire to packs in initial release |

---

## 4. Economy search result

**CONFIRMED ABSENT** in active migrations / `database.ts` collectibles surfaces:

- User points balances / ledgers  
- Reward rules / claims  
- Pack definitions / openings  
- Collectible user inventory / duplicates as ownership  
- Marketplace / trading  

Only unrelated `cron_run_ledger` exists (ops).

---

## 5. Trustworthy activity sources (reward readiness)

| Candidate activity | Authoritative source today? | Status |
| --- | --- | --- |
| Daily login | No login-claim table / session day ledger | **NOT READY** — must add server claim against Auth session + timezone policy |
| Account verification | BGMI ownership `approved` (and/or other verified states) | **PARTIAL** — use state transition, not client flag |
| Profile completion | `player_profile_is_complete` | **PARTIAL** — reward once when flips true (need claim uniqueness) |
| Tournament participation | No entrant table | **NOT READY** |
| Scrim participation | No scrim schema | **NOT READY** |
| TCG opt-in | `set_tcg_card_participation` | Optional milestone only — low value; risk of farming if high points |
| CMS curation | Admin-only | Never a user earn path |

**Rule:** Do not invent rewards for activities without a trustworthy server source.

---

## 6. Security patterns to copy

- `SECURITY DEFINER` + `SET search_path = ''` + schema-qualified names  
- `collectibles_assert_curated_writer` style assert helpers  
- Append-only audit (`collectible_curation_audit`, `admin_audit_logs` BEFORE UPDATE/DELETE reject)  
- Idempotent mint patterns (`mint_or_activate_standard_identity_card` advisory locks)  
- Analytics idempotency unique key  
- No service role in browser; server-only mint for signed URLs  

---

## 7. Gaps / risks for P30.7+

1. Face publication still disabled → inventory can reference CMS face IDs before public gallery shows them; product must decide visibility rules.  
2. No participation events → pack earn path must start with login + verification + profile only (or wait for participation schema).  
3. Dirty worktree / uncommitted P30.5 code — preserve; economy work should not require commit yet.  
4. Dual feature flags (app + DB) — economy should use **DB runtime kill switch** as source of truth.  

---

## 8. NOT VERIFIED

- Live row counts beyond prior P30.5.x evidence (except migration head list this session).  
- Whether every local migration `20261214000001`–`02` is required for economy (TCG draft headers historically noted — head list shows them **present on remote** through `000002`).  
- Org-level timezone policy document (tournaments have `timezone` columns; FRAGIX global “daily” TZ not locked in code).  
