# QA Report — P27.0 Architecture Audit

## 1. Inspection methods

| Method | Used |
|---|---|
| Git HEAD / branch / status | Yes |
| Code search (routes, features, migrations) | Yes |
| Read domain/writer/reader/actions/UI | Yes |
| Read P22–P26.1 docs (relevant) | Yes |
| Linked Supabase read-only SQL | Yes (`npx supabase db query --linked`, `migration list --linked`, `projects list`) |
| Browser E2E of organiser flows | No (not required for audit-only architecture) |
| Mutations / migrations / commits | **Not performed** (stop condition) |

## 2. Commands / queries executed (representative)

```text
git rev-parse HEAD
git branch --show-current
git status --short
git log -5 --oneline
npx supabase projects list
npx supabase migration list --linked
npx supabase db query --linked "…organizers/tournaments tables…"
npx supabase db query --linked "…tournaments columns…"
npx supabase db query --linked "…counts…"
npx supabase db query --linked "…related RPCs…"
npx supabase db query --linked "…games…"
npx supabase db query --linked "…pg_policies…"
npx supabase db query --linked "…team_members / player_game_profiles columns…"
npx supabase db query --linked "…schema_migrations versions…"
npx supabase db query --linked "…provision_organizer definition…"
```

Project ref confirmed: **`knniommcyyhbyiwljisk`**. Sibling LMS project not accessed.

## 3. What was verified

- HEAD matches expected baseline `b2acba3`.  
- Organiser + tournament tables exist remotely; **0** rows each.  
- No registration/participant/application tables.  
- Public tournament/organiser RPCs exist.  
- App write switches `ORGANIZER_WRITES_ENABLED` and `TOURNAMENT_WRITES_ENABLED` are `false`.  
- External registration is the only implemented registration method.  
- Team captain/owner helpers exist and exclude co-captain admin rights.  
- P26 taxonomy includes organiser/tournament page events but not native registration funnel events.  
- Tools are stateless browser utilities without tournament record linkage.  
- Dirty unrelated worktree files were preserved (not staged/committed).

## 4. What was not tested

- Live UI click-through of workspace forms in a browser.  
- Moderator publish path with real decision rows.  
- Performance of proposed registration RPCs (not implemented).  
- WhatsApp client behaviour (design only).  
- Production CDN/OG crawler behaviour.  
- Load/concurrency of capacity locks (design only).

## 5. Known limitations

- Some migration file headers still say “LOCAL PROPOSAL ONLY”; remote `schema_migrations` shows they **are** applied — remote truth used.  
- Domain TypeScript lifecycle enum lags DB; noted as drift risk.  
- Parallel research agents were used; all verdicts cross-checked against primary evidence in this folder.  
- Audit documentation is the only intentional worktree addition for P27.0.

## 6. Stop condition compliance

| Forbidden action | Status |
|---|---|
| Modify application source | Not done |
| Create/apply migrations | Not done |
| Modify production data | Not done |
| Change RLS/RPCs | Not done |
| Create test users / demo registrations | Not done |
| Commit / push / deploy | Not done |

## 7. Documentation deliverables written

All under `docs/product-development/P27-organiser-tournament-ecosystem/`:

1. README.md  
2. EXISTING_CAPABILITY_AUDIT.md  
3. TOURNAMENT_DOMAIN_AUDIT.md  
4. REGISTRATION_ARCHITECTURE.md  
5. ORGANISER_DASHBOARD_SPEC.md  
6. PLAYER_TEAM_INTEGRATION.md  
7. TOOLS_INTEGRATION.md  
8. ANALYTICS_INSTRUMENTATION.md  
9. SECURITY_AND_RLS_AUDIT.md  
10. IMPLEMENTATION_ROADMAP.md  
11. QA_REPORT.md  

## 8. Follow-up reconciliation (subagent outputs)

Two parallel read-only research passes completed after the primary audit:

- [Organiser/tournament code audit](459aa2c9-f57a-4b9b-8381-3cdbcf2c9628) — agreed on gated writes, orphaned create-organiser UI wiring, and external-registration posture. **Corrected:** that pass inferred P9/P13 as unapplied from migration headers without a DB probe; linked inspection already proved tables/RPCs/`provision_organizer` exist remotely (0 rows). Do not treat header comments as remote truth.
- [Registration/identity/tools/analytics audit](092ab93b-3cbd-4171-bd19-321b3fd17ad3) — reinforced native registration absence; added instrumentation gaps folded into `ANALYTICS_INSTRUMENTATION.md` / `EXISTING_CAPABILITY_AUDIT.md` (`tool_completed` prize-pool-only; `analytics_consent_declined` allowlisted but not emitted; teams `WORKSPACE_WRITES_ENABLED = true` contrast).
