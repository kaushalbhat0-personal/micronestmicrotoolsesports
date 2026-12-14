# P29.1 — Complete Player Authentication Recovery

**Date:** 2026-12-07  
**Mode:** Local implementation and verification only. No commit, push, deploy, schema, RLS, flag, or production Auth dashboard change.  
**Repository:** `kaushalbhat0-personal/micronestmicrotoolsesports`  
**Branch:** `feat/organiser-verification-discord`  
**HEAD:** `d229155e351d983a22a9d75cbcb8627155d1e3aa`  
**Stack:** Next.js 16.4.6, React 19.3.1, TypeScript strict, Supabase SSR.

Personal identifiers, credentials, recovery tokens, authorization codes, and cookies are omitted. P28 test accounts were used only for login, portal isolation, logout, and the ordinary-session recovery block. Password updates used a disposable Auth fixture that was deleted after the run.

---

## 1. Existing flow diagnosis

P29.0 found that recovery stopped after the request.

| Step | Previous behavior | Where it stopped |
|---|---|---|
| Forgot-password page | `/forgot-password` rendered and called `resetPasswordForEmail` | Request UI existed |
| Recovery redirect | `redirectTo` was `/auth/callback?next=/settings/profile` | Successful recovery would have opened the identity studio, not a password form |
| Callback | `/auth/callback` exchanged `?code=` and redirected to an allowlisted `next` | PKCE exchange existed |
| Set new password | `/reset-password` and `/update-password` did not exist | Journey ended here |
| Password update | No `updateUser({ password })` UI or server action | Missing |

Confirmed source before this phase:

- `src/app/forgot-password/forgot-password-form.tsx`
- `src/app/auth/callback/route.ts`
- `src/lib/auth/redirect.ts` — `/reset-password` was not allowlisted
- `src/middleware.ts` / `src/lib/supabase/middleware.ts` — session refresh only
- Auth tests covered request-form labels, not the set-password journey

The working login, signup, logout, callback exchange, and portal landings were left in place.

---

## 2. Implementation summary

The recovery journey is now:

1. User opens `/forgot-password`.
2. User enters an email.
3. The browser client calls `resetPasswordForEmail` with `redirectTo` = `{origin}/auth/callback?next=/reset-password`.
4. Generic success copy is shown. The form is replaced by a check-email state.
5. The recovery link returns to `/auth/callback`.
6. The callback exchanges a PKCE `code`, or verifies a recovery `token_hash`.
7. On success, the callback sets a short-lived httpOnly recovery gate cookie bound to the authenticated user id and redirects to a clean `/reset-password` URL.
8. `/reset-password` shows the set-password form only when the recovery gate, `getUser()`, and session AMR agree.
9. The server action validates password and confirmation with Zod, requires the recovery gate again, and calls `supabase.auth.updateUser({ password })`.
10. On success the gate cookie is cleared, the recovery session is signed out, and the user sees a success state with player and organiser sign-in links.

Ordinary password sessions that open `/reset-password` see a signed-in explanation. They do not receive the recovery form.

Invalid, expired, reused, or interrupted recovery links fail closed to `/reset-password?error=link-expired` or the no-session reset page. Codes and token hashes are stripped from the destination URL.

No database schema, RLS, feature flag, portal, discovery, team, tournament, ownership, or moderation change was made.

---

## 3. Changed files

### Source

- `src/lib/auth/recovery.ts` — recovery contracts, callback URL builder, password schema, AMR helpers
- `src/lib/auth/recovery-session.ts` — server recovery-state resolver
- `src/lib/auth/callback.ts` — callback completion, recovery gate, secret stripping
- `src/lib/auth/redirect.ts` — allowlist `/reset-password`
- `src/app/auth/callback/route.ts` — thin route delegating to `completeAuthCallback`
- `src/app/forgot-password/forgot-password-form.tsx` — recovery redirect and check-email state
- `src/app/forgot-password/page.tsx` — recovery lede
- `src/app/reset-password/page.tsx` — ready, signed-in, invalid, and success states
- `src/app/reset-password/reset-password-form.tsx` — new password, confirmation, visibility, guidance
- `src/app/reset-password/actions.ts` — gated server-side password update

### Tests

- `src/lib/auth/recovery.test.ts`
- `src/lib/auth/recovery-session.test.ts`
- `src/lib/auth/callback.test.ts`
- `src/lib/auth/redirect.test.ts`
- `src/app/reset-password/actions.test.ts`
- `src/app/reset-password/reset-password-form.test.tsx`
- `src/app/signup/signup-form.test.tsx`

### Docs

- `docs/product-development/P29-player-experience/P29_1_AUTH_RECOVERY_REPORT.md`

Unrelated dirty work, including the uncommitted P28 release report and the P29.0 audit, was preserved.

---

## 4. Security analysis

| Control | Implementation |
|---|---|
| No recovery token exposure | Callback redirects to `/reset-password` with no `code` or `token_hash`. Pages do not render those values. |
| No password or token logging | Recovery source contains no `console` logging of credentials or secrets. |
| Open-redirect prevention | `safeNextPath` still rejects absolute, protocol-relative, and non-allowlisted destinations. `/reset-password` is an exact allowlist entry only. |
| Recovery session required | Password update requires the httpOnly gate cookie, matching `getUser()` id, and non-password AMR when claims are present. |
| Ordinary sessions blocked | A signed-in password session without a recovery gate cannot open or submit the recovery form. |
| Account enumeration | Forgot-password success copy remains generic for known and unknown addresses. |
| Expired / invalid / reused links | Failed exchange redirects to `/reset-password?error=link-expired`. |
| Another user's account | Update uses the recovery session only. No client-supplied user id is accepted. |
| Middleware unchanged | Session refresh and route protection were not weakened. |
| No service role in client | Recovery uses the existing anon SSR/browser clients. Service role was used only in a local disposable-fixture script outside the app. |
| CSRF | Server Action uses Next.js origin checks plus the recovery gate. |
| Cookie flags | Recovery gate is `httpOnly`, `sameSite=lax`, `path=/`, `maxAge=3600`, `secure` in production. |

Residual notes:

- If a JWT has no AMR claim, the gate cookie plus `getUser()` remain the session check. Password-only AMR still blocks an ordinary session even if the gate cookie is present.
- `?updated=1` is a success display flag, not an authorization token.
- Hosted Auth Site URL / redirect allowlist remain an operational dependency. A generated recovery action link followed during verification was rewritten to the production Site URL rather than localhost.

---

## 5. Test coverage and results

### Automated

| Case | Result | Evidence |
|---|---|---|
| Recovery callback URL and allowlist | PASS | `recovery.test.ts`, `redirect.test.ts` |
| Weak password / mismatch schema | PASS | `recovery.test.ts`, `actions.test.ts` |
| Recovery gate vs ordinary password AMR | PASS | `recovery-session.test.ts` |
| Invalid / reused recovery callback | PASS | `callback.test.ts` |
| Token hash stripped from redirect | PASS | `callback.test.ts` |
| Unsafe `next` rejected | PASS | `callback.test.ts`, local browser check |
| Reset form labels and invalid-link UI | PASS | form tests |
| Unit lane | PASS | `npm test` — 158 files, 1363 tests |

### Local browser / isolated contexts

| Case | Result | Evidence |
|---|---|---|
| Forgot-password request, unknown address | PASS | Generic check-email copy; no enumeration |
| `/reset-password` with no session | PASS | “Reset link unavailable”; update form absent |
| Invalid callback code | PASS | Lands on `/reset-password?error=link-expired`; code not left in the URL |
| Ordinary player session on `/reset-password` | PASS | Signed-in recovery page; set-password form absent |
| Player login landing | PASS | `/workspace/player` |
| Player logout | PASS | Player home gated again |
| Organiser login landing | PASS | `/workspace/organizer` |
| Valid recovery via token hash | PASS | Disposable fixture reached the set-password form |
| Recovery page refresh | PASS | Form remained available after reload |
| Weak password | PASS | Form remained; password not updated |
| Password mismatch | PASS | “Passwords do not match…” |
| Successful password update | PASS | `/reset-password?updated=1` |
| Reused recovery token | PASS | Fail-closed expired-link state |
| Old password after update | PASS | Sign-in rejected |
| New password sign-in | PASS | Left `/login` after the new password |
| Unsafe callback `next` | PASS | Stayed on local `/login`; no external redirect |
| Mobile reset page at 390px | PARTIAL | Invalid-link page rendered in a mobile viewport; screenshot capture timed out |
| Real inbox click-through | NOT EXERCISED | SMTP delivery was not used |
| Live PKCE `?code=` email link | NOT COMPLETED | Generated action link rewrote to the production Site URL |
| Live OTP expiry wait | NOT EXERCISED | Covered by invalid/reused fail-closed paths |

The disposable Auth user was deleted after both recovery runs.

---

## 6. Build / typecheck / lint

| Check | Result |
|---|---|
| `npx tsc --noEmit` | PASS |
| `npm run lint` | PASS — 0 errors, 66 pre-existing docs-script warnings |
| `npm test` | PASS — 158 files, 1363 tests |
| `npm run build` | PASS — `/reset-password` present as a dynamic route |

---

## 7. Production configuration requirements

These were not changed in this phase. They must be confirmed before a production recovery email can complete:

1. Supabase Auth Site URL should be the production app origin.
2. Redirect allowlist must include:
   - `https://micronestmicrotoolsesports.vercel.app/auth/callback`
   - local `http://localhost:3000/auth/callback` if local recovery testing is required
3. Recovery emails must be able to send through the configured SMTP / Auth mailer.
4. The recovery email link must return to `/auth/callback`. Default ConfirmationURL links that arrive with `?code=` are supported. Custom templates that send `token_hash` and `type=recovery` are also supported.
5. After deploy, `/reset-password` must exist on the production host. It does not exist on current production.
6. `NEXT_PUBLIC_APP_URL` should remain the public app origin. The request form currently builds `redirectTo` from `window.location.origin`, then relies on the Supabase allowlist.

No dashboard mutation was performed.

---

## 8. Remaining limitations

- Production does not yet contain this recovery page or callback behavior.
- Real recovery email delivery and inbox click-through were not exercised.
- The PKCE email-link path is implemented and unit-tested, but the live generated action link was rewritten to the current production Site URL, where this phase is not deployed.
- Live token TTL expiry was not waited out; invalid and reused tokens cover the fail-closed path.
- Signed-in organiser accounts that open `/reset-password` see the same ordinary-session block. Recovery itself remains portal-agnostic and does not add a workspace switcher.
- Password policy remains the existing minimum of 8 characters, matching signup and login.

---

## 9. Final verdict

**CONDITIONAL PASS**

The local product now has a complete recovery journey: request, check-email, gated set-password page, validated server update, success state, and sign-in with the new password. Security gates, open-redirect protection, ordinary-session isolation, and reused-link handling were verified locally.

The verdict stays conditional because production Auth redirect/SMTP settings were not re-certified, real inbox delivery was not exercised, and this work has not been committed, pushed, or deployed.

Stop for review.
