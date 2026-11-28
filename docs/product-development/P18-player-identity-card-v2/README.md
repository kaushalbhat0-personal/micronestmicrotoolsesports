# P18 — Player Identity Card V2 (Google Stitch)

Design exploration only — no Share Kit code changes in this package.

## Objective

Redesign the 1080×1080 FRAGIX player identity PNG from a stacked profile export into a collectible esports identity card.

## Stitch

| Item | Value |
|---|---|
| Project | `12216102534568566342` — FRAGIX P18 — Player Identity Card V2 |
| Design system | `assets/7819971845070705485` |
| Workflow | HTTPS MCP (`stitch.googleapis.com/mcp`) via `stitch/*.mjs` |

## Deliverables

| Doc / asset | Purpose |
|---|---|
| `01-directions.md` | A / B / C rationales |
| `02-recommendation.md` | Final direction (**C Minimal Signature**) |
| `03-component-spec.md` | Reusable Share Kit component spec |
| `evidence/stitch-*-privacy.png` | Privacy-locked Stitch screenshots |
| `stitch/truth-*.html` | Exact 1080 controlled truth comps |
| `stitch/a|b|c-privacy.html` | Stitch HTML exports |

## Product constraints preserved

- No BGMI Player ID, ownership evidence, invented verification, ranks, stats, or tournament logos.
- Sharing does not require ownership review.
- Public projection boundary unchanged (`PlayerShareInput` allowlist).

## Implementation (C+)

Implemented — see `04-implementation-report.md`.

- Canvas: `src/lib/share-kit/render-player.ts` (player tone only).
- Studio preview: `live-card-preview.tsx`.
- PNG evidence: `evidence/impl/png/`.
- Not committed / pushed / deployed.
