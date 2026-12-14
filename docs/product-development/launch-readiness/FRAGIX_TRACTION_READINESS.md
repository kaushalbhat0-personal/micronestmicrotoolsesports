# FRAGIX Traction Readiness

**Date:** 2026-11-30  
**Question:** Can FRAGIX acquire its first real players and organisers with the product as it exists?

**Short answer:** **Yes for players and organiser identities**, after an honesty cleanup. **No for organisers seeking to publish tournaments today.**

---

## 1. Player acquisition readiness

| Capability | Ready? | Notes |
|---|---|---|
| Clear value proposition | **Mostly** | Home pathways exist; BGMI-first positioning confirmed in brand copy |
| Low-friction signup | **Yes** | Email signup + player intent → `/onboarding/profile` |
| Time-to-value (profile + card) | **Yes** | Onboarding + share kit + `/campaigns/bgmi-season` |
| Discoverability loop | **Partial** | Directory gated by completeness + discoverability + ownership eligibility; copy can overstate |
| Social proof / density | **Unknown** | Prod inventory not re-counted this audit — empty directory risk |
| Shareability | **Strong** | PNG card + public handle URL patterns |
| Retention hooks | **Weak** | No native tournament registration, no Discord, limited news |

**Player traction verdict:** Ready to invite early players **if** empty states are polished and discovery expectations are honest.

---

## 2. Organiser acquisition readiness

| Capability | Ready? | Notes |
|---|---|---|
| Organiser identity create | **Yes** | P27.1 PASS on production |
| Workspace access | **Yes** | Membership-scoped; multi-org selector verified |
| Publish tournament | **No** | Writes + moderation publish OFF |
| Share tournament on FRAGIX | **Only if listing already published** | External registration handoff works on public detail |
| Receive registrations | **External only** | Intentional interim |
| Marketing honesty | **Fail today** | “Host a tournament” CTA over-promises |

**Organiser traction verdict:** Ready to recruit organisers as **early workspace holders / waitlist for publish**, not as live hosts. Fix CTAs first or acquisition will create churn.

---

## 3. Shareability

| Asset | Status | Traction role |
|---|---|---|
| Player identity card (PNG) | Implemented | Primary viral loop |
| Player public URL | Implemented (discoverability-gated) | Profile share |
| Team public URL | Implemented | Secondary |
| Organiser public URL | Implemented | Secondary |
| Tournament public URL | Implemented for published rows | Acquisition if inventory exists |
| Campaign landing | `/campaigns/bgmi-season` | Top-of-funnel for cards |
| Sitemap breadth | Only `/` + `/about` | Limits organic SEO by design |
| Directory robots | Mostly `noindex` | Share/link-driven growth, not Google-first |

---

## 4. Conversion friction map

| Step | Friction | Severity |
|---|---|---|
| Signup email confirmation | Depends on Supabase Auth config (not re-audited) | Medium if confirmation lag |
| Player onboarding completeness | Required for discovery | Expected |
| BGMI ownership review for directory | Manual/admin capacity | **High** if unstaffed |
| Organiser create | Low (verified) | Low |
| Organiser → first published tournament | **Blocked by product** | Critical if marketed |
| Team create without player profile | Soft/hard gates in team flow | Medium |
| Team applications | Disabled | Dead-end if shown |
| News browse | Empty CMS | Credibility hit |
| Finding organiser workspace on mobile | Link missing in mobile signed-in nav | Medium |

---

## 5. Missing trust signals

**Present**

- Independent / not-KRAFTON disclaimers on marketing and campaign.  
- “FRAGIX does not run brackets / escrow” language in organiser areas.  
- External registration labelled as handoff.  
- Analytics first-party opt-in (P26).  
- Ownership-reviewed badge concept for players (when approved).

**Missing or weak for traction**

- Visible density (real players/teams/tournaments) — unverified count.  
- Working publish path for trusted organisers.  
- Community presence (Discord omitted deliberately).  
- Editorial proof (news empty).  
- Public support / contact path (not audited as a dedicated surface).  
- Transparent “what works today” launch notes on About or home.

---

## 6. Recommended traction strategy (product, not ads)

### Wave 1 — Players first (now, after L0 honesty cut)

1. Push campaign + signup → profile → share card.  
2. Staff BGMI ownership review enough for directory to feel alive.  
3. Keep tools as utility magnet.  
4. Do **not** lead with tournament hosting.

### Wave 2 — Organiser waitlist / identity (parallel)

1. Invite organisers to create workspaces.  
2. Explicit message: “Identity live; publishing next.”  
3. Collect demand for P27.2 publish enablement.

### Wave 3 — Publish enablement (after cleanup + moderation capacity)

1. Enable tournament draft + external URL + moderated publish.  
2. Then market “List your competition on FRAGIX.”

---

## 7. KPIs that matter for early traction

| KPI | Why |
|---|---|
| Signup → profile complete rate | Player funnel health |
| Share-card downloads / profile shares | Virality |
| Discoverable player count | Directory credibility |
| Organiser creates (P27.1) | Demand signal — **not** publish success |
| Tournament detail → external registration clicks | Participation intent (when listings exist) |
| Tool completions (consenting) | Utility engagement |
| Support/churn complaints about “can’t publish” | Honesty failure detector |

Avoid vanity KPIs tied to unfinished surfaces (news views, apply clicks, draft saves).

---

## 8. Go / No-go for acquisition channels

| Channel | Go? | Condition |
|---|---|---|
| Player card campaign / creators | **Go** | After empty-state + copy polish |
| BGMI community player invites | **Go** | Ownership review capacity |
| Organiser “host on FRAGIX” ads | **No-go** | Until publish path live |
| Organiser “claim workspace” invites | **Go** | With honest messaging |
| SEO content / news | **No-go** | Until CMS exists |
| Discord growth loops | **No-go** | Until community destination exists |

---

## 9. Bottom line

FRAGIX is **traction-ready as a competitive identity + discovery + tools network**, with organiser **identity** as a beachhead.

It is **not** traction-ready as a tournament hosting SaaS until cleanup L0 completes and a later milestone enables publish.

Do not spend the next sprint building more features. Spend it making the existing product tell the truth and feel finished.
