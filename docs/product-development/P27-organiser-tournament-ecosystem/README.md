# P27.0 — Organiser, Tournament & Native Registration Architecture Audit

**Milestone:** Audit and design only (no implementation)  
**Date:** 2026-11-29  
**Baseline:** `main` @ `b2acba32d155ec2ba4ec68dc4b2c4def7a171f8f`  
**Primary Supabase:** `knniommcyyhbyiwljisk` (confirmed linked)  
**Production URL:** `https://micronestmicrotoolsesports.vercel.app`

## Executive summary

FRAGIX already has a **competition-discovery foundation**: organiser registry, tournament listings, public masked RPCs, organiser workspace UI, moderation lifecycle hooks, player/team identity, and P26 analytics. It does **not** yet have a **FRAGIX-native registration ecosystem**.

Current registration is explicitly **external handoff** (`registration_url` → organiser site/forms). Application write switches for organisers/tournaments remain **OFF**. Production has **0 organisers** and **0 tournaments**. There are **no** registration / participant / application tables.

P27 must therefore treat native registration as a **new product subsystem**, not an unlock of an unfinished feature — while reusing the existing organiser/tournament identity, public slug routes, team captain permissions, and analytics consent model.

## Overall readiness verdict

| Area | Verdict |
|---|---|
| Organiser discovery + workspace shell | **CONDITIONAL PASS** (schema + UI + readers exist; self-serve writes gated) |
| Tournament public directory/detail | **CONDITIONAL PASS** (RPC + routes exist; empty production; external registration UX) |
| Organiser self-serve create/publish | **P27.1 CONDITIONAL PASS** (self-create implemented in code; migration apply pending; tournament writes still OFF) |
| Native individual registration | **NOT IMPLEMENTED** |
| Native team registration | **NOT IMPLEMENTED** |
| Organiser registration operations dashboard | **NOT IMPLEMENTED** |
| P26 analytics foundation | **PASS** (consent + allowlist + endpoint; tournament funnel events need extension) |
| Overall P27.0 readiness to design P27.1 | **CONDITIONAL PASS** |

**CONDITIONAL PASS** means: architecture baseline is solid enough to design and sequence P27.1+, but shipping organiser operations + native registration requires explicit product/security approvals and new schema.

## Locked product direction (from brief)

1. Organiser creates tournament on FRAGIX.  
2. FRAGIX generates shareable public URL.  
3. Organiser distributes URL (WhatsApp/Discord/social) — distribution only.  
4. Player/team registers **only** through FRAGIX after auth/profile.  
5. Organiser reviews registrations in FRAGIX workspace.  
6. No WhatsApp/Google Forms/spreadsheet primary registration.  
7. Registrations must bind to persistent FRAGIX player/team identities.

This conflicts with the **current implemented** external-registration model and must be resolved as an approved product pivot (see `REGISTRATION_ARCHITECTURE.md` and `IMPLEMENTATION_ROADMAP.md`).

## Scope of this milestone

**In scope:** evidence-based capability audit, domain/gap analysis, recommended registration model, dashboard IA, security matrix, analytics taxonomy proposal, tools integration design, P27.1+ roadmap.

**Out of scope / not done:** source changes, migrations, RLS/RPC changes, DB mutations, demos, commits, pushes, deploys, visual mockups.

## Status after P27.1

Implementation report: `P27.1-IMPLEMENTATION_REPORT.md`.  
Approved decisions preserved. Tournament create/publish and native registration remain out of scope until later milestones.

## Status — P27.2

- Audit: `P27.2-MODERATED-PUBLISHING-AUDIT.md` (**READY TO IMPLEMENT**).  
- Implementation: `P27.2-IMPLEMENTATION-REPORT.md` — Phase A committed (`fcfc995`); migration **not applied**.  
- Lifecycle compatibility: `P27.2-A.1-LIFECYCLE-COMPATIBILITY-AUDIT.md` — **no blocking trigger repair** (P13 already replaced P9 blocklist).

## Deliverables

| File | Purpose |
|---|---|
| `P27.2-IMPLEMENTATION-REPORT.md` | Phase-by-phase implementation + activation/rollback |
| `P27.2-MODERATED-PUBLISHING-AUDIT.md` | P27.2 moderated publish architecture, security, UI, flags, rollback |
| `P27.1-IMPLEMENTATION_REPORT.md` | P27.1 implementation, security, tests, migration requirements |
| `EXISTING_CAPABILITY_AUDIT.md` | Organiser/tournament capability matrix with evidence |
| `TOURNAMENT_DOMAIN_AUDIT.md` | Schema, lifecycle, gaps |
| `REGISTRATION_ARCHITECTURE.md` | Target native registration design + trade-offs |
| `ORGANISER_DASHBOARD_SPEC.md` | Route map + screen hierarchy |
| `PLAYER_TEAM_INTEGRATION.md` | Identity/privacy/roster boundaries |
| `TOOLS_INTEGRATION.md` | Tool ↔ tournament connection design |
| `ANALYTICS_INSTRUMENTATION.md` | P26-compatible funnel events |
| `SECURITY_AND_RLS_AUDIT.md` | AuthZ matrix + threats |
| `IMPLEMENTATION_ROADMAP.md` | P27.1+ sequencing |
| `QA_REPORT.md` | Inspection methods and limits |

## Limitations

- Dirty worktree preserved (unrelated P15–P21 evidence/docs); not part of this audit.  
- Runtime browser smoke of organiser flows was not required for architecture audit; claims rely on code + linked DB read-only inspection.  
- `legacy/` inspected only as non-runtime reference; never treated as product truth.  
- Subagent exploration used as parallel research aid; all verdicts below are backed by primary file/DB evidence cited in sibling docs.
