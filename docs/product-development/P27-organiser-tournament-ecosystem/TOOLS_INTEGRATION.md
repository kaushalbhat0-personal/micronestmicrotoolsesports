# Connected FRAGIX Tools Integration

## 1. Current tools (verified)

Catalogue: `src/features/tools/catalog.ts` — static code registry, no DB entitlements for these public tools.

| Tool | Slug | Statefulness | Persist | Permissions |
|---|---|---|---|---|
| Prize Pool Splitter | `prize-pool-splitter` | Stateless browser calculator | No save | Public/available |
| Roster & Slot Builder | `roster-slot-builder` | Stateless browser planner | No save; hand-entered names | Public/available; BGMI-oriented |
| Tie-Break & Qualification Simulator | `tiebreak-qualifier` | Stateless browser simulator | No save; hand-entered scores | Public/available |

Share Kit card helpers exist for prize/roster/tiebreak exports (`src/features/tools/share/*`) — session/export oriented, not tournament-record linked.

**Confirmed non-claims:** no match-result store, no payment/escrow, no automated scoring, no official standings persistence.

## 2. Integration opportunities (design only)

### Prize Pool Splitter ↔ tournaments

| Direction | Proposal |
|---|---|
| Input | Prefill total from `tournaments.prize_pool_minor` + `currency` when organiser opens tool from tournament ops hub |
| Output | Copy/share announcement text; optional future save as `tournament_prize_plan` JSON **without** payment processing |
| Permission | Organiser members of that tournament only for prefill/save |
| Dependency | Tournament write/read paths enabled; native registration not required |

### Roster & Slot Builder ↔ registrations

| Direction | Proposal |
|---|---|
| Input | Import approved team registration snapshots (handles/IGNs/roles) into planner slots |
| Output | Planning aid only — never mutates registration snapshot unless explicit “amend roster” workflow exists |
| Permission | Organiser members; never expose other tournaments’ applicants |
| Dependency | Native team registrations + snapshots |

### Tie-Break Simulator ↔ matches

| Direction | Proposal |
|---|---|
| Near-term | Keep manual entry; optionally seed team names from approved registrations |
| Long-term | Import match results **only if** a verified match-result subsystem exists |
| Current | **No reliable match-result data exists** — do not claim integration beyond name seeding |

### Share Kit ↔ public tournament page

| Direction | Proposal |
|---|---|
| Share actions | Copy link + WhatsApp `https://wa.me/?text=` with official `/tournaments/[slug]` URL |
| Assets | Optional tournament card PNG (branded) using Share Kit patterns from player/tools cards |
| Constraint | Never embed registration forms in WhatsApp; never collect data off-platform |

## 3. Implementation dependencies

1. Enable organiser tournament persistence (write switch + membership bootstrap).  
2. Ship native registrations before roster import is meaningful.  
3. Keep tools engines pure (SOLID): adapters load tournament/registration DTOs into existing schemas.  
4. No new microservice; optional `src/features/tools/integrations/tournament-adapter.ts`.  
5. Analytics: reuse `tool_opened` / `tool_completed`; add tournament_id only if allowlisted and non-PII.

## 4. Safety

- Tools remain calculators/simulators unless a saved artifact table is explicitly approved.  
- Prefill must not bypass RLS (server load → DTO → client).  
- Do not auto-mark tool outputs as official results.
