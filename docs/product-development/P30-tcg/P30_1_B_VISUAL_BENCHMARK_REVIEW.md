# P30.1-B — Visual Benchmark Review & Product Sign-off

**Date:** 2026-12-14  
**Branch:** `feat/organiser-verification-discord`  
**HEAD (verified earlier in program):** `5dda71edcb52de61b4663d0bda74547cd4788afc`  
**Inputs:** `P30_1_A_TCG_ARCHITECTURE_AUDIT.md`, `P30_1_B_VISUAL_BENCHMARK_SPEC.md`  
**Mode:** Visual production + review only. **No** `src/` changes, migrations, Storage, feature flags, commit, push, or deploy.

All portraits and card subjects are **fictional mockups**.

---

## Verdict

**PASS — Visual benchmark approved for P30.1-C planning**

The master collectible system is signed off as the Standard Identity card at **750 × 1050 (5:7)**. Legacy, Special, Thumbnail, Share square, and Mobile collection variants share the same anatomy and pass the design review criteria below. Implementation remains **blocked** until separate explicit P30.1-C authorization.

---

## 1. Consent rule (adopted)

| Rule | Decision |
|---|---|
| Card participation | Separate from directory `is_discoverable` |
| Public card pages | Require **both** participation **and** discoverability |
| Owner preview | Allowed for opted-in players who are undiscoverable |
| Withdrawal | Hides public pages and disables future exports immediately |
| Prior downloads | Cannot be remotely recalled |

This matches the P30.1-A recommendation and is product policy for P30.1-C+.

---

## 2. Approved master card

| Field | Value |
|---|---|
| **Approved master** | Standard player identity card |
| Evidence | `evidence/p30.1-b/card-standard-750x1050.png` |
| Dimensions | **750 × 1050 px** |
| Aspect | **5:7** |
| Mock subject | Aarav Kole · `@aarav_kole` · BGMI · Entry fragger · India |
| Rarity treatment | Standard — matte arena field, silver bevel, saffron inner hairline |
| Verification | Green “Ownership reviewed” seal only (legitimate indicator) |
| Logo | Official `fragix-logo.png` embedded **without recolour** |

### Universal anatomy (locked)

1. Header: official logo + FRAGIX / FRAGIX TCG + navy edition chip  
2. Saffron hairline  
3. Portrait frame (hero) + identity stack (name → handle → game → role → region)  
4. Meta strip (activity level cosmetic · serial · seal)  
5. Footer collection labels  
6. Mockup caption band (benchmark-only; strip for production exports)

---

## 3. Approved variants

| Variant | File | Size | Notes |
|---|---|---|---|
| Standard identity (master) | `card-standard-750x1050.png` | 750×1050 | Account-bound baseline |
| Legacy legend | `card-legacy-750x1050.png` | 750×1050 | Heavier silver/navy; “Curated by FRAGIX”; no green ownership seal |
| Special edition | `card-special-750x1050.png` | 750×1050 | Saffron corner ticks; season label; transfer boundary copy only |
| Collection thumbnail | `card-thumbnail-300x420.png` | 300×420 | Name + game readable; rarity tick |
| Shareable PNG composition | `card-share-1080x1080.png` | 1080×1080 | Letterboxed master for social |
| Mobile collection | `collection-mobile-390.png` | ~390 wide | 2-col grid + honest empty slot |
| Board overview | `benchmark-board-overview.png` | full board | Review sheet |
| Fixture source | `benchmark-board.html` | — | Deterministic HTML artboard |

Fictional portraits (generated, not real persons):

- `mock-portrait-aarav.jpg`
- `mock-portrait-veda.jpg`
- `mock-portrait-ember.jpg`

---

## 4. Typography (locked for implementation)

| Role | Face | Treatment |
|---|---|---|
| Brand / display name | Oswald stack | Uppercase, tracked, white/silver |
| Handle | IBM Plex Mono (benchmark) / mono stack | `@handle`, muted silver |
| Labels | Geist / body stack | 10–11px tracked uppercase |
| Values | Geist / body stack | 18px semibold silver/white |
| Mock caption | Body | Saffron-tint uppercase disclaimer |

Server PNG in P30.1-C must pin redistributable font files equivalent to these stacks.

---

## 5. Design review checklist

| Criterion | Result | Notes |
|---|---|---|
| Premium collectible appearance | **Pass** | Arena graphite, silver bevel, restrained saffron |
| Small-size readability | **Pass** | Thumbnail keeps name + game |
| Portrait quality | **Pass** | Generated fictional portraits; cover crop eyes high |
| Typography hierarchy | **Pass** | Name dominates; meta secondary |
| Consistency across types | **Pass** | Shared anatomy; edition chip + rarity differ only |
| Rarity ≠ skill | **Pass** | “Activity level” labeled cosmetic; no MMR/rank language |
| Verification accuracy | **Pass** | Green only for ownership reviewed; legacy uses navy curated seal |
| Mobile collection | **Pass** | 2-col grid, empty slot honest, caption present |
| Social PNG composition | **Pass** | 1080 square letterbox of master |
| Official logo intact | **Pass** | Unrecoloured PNG |
| Fictional-only + caption | **Pass** | Caption on board, cards, mobile, share |
| No real IP / real players | **Pass** | — |

---

## 6. Asset requirements for P30.1-C (approved list)

Produce production assets only after P30.1-C authorization. Required set:

1. `tcg-frame-standard` (angular bevel + guides) — SVG/PNG  
2. `tcg-frame-rare` / `legend` edge variants  
3. `tcg-seal-ownership` (green)  
4. `tcg-seal-curated` (navy)  
5. Optional TCG wordmark lockup that does **not** recolour official logo art  
6. Licensed server fonts matching display/body/mono stacks  
7. No real-player portraits until curated legacy pipeline + rights evidence exist  

Benchmark HTML/CSS in `evidence/p30.1-b/` is the visual reference, not production source code.

---

## 7. Explicit non-goals (still out of scope)

- No `src/` implementation  
- No database / RLS / Storage / migrations  
- No real-player cards  
- No trading, marketplace, blockchain  
- No XP progression UI beyond the quiet “Activity level” label shown on mockups  
- No commit / push / deploy in this phase  

---

## 8. Product sign-off

| Item | Status |
|---|---|
| Visual direction | **Approved** |
| Master card | **Standard Identity 750×1050 5:7** |
| Variant set A–E + mobile | **Approved** |
| Consent visibility policy | **Adopted** (see §1) |
| P30.1-C implementation | **Not authorized** — requires separate explicit approval |

**Signed off (agent review against locked decisions):** 2026-12-14  
**Human product confirmation:** treat this document as the benchmark package ready for stakeholder acceptance; P30.1-C still needs an explicit go order.

---

## 9. Stop boundary

Visual review and product sign-off for the benchmark are complete. Stop here. Do not start P30.1-C without a new authorized brief.
