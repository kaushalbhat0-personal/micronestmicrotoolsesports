# 04 — Signup and Session Tests (P14-D14)

**Surface:** Vercel Preview @ `890e16c`  
**Accounts:** disposable `@micronest-esports.invalid` only  
**Secrets:** passwords, tokens, and cookie values withheld

## Method

Chromium Playwright against the protected Preview (temporary bypass headers).  
Evidence: `browser-evidence.json` + screenshots in this folder.

## Results

| Case | Result |
|---|---|
| Valid email/password signup | PASS — immediate session |
| Redirect to `/onboarding/profile` | PASS |
| No confirmation-pending screen | PASS (no resend / check-inbox / confirm-your-email UI) |
| Invalid email HTML validation | PASS |
| Short password validation | PASS |
| Password mismatch alert | PASS |
| Existing email (`already registered`) | PASS |
| Auth cookie on Esports project | PASS — cookie name `sb-knniommcyyhbyiwljisk-auth-token` present |
| Session after refresh | PASS — Account menu remains |
| Logout | PASS — Sign up / Log in restored |
| Subsequent login (wrong then correct password) | PASS |
| Safe `?next=` (blocks `https://evil.example`) | PASS — lands on `/workspace/teams` |

## Notes

- Signup page copy may mention “no email confirmation”; that is policy messaging, not a pending workflow.
- After a failed login attempt, a fresh `/login` navigation was used before the successful attempt to avoid residual transition state.
