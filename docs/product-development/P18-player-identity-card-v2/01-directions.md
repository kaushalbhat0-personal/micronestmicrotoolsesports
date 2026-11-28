# P18 — Three Directions

Stitch project: `12216102534568566342` (`FRAGIX P18 — Player Identity Card V2`)  
Design system: `assets/7819971845070705485` (Competitive Arena — Identity Card V2)

Sample layout data only: Kaushal G Bhat · `@kaushal1701` · BGMI · IGN `DaZzL3R.fTw` · Assaulter · India · Squad, Solo.

Privacy-locked Stitch screens (no invented verification / Player ID / fake stats):

| Direction | Evidence | Screen id (privacy lock) |
|---|---|---|
| A Competitive Hero | `evidence/stitch-a-privacy.png` | `be4a465726cc4f61ade9b553049950cb` |
| B Tactical Identity | `evidence/stitch-b-privacy.png` | `fdb1d7ba043b4586b75e24f8324b0bd7` |
| C Minimal Signature | `evidence/stitch-c-privacy.png` | `a9674960d03d45a5b7c94ba743d61801` |

Controlled exact-1080 truth comps (implementation-facing):

| Direction | HTML | PNG |
|---|---|---|
| A | `stitch/truth-a-competitive-hero.html` | `evidence/truth-a-competitive-hero.png` |
| B | `stitch/truth-b-tactical-identity.html` | `evidence/truth-b-tactical-identity.png` |
| C | `stitch/truth-c-minimal-signature.html` | `evidence/truth-c-minimal-signature.png` |

---

## A — Competitive Hero

**Intent.** Portrait-led, bold, aggressive collectible.

**Composition.** Large left avatar (~390px) with crimson L-brackets; Oswald display name as the strongest type mass on the right; handle + BGMI meta bar; four-up horizontal details band; dense footer.

**Typography & spacing.** Name ~78px Oswald uppercase, tight leading (~0.92). Labels 11–12px Geist uppercase / 0.14em tracking. Detail values ~24px Oswald. Safe margin 56px. Hero gap 40px.

**Avatar crop.** Tall rounded-square (8px). Soft charcoal vignette. Explicit “Illustrative portrait” caption. Crimson corner brackets. Avatar important but visually subordinate to the name.

**Hierarchy.** Name → Avatar → Details band → Brand chrome → Disclaimer.

**Footer.** FRAGIX + tagline left; profile URL chip right (`#FF8A96` on dark); full disclaimer ≥14px slate.

---

## B — Tactical Identity

**Intent.** Structured dossier / intel card — compact and information-rich.

**Composition.** Outer registration ticks + 32px tech grid. Header strip with FRAGIX mark + “FRAGIX PLAYER IDENTITY”. Hero row: 280px square avatar + name/handle/BGMI pills. Player details as a true **2×2** module with hairline cells (role cell gets a 3px crimson left keyline).

**Typography & spacing.** Name ~60px Oswald. Cell values ~28px. Even 14px gutters. Padding 48px. Dense but aligned — no résumé column stack.

**Avatar crop.** Perfect square, thin steel border, L-brackets, illustrative caption. No glow.

**Hierarchy.** Frame/brand → Name+avatar row → 2×2 intel → Footer dock.

**Footer.** Disclaimer above dock; brand left; URL right.

---

## C — Minimal Signature

**Intent.** Typography-led, premium, understated.

**Composition.** Generous negative space. Name stacked large (~96px). Thin crimson rule. Avatar as a **230px signature stamp** upper-right (never larger than the name mass). Info as a single four-column hairline row. Outer frame with corner brackets only.

**Typography & spacing.** Name dominates. Meta 18px. Info values ~22px. Padding 64px. One crimson accent rule + micro role square.

**Avatar crop.** Smaller rounded-square stamp with opposing crimson L-accents. Soft steel edge. Illustrative caption.

**Hierarchy.** Name → Quiet meta → Compact info → Avatar stamp → Footer.

**Footer.** Airy brand + URL + legible disclaimer.

---

## Shared constraints (all directions)

- Public fields only; omit empty fields at render time.
- Never show numeric BGMI Player ID, ownership evidence, invented verification, ranks, stats, tournament logos.
- Crimson ≤ ~5% of canvas (keylines / mark bar / URL text).
- Disclaimer verbatim when ownership is not reviewed.
