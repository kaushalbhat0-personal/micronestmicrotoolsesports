# Implementation Roadmap — P27.1 onward

## 1. Dependency graph

```
Product approvals (native-only registration, write switches, Player ID visibility)
        │
        ▼
P27.1 Organiser self-serve enablement
        │
        ▼
P27.2 Tournament native config + public CTA pivot
        │
        ▼
P27.3 Registration schema + RLS/RPC
        │
        ├──► P27.4 Player individual registration UX
        ├──► P27.5 Team registration UX + snapshots
        └──► P27.6 Organiser registrations inbox + decisions
                │
                ▼
P27.7 Share actions + WhatsApp URL distribution
                │
                ▼
P27.8 Analytics taxonomy extension + Insights aggregates
                │
                ▼
P27.9 Tools adapters (prefill/import) — optional parallel after 27.3/27.6
```

## 2. Suggested milestones

### P27.1 — Organiser self-serve enablement — **PASS**

**Goal:** Authenticated users create an organiser and become owner; membership-scoped workspace foundation.  

**Done:**

- SECURITY DEFINER `create_own_organizer` implemented and **applied** on `knniommcyyhbyiwljisk` (`20261129100001`).  
- Production deploy `bc5239a` **READY**.  
- Authenticated UI create smoke + DB owner membership verified; MicroNest Services preserved; smoke fixture cleaned up.  
- Multi-organiser selector, foreign-UUID denial, tournament write gate, and responsive checks verified.  
- Narrow `ORGANIZER_SELF_CREATE_ENABLED = true`; `ORGANIZER_WRITES_ENABLED` remains `false`.  
- Analytics `organiser_creation_completed` allowlisted in DB + TS.  

**Explicitly NOT in P27.1 exit:** tournament draft persistence (deferred to P27.2+). See `P27.1-IMPLEMENTATION_REPORT.md` §15–§16.

### P27.2 — Moderated tournament publishing (external registration)

**Product lock (2026-11-30):** Super Admin moderated publish; keep external `registration_url`; reuse `draft` / `submitted` / `published` / `unpublished`; rejection = return to `draft` + `moderation_decisions` reason.

- **Phase A (local, awaiting apply approval):** DEFINER RPCs in `20261130120001_p27_2_moderated_tournament_rpcs.sql` — see `P27.2-IMPLEMENTATION-REPORT.md`. Write flags remain **false**.  
- Phase B–E: organiser UI, Super Admin queue, public verified badge wiring, honest CTAs.  
- **Deferred to P27.3+:** native `registration_method`, capacity, opens_at, roster bounds, deprecate external URL.

### P27.3 — Registration foundation (DB)

- Tables: registrations + member snapshots + events.  
- RLS + submit/decide/withdraw RPCs.  
- Capacity + duplicate constraints.  
- Integration tests with embedded postgres.

### P27.4 — Individual registration UX

- Auth redirect, eligibility gates, submit, confirmation.  
- Player “my registrations” minimal view.

### P27.5 — Team registration UX

- Captain/owner-only submit; roster snapshot; conflict checks.

### P27.6 — Organiser registrations ops

- Inbox, detail, approve/reject, audit.  
- Dashboard overview pending counts.

### P27.7 — Share distribution

- Copy link + WhatsApp prefilled official URL.  
- Optional OG/share card.  
- No off-platform forms.

### P27.8 — Analytics + Insights

- Taxonomy migration for funnel events.  
- Consent-safe aggregates for organiser insights.

### P27.9 — Tools connection (optional)

- Prefill prize pool; import approved rosters into roster tool; seed tiebreak names.

## 3. Decisions requiring explicit approval

1. **Deprecate external `registration_url` for new tournaments** (recommended).  
2. **Self-serve organiser creation** vs admin-only `provision_organizer`.  
3. **Publish authority:** keep moderator snapshot review vs allow owner publish for native events.  
4. **Whether organisers may view BGMI Player IDs** for approved competitions.  
5. **Withdrawal cutoff** after approval.  
6. **Waitlist in v1** (recommend no).  
7. **Auto-approve flag** (recommend off).  
8. **Editor role** may decide registrations? (recommend no).

## 4. Risks

| Risk | Impact | Mitigation |
|---|---|---|
| Shipping UI while write switches off | Fake product | Gate messaging + don’t claim live ops |
| Dual external+native CTAs | Confused players / security | Single CTA policy |
| Enabling writes without membership RPC | Orphan organisers | Provision RPC first |
| Capacity races | Overbooking | Transactional RPC |
| Privacy regressions on Player ID | Trust break | Default hide; explicit decision |
| Scope creep (payments, scoring, Discord) | Delay | Enforce non-goals |
| Lifecycle TS/DB drift | Authz bugs | Single shared const from DB vocab |

## 5. Non-goals (remain out of P27)

WhatsApp registration, Google Forms, payments, prize disbursement, automated scoring, live match tracking, Discord bot, chat/voice, bulk external import, unverified discovery, exposing verification evidence.

## 6. Sequencing principle

Prefer: **identity & authz → schema → player submit → organiser decide → share/analytics → tools**.  
Do not build Insights or tool imports before registrations exist.
