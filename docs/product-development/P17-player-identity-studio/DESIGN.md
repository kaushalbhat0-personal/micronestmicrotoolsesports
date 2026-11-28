# FRAGIX — Player Identity Studio (DESIGN.md)

> Implementation specification for redesigning `/settings/profile` into a
> player-first Identity Studio. Visual language only — **no new product
> capabilities, fields, verification rules, or privacy permissions**.

## Brand lock

| Token | Value |
|---|---|
| Product | FRAGIX |
| Tagline | Where Competition Connects |
| Category | Global Esports Network |
| Initial game | Battlegrounds Mobile India (BGMI) |
| Personality | Competitive, confident, bold, gaming-native |
| Design system | Competitive Arena (Direction A), dark studio surface |

## Design philosophy

Replace corporate SaaS “account settings” with a **player identity customisation** experience. Players are building competitive presence, not filing paperwork.

Preserve every existing field, action, and policy from the current Profile Settings page. Recompose layout, hierarchy, and interaction affordances only.

## Design reconciliation (implementation lock)

Stitch desktop truth-pass (`evidence/desktop-truth.png`) drifted toward a **light** chrome in places, while mobile truth-pass and the component-states board are dark Competitive Arena. **Implementation locks both viewports to dark arena** (`arena-950` / `arena-900` / steel-white / crimson ≤5%). Light desktop Stitch chrome is treated as a generation inconsistency, not a product theme. Share-card preview matches Share Kit dark canvas (P16), never a paper-white mock card.

## Color tokens (dark Identity Studio)

Map to existing `globals.css` Competitive Arena tokens. Studio uses the arena surface family as the page chrome.

| Token | Hex | Role |
|---|---|---|
| `arena-950` | `#0A0E14` | Page background |
| `arena-900` | `#11161F` | Primary panels / sticky preview |
| `arena-800` | `#1C2534` | Elevated modules, chip idle |
| `arena-line` | `rgba(255,255,255,0.14)` | 1px borders, dividers |
| `paper` | `#FFFFFF` | Primary text on dark (steel-white) |
| `steel-100` | `#F1F5F9` | Secondary text |
| `slate-light` | `#94A3B8` | Muted labels, helper copy |
| `accent-600` | `#C8102E` | Primary CTA fill, focus underline, status keyline (≤5% area) |
| `accent-700` | `#9B0014` | CTA hover / pressed |
| `accent-300` | `#FF8A96` | Accent text on dark (WCAG AA) |
| `success` | `#34D399` | Approved / saved confirmation text |
| `warning` | `#FBBF24` | Pending / incomplete informational (not alarm) |
| `danger` | `#F87171` | Destructive / rejected text on dark |

**Contrast rules (must keep):**

- Body text on arena: paper / steel-100 (≥4.5:1).
- Never put raw `accent-600` text on arena (fails AA). Use `accent-300` for accent copy on dark.
- Crimson is decorative keylines + filled CTAs; keep red ≤5% of viewport.

## Typography

| Role | Face | Treatment |
|---|---|---|
| Display / section titles | Oswald (`font-display`) | Condensed, uppercase, tight tracking |
| Body / fields | Geist (`font-sans`) | 14–16px, line-height 1.5 |
| Labels | Geist | 11–12px uppercase, tracking 0.08em, slate-light |
| Mono (Player ID) | system mono | Private ID only — never on share card |

### Type scale (studio)

| Token | Size / weight |
|---|---|
| `display-lg` | 40–48px / 700 Oswald uppercase — “YOUR PLAYER IDENTITY” |
| `display-md` | 24–28px / 700 Oswald — module titles |
| `title-sm` | 18px / 600 Oswald — card / preview titles |
| `body` | 14–16px / 400 Geist |
| `label` | 11–12px / 500 Geist uppercase |
| `meta` | 12px / 400 Geist slate-light |

## Geometry & elevation

- Controlled radius: **4px** modules (`ROUND_FOUR`); chips **4px**; primary avatar preview **8px** rounded-square (matches share-kit portrait).
- Borders: 1px `arena-line`. No multi-layer shadows, no neon glow, no glassmorphism.
- Atmosphere: subtle radial charcoal wash behind header + preview only (no rainbow gradients).

## Screen architecture (maps 1:1 to existing sections)

### 1. Identity header
**Source:** page title + `CompletenessSection` + save feedback.

- Heading: `YOUR PLAYER IDENTITY`
- Supporting: `Build your identity. Make your presence known.`
- Prominent avatar (96–128px), display name, `@handle`
- Completeness meter (not a trust badge): Complete / Incomplete + missing checklist
- Save state chip: Idle · Saving… · Saved · Error (role=status)

### 2. Live player-card preview
**Source:** public share projection fields only (`PlayerShareInput` / Share Kit).

Show: avatar, display name, handle, game (BGMI), IGN, primary role, region, FRAGIX mark.

Desktop: sticky right rail. Mobile: collapsible top preview under header.

Conceptual live update as editors change — client state only; no new APIs.

**Forbidden on card:** BGMI Player ID, evidence, email, consent flags, verification private fields.

### 3. Personal identity
**Source:** `ProfileDetailsSection` + `AvatarSection`.

Fields: display name, short bio, country/region (ISO alpha-2), avatar upload/change/remove.

Avatar: large visual dropzone + preview + Upload / Remove. Max size copy from `AVATAR_MAX_BYTES`.

Handle is **not** editable here — lives in Account controls (existing Option A cooldown).

### 4. Game identity (BGMI module)
**Source:** `GameDetailsSection` (+ link to private Player ID section).

Fields: IGN, primary role, region, play modes, availability.

- Roles / regions: selectable chip cards (same vocab: IGL, Assaulter, Support, Scout; india…online).
- Play modes / availability: multi-select chips (not checkbox walls).
- Secondary role: **not in schema today** — do not invent. If UI shows a secondary slot, mark Disabled / Planned and do not submit.
- Private BGMI Player ID remains a nested progressive-disclosure panel (`BgmiPlayerIdSection`).

### 5. Player discovery
**Source:** `DiscoverabilitySection` + `GameVisibilitySection`.

Policy copy (must preserve meaning):

- Sharing profile URL + PNG card works without ownership verification.
- Public player discovery requires complete profile + explicit consent + approved BGMI ownership with matching Player ID.
- Consent is never erased when review is missing.

UI: calm opt-in panel with eligibility status (Consent / Completeness / Ownership) — informational, not warning chrome when incomplete.

Per-game Show/Hide under progressive disclosure “Game visibility”.

### 6. BGMI ownership (trust)
**Source:** `BgmiOwnershipVerificationSection`.

States: Not submitted · Draft · Pending review · Approved · Rejected · ID mismatch · Withdrawn.

Explain: verification is private; evidence never appears on public card / directory / Share Kit.

### 7. Account controls (bottom)
**Source:** `HandleSection` + `DangerZoneSection`.

Visually separated: muted divider, then handle change, then destructive delete zone.

## Layout

### Desktop (≥1024px)
Two-column: editor stack (≈60%) + sticky live preview (≈40%). Max width ~1200px. Sticky primary Save / section saves remain per-form (existing actions) — sticky footer “Save” is optional visual cue that scrolls to dirty section; do not invent a single mega-form API.

### Mobile (≤640px)
Single column. Preview collapses under header. Section nav chips (Identity / Game / Discovery / Trust / Account) jump-scroll. Touch targets ≥44px.

## Interaction states (components)

| Component | States |
|---|---|
| Primary button | default / hover / focus-visible / pressed / disabled / loading |
| Chip (single) | idle / selected / focus / disabled |
| Chip (multi) | idle / selected / focus |
| Text field | idle / focus / error / disabled |
| Avatar dropzone | empty / filled / uploading / error |
| Completeness | incomplete / complete |
| Ownership badge | not-submitted / draft / pending / approved / rejected / mismatch |
| Discovery eligibility | three boolean pills: Profile · Consent · Ownership |
| Save toast | success / error (aria-live polite / assertive) |

Focus: 2px paper outline + 2px accent bottom keyline. Never remove rings.

## Accessibility

- WCAG AA contrast on all text.
- Visible labels (no placeholder-only).
- Keyboard: Tab order header → preview → modules → account.
- Escape closes dialogs only (existing patterns).
- `prefers-reduced-motion`: disable non-essential transitions.
- Status text not color-only.

## Product constraints (non-negotiable)

Do **not** invent:

- New profile DB fields
- Secondary role persistence
- New verification / privacy rules
- New ownership workflows
- Player statistics on this screen
- Fake trust badges that imply official BGMI endorsement

## Implementation mapping

| Studio module | Existing code |
|---|---|
| Page shell | `src/app/settings/profile/page.tsx` |
| Completeness | `_components/completeness-section.tsx` |
| Personal | `profile-details-section.tsx`, `avatar-section.tsx` |
| Game | `game-details-section.tsx`, `bgmi-player-id-section.tsx` |
| Discovery | `discoverability-section.tsx`, `game-visibility-section.tsx` |
| Ownership | `bgmi-ownership-verification-section.tsx` |
| Account | `handle-section.tsx`, `danger-zone-section.tsx` |
| Preview data | `features/player-profile/share/player-card-model.ts` |
| Tokens | `src/app/globals.css` `@theme` |

## Stitch project

- Title: FRAGIX — Player Identity Studio
- Project ID: `288037310388152669` (`projects/288037310388152669`)
- System: Competitive Arena — Identity Studio (dark) `assets/2097637075696646739`
- Screens (product-truth pass):
  - Desktop `f1ef40b870954ffda145d450e4d3adea` → `evidence/desktop-truth.png`
  - Mobile `1ca8701ab65f4f76906219d5c2f42194` → `evidence/mobile-truth.png`
  - Component states `d855b26e107a4fbb9ec158a468b69dbd` → `evidence/component-states.png`
- Open: https://stitch.withgoogle.com → project `288037310388152669`
- Audit residual placeholders before coding: `03-stitch-audit.md`
