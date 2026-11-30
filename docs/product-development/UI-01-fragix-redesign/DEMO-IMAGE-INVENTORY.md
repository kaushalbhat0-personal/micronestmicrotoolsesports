# FRAGIX — Demo / placeholder image inventory

Audit date: 2026-12-01  
Scope: homepage spotlight, player/team/tournament surfaces, marketing showcases.  
Policy: preserve existing images until approved replacements; do not invent real player identities.

| Page / component | Current image source | Kind | Notes / recommendation |
|---|---|---|---|
| Homepage hero brand mark (`FragixLogo` in `arena-hero.tsx`) | `/assets/Logo/fragix-logo.png` (identical bytes to `Fragix Logo.png`) | Official brand asset | Keep. Do not recolour. |
| Site header / footer brand mark | Same as above via `FragixLogo` | Official brand asset | Keep. |
| Homepage player spotlight (`VerifiedPlayerSpotlightView` / `HomePlayerSpotlight`) | Registry `avatar_url` via `searchDirectory` (C1A ownership gate), else branded initials | User-provided (approved path) or fallback | Fictional demos removed. Empty state: “Be the first player featured on FRAGIX.” |
| Archived demo webps (unused by homepage) | `/assets/demo-players/*.webp` | Fictional archive | Not rendered on homepage. Keep offline until explicitly retired. |
| Source PNGs (unused at runtime) | `public/assets/demo assets/homepage demos/*.png` | Fictional source masters | Not referenced by UI. Keep offline; do not wire without review. |
| Player directory cards (`PlayerAvatar`) | Supabase Storage public avatar URL when `avatar_path` set; else initials fallback | User-provided or generated fallback | No fictional stock. Keep. |
| Player profile sections | Same avatar URL / initials | User-provided or fallback | Keep. |
| Team directory / team profiles (`TeamAvatar`) | Initial-letter mark only — no image asset | Placeholder glyph (honest) | Keep until a real team logo field ships. |
| Tournament cards / detail (`GameIdentityPanel` + copy) | No photo/stock art — game identity panel + typography | Non-photographic UI | Keep. Do not invent event photography. |
| Homepage tournament showcase | Live published tournament cards only; empty state when none | User/organiser data or empty | Keep. |
| Editorial guides band | Text-only “Example resource” cards — no images | Fictional copy examples (explicitly labelled) | Keep labels; no imagery to replace. |
| News / tools / about marketing | No demo portrait imagery found in current surfaces | N/A | No action. |
| Share Kit specimen / campaign canvases | Programmatic canvas colours + optional user data | Tool output / branding | Out of homepage scope; do not treat as directory players. |

## Misleading-presentation check

- Spotlight already uses `FICTIONAL` badge, “Fictional showcase profile”, and “not real FRAGIX members” copy.
- No removal required for honesty in this pass.
- Do not download random replacements or overwrite assets without approval.
