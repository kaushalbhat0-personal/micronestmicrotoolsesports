# 06 — Security and Regression (P14-D14)

## Access matrix (Preview)

| Actor / state | Observation |
|---|---|
| Anonymous | Public home / discover browse; Log in + Sign up; `/players` directory loads |
| Incomplete (signed up, no profile) | Forced to onboarding after signup; `/teams/new` soft-gated |
| Complete profile | Soft gate lifts; workspace reachable after login |
| External redirect | `?next=https://evil.example` rejected → safe default `/workspace/teams` |

## Authorization boundaries

- Soft `/teams/new` gate is **UI/access-policy only**. `create_team` / RLS / grants were **not** modified in D12–D14.
- No email-verification bypass was added to sensitive database operations in this milestone (acceptance exercised app routes only; RPC contracts unchanged).
- G1 player directory (`/players`) remains reachable anonymously.

## LMS isolation

Vercel env key inventory shows Esports Supabase keys; no LMS-named variables. Runtime cookie host ref is `knniommcyyhbyiwljisk`.

## Local quality gates (committed tree + acceptance docs only)

| Gate | Exit |
|---|---|
| `npm run typecheck` | 0 |
| `npm run lint` | 0 |
| `npm run build` | 0 |
| `npm test` (unit lane, 104 files / 1025 tests) | 0 |
| Preview Playwright acceptance (this run) | PASS |

Temporary `e2e/p14d14-preview.spec.ts` was removed after the run so typecheck stays clean.
Stale unrelated `e2e/home.spec.ts` CTA expectations were not part of this acceptance scope.
