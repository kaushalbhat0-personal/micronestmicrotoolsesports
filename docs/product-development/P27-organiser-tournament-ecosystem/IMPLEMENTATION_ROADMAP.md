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

### P27.1 — Organiser self-serve enablement — **CONDITIONAL PASS (DB applied; auth smoke blocked)**

**Goal:** Authenticated users create an organiser and become owner; membership-scoped workspace foundation.  

**Done:**

- SECURITY DEFINER `create_own_organizer` implemented and **applied** on `knniommcyyhbyiwljisk` (`20261129100001`).  
- Live grants/RLS/negative unauth RPC verified.  
- Narrow `ORGANIZER_SELF_CREATE_ENABLED = true`; `ORGANIZER_WRITES_ENABLED` remains `false`.  
- Onboarding create form + workspace foundation in local code.  
- Analytics `organiser_creation_completed` allowlisted in DB + TS.  

**Still required for full PASS:** deploy P27.1 UI + authenticated create smoke / Playwright with an existing authorized test identity (do not create new prod users).  

**Explicitly NOT in P27.1 exit:** tournament draft persistence (deferred to P27.2+). See `P27.1-IMPLEMENTATION_REPORT.md` §15.

### P27.2 — Native tournament publication contract

- Add `registration_method`, opens_at, capacity, roster bounds.  
- Stop requiring external URL for new drafts.  
- Public page CTA copy pivot (native).  
- Align TypeScript lifecycle vocabulary with DB.  
- Decide moderation path for publish (keep moderator gate vs trusted-organiser auto-publish — **approval required**).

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
