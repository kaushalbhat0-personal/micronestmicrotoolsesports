/** Shared layout data + three direction prompts for P18. */

export const PROJECT_ID = "12216102534568566342";

export const SHARED_CONSTRAINTS = `
CANVAS: Exact square 1080×1080 PNG-ready social card. Safe margins ≥48px. Designed for mobile feed viewing.

BRAND: FRAGIX — Where Competition Connects. Global Esports Network. BGMI first.
COLORS: Deep charcoal #0A0E14 background, steel-white text, restrained crimson #C8102E accents ≤5% of canvas (keylines / mark bar only). Accent text on dark use #FF8A96.
TYPE: Oswald condensed uppercase for display name and brand. Geist for labels/body/disclaimer.
GEOMETRY: Sharp, deliberate, minimal. Max 4–8px radius. Subtle charcoal atmosphere OK. NO neon, NO purple, NO glow bloom, NO glassmorphism, NO cyberpunk clutter, NO random gaming icons, NO fake stats/ranks/badges, NO tournament logos, NO verification chips.

CONTENT (layout exploration only — use exactly these values, invent nothing else):
- Display name: Kaushal G Bhat
- Handle: @kaushal1701
- Game: BGMI
- IGN: DaZzL3R.fTw
- Primary role: Assaulter
- Region: India
- Play modes: Squad, Solo
- Public URL: fragix.gg/players/kaushal1701

REQUIRED ZONES:
1) Brand header: FRAGIX mark + “FRAGIX PLAYER IDENTITY” label + subtle geometric/line treatment.
2) Player hero: prominent avatar + strongest display name + handle + BGMI. Avatar important but must not overpower the name.
3) Info grid: compact aligned modules for IGN / Primary role / Region / Play modes only (skip empty). Typography + dividers, not a long vertical résumé list.
4) Graphic identity: restrained geometric framing / crimson lines / controlled depth — collectible card feel.
5) Footer: FRAGIX + “Where Competition Connects” + public URL + disclaimer (legible):
   “FRAGIX player identity card. Sharing does not require ownership review. Not official BGMI endorsement.”

FORBIDDEN: numeric BGMI Player ID, ownership evidence, invented verification, invented stats/achievements.

AVATAR: Use a generic illustrative gaming portrait placeholder clearly framed as illustrative — do not imply it is this player's real photo. Soft charcoal/steel with subtle crimson edge. Rounded-square crop ~8px.

Must look like a collectible esports identity card — not a dashboard screenshot or résumé export.
`.trim();

export const DIRECTIONS = {
  A: {
    id: "A",
    file: "generate-a-competitive-hero.json",
    title: "A — Competitive Hero",
    prompt: `DIRECTION A — COMPETITIVE HERO (portrait-led, bold, aggressive).

${SHARED_CONSTRAINTS}

COMPOSITION:
- Dominant left/center portrait zone (~45–55% of card height) with geometric crimson corner brackets framing the avatar.
- Display name “KAUSHAL G BHAT” as largest Oswald type, stacked tightly beside or overlapping the lower third of the portrait — aggressive but readable.
- Handle @kaushal1701 and BGMI sit under the name as a tight steel meta row with a thin crimson separator.
- Info fields occupy a compact horizontal band or 2×2 module under the hero — not a tall left column. Use hairline dividers.
- Diagonal or angular charcoal plane behind portrait for competitive energy (subtle, no neon).
- Footer is a dense bar with crimson left keyline: FRAGIX mark, tagline, URL in accent-readable #FF8A96, disclaimer in small slate text.

Typography rationale target: name ~72–96px canvas; labels 11–12px uppercase tracking; values 20–24px; disclaimer ≥14px.
Avatar crop: tall rounded-square portrait, slight vignette into charcoal, crimson L-brackets.
Hierarchy: Name > Avatar > Info modules > Brand chrome > Disclaimer.
Output a single complete 1080×1080 dark collectible card.`,
  },
  B: {
    id: "B",
    file: "generate-b-tactical-identity.json",
    title: "B — Tactical Identity",
    prompt: `DIRECTION B — TACTICAL IDENTITY (structured grid, compact, information-rich).

${SHARED_CONSTRAINTS}

COMPOSITION:
- Precision tactical dossier aesthetic. Thin outer frame + inner content grid with 24–32px gutters.
- Top strip: FRAGIX mark left, “FRAGIX PLAYER IDENTITY” right-aligned with micro geometric ticks.
- Hero row: square avatar (left, ~280px) + right stack of display name (Oswald), handle, BGMI chip as outlined steel pill (not neon).
- Below: four equal info cells in a 2×2 tactical grid (IGN | ROLE / REGION | PLAY MODES) with hairline borders and uppercase slate labels.
- Subtle registration marks / corner crosses (print-dossier language) in low-opacity steel — restrained, not clutter.
- Footer docked: brand + tagline left; URL right; disclaimer full-width above footer in a single quiet line.

Typography: name ~56–64px; grid values ~22px; labels 11px uppercase. Even spacing, aligned columns.
Avatar crop: perfect square, thin steel border, no glow.
Hierarchy: Brand frame > Name+Avatar row > 2×2 intel grid > Footer.
Output a single complete 1080×1080 dark collectible card.`,
  },
  C: {
    id: "C",
    file: "generate-c-minimal-signature.json",
    title: "C — Minimal Signature",
    prompt: `DIRECTION C — MINIMAL SIGNATURE (typography-led, premium, understated).

${SHARED_CONSTRAINTS}

COMPOSITION:
- Generous negative space. Typography is the hero; avatar is a refined supporting signature (≈220–260px) top-right or upper-right.
- Large Oswald display name left-weighted, multi-line if needed, generous letterspacing control.
- Thin horizontal crimson rule under name (1–2px). Handle + BGMI as quiet steel meta.
- Info as a single compact inline row or two short columns with middots / thin vertical rules — no heavy boxes.
- Almost no decoration beyond one geometric accent (thin L-frame or corner mark) and the crimson rule.
- Footer airy but complete: FRAGIX wordmark, tagline, URL, and clearly legible disclaimer.

Typography: name ~80–104px; meta 18px; info values 18–20px; disclaimer ≥14px. Premium editorial esports feel.
Avatar crop: smaller rounded-square, soft steel edge, sits as a signature stamp — never larger than the name mass.
Hierarchy: Name > Quiet meta > Compact info > Avatar stamp > Footer.
Output a single complete 1080×1080 dark collectible card.`,
  },
};
