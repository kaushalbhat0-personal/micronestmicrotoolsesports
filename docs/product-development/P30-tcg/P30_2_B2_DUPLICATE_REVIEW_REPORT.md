# P30.2-B2 — Duplicate Review Report

**Date:** 2026-12-15  
**HEAD:** `5dda71edcb52de61b4663d0bda74547cd4788afc`  
**CSV SHA-256:** `0A944840062AAE7A685B7548F972187FDDEB094AC83858180D7198E5CD5FAA9E`  
**Method:** Reproduced B1 import duplicate logic on isolated embedded-postgres (`scripts/p30-b2-duplicate-diagnose.mjs`) + offline IGN collision scan.  
**Actions taken:** **None** — no merge, link, delete, or publish.

---

## Summary

| B1 reported counter | Meaning after review |
|---|---|
| Dry-run `duplicate_warnings = 1` | One in-file normalized-IGN collision (Gill → GiLL) |
| Apply `duplicate_warnings = 2` | **Same collision counted twice** (in-file + DB-after-insert) |

**Distinct identity conflicts requiring manual review: 1 pair (2 draft rows).**  
B1’s “2 warnings” is a counter artifact, not two independent pairs.

Artifact: `docs/product-development/P30-tcg/.b2-duplicate-diagnose.json`

---

## Warning pair 1 — Gill vs GiLL

### Imported player reference (later row)

| Field | Value |
|---|---|
| Source `player_id` | `45` |
| IGN | `GiLL` |
| Normalized | `gill` |
| Real name | Gagandeep Singh |
| DOB | 2001-11-27 |
| Era | 2020-2025 |
| Status | Inactive |
| Team | Skylightz Gaming |
| Highlights | BGIS 2021 champion core (assaulter) |
| Card title | The First Champion |

### Existing / conflicting player reference (earlier row)

| Field | Value |
|---|---|
| Source `player_id` | `26` |
| IGN | `Gill` |
| Normalized | `gill` |
| Real name | Arshpreet Singh Gill |
| DOB | 2000-07-18 |
| Era | 2018-2024 |
| Status | Retired / Creator |
| Team | GodLike Esports (last) |
| History | TeamIND, Orange Rock, TeamXSpark, GodLike |
| Card title | The Vanguard |

### Matching field

- **Normalized display name / IGN** (`collectibles_normalize_display_name`)
- Exact equality: both → `gill` (case folding only; no fuzzy merge)

### Why the warning was triggered

1. **In-file:** While processing row `45` (`GiLL`), prior row `26` (`Gill`) already shared normalized name `gill` with a different `player_id`.  
2. **DB (apply only):** After row `26` was inserted as a draft with `source_player_id=26`, row `45` matched that active draft on normalized name → second increment.

No auto-merge occurred; both drafts remain.

### Same person?

**Assessment: likely distinct persons (homograph IGN after normalization).**

Evidence available:

- Different `player_id` values (`26` vs `45`)
- Different legal/real names (Arshpreet Singh Gill vs Gagandeep Singh)
- Different DOBs
- Different career eras, teams, and highlight narratives in the source CSV

Evidence missing for a definitive merge/link:

- Independent Liquipedia (or equivalent) identity confirmation per handle
- Explicit Super Admin identity decision
- Likeness / permission records (none auto-created)

### Disposition

**Retain both draft historical subjects.** Flag for Super Admin manual review before any future publication or identity linking. Do **not** treat as automatic duplicates of one athlete.

---

## Non-findings

| Candidate | Result |
|---|---|
| B1 fixture `MortaL Local` vs CSV `MortaL` | Normalized `mortal local` ≠ `mortal` — **no warning** |
| Other in-file normalized IGN collisions | **None** besides Gill/GiLL |
| Duplicate `player_id` values | **None** |

---

## Counter recommendation (non-blocking)

Future import RPC should increment `duplicate_warnings` once per conflicting imported row (or emit structured warning rows) so apply counters match distinct conflict pairs. Out of B2 merge scope; noted for a later hardening task.
