# P22.2 — Test and release report

## Gates (pre-commit)

| Gate | Result |
|------|--------|
| `npm run typecheck` | Pass |
| `npm run lint` | Pass (0 errors; pre-existing docs script warnings only) |
| `npm test` (unit, no integration) | Pass — 123 files, 1147 tests |
| `npm run build` | Pass (Next.js 16.4.6) |
| Playwright `e2e/home.spec.ts` | Pass against fresh production server `:3032` (3/3). Default `:3000` was a stale unrelated server and must not be reused for this gate. |

## Starting state

- Branch: `main`
- Prior HEAD: `d4e5cf9` (`feat(home): add interactive FRAGIX player showcase carousel`)
- Unrelated dirty/untracked P14–P21 artifacts preserved (not staged)

## Copy contracts verified

- Homepage sample carousel: SAMPLE badge, single “Sample profile” disclosure, no “Illustrative specimen” / “Demo only”
- Tournament/editorial example labels + polished tournament empty state
- About availability tiers unchanged in meaning (Live now / Directory live / Planned; no “Coming soon” on About)
- Campaign example card disclosure retained

## Release

Filled after commit/push/deploy:

- Commit SHA:
- Message: `refine(content): polish FRAGIX production copy`
- Push parity:
- Vercel deployment ID / status / SHA:
- Production smoke:
