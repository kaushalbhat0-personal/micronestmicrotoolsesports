# 02 — Production Auth Configuration (P14-D14)

**Supabase project:** `knniommcyyhbyiwljisk`  
**Mutation:** none (read-only attempt only)

## Dashboard / Management API (this run)

`GET https://api.supabase.com/v1/projects/knniommcyyhbyiwljisk/config/auth`  
with the local `SUPABASE_ACCESS_TOKEN` returned **HTTP 401**  
`{"message":"Invalid access token"}`.

**Production Auth dashboard values for this run: UNVERIFIED via API.**

Do **not** treat `supabase/config.toml` as production truth. Do **not** treat
behavioral probes alone as a certified dashboard read (per P14-D14 brief).

## Owner dashboard inspection steps (required to close verification)

1. Open Supabase Dashboard → project **`knniommcyyhbyiwljisk`** (Esports only; never LMS).
2. **Authentication → Providers → Email**
   - Note whether **Confirm email** is enabled or disabled.
   - Product policy expects confirmation **disabled** / autoconfirm **on** for frictionless signup.
3. **Authentication → URL Configuration**
   - Record **Site URL** (expected production app host).
   - Record **Redirect URLs** allowlist (production callback, preview callbacks if used, localhost as needed).
4. **Authentication → Emails / SMTP** (if password recovery must deliver mail)
   - Confirm SMTP / rate limits; recovery `redirectTo` must be allowlisted.
5. Screenshot or export settings for the audit trail; **do not change** unless separately authorized.

## Related evidence (not a dashboard substitute)

| Source | Finding | Weight |
|---|---|---|
| Historical Management API (2026-11-16, P14-D11) | `mailer_autoconfirm=true`, `site_url` production Vercel host, allowlist largely localhost | Historical only |
| P14-D14 Preview signup | Immediate session + cookie `sb-knniommcyyhbyiwljisk-auth-token`; no confirmation-pending UI | Behavioral / Preview |
| Local `config.toml` | `enable_confirmations = false` | Local only |

## Password recovery redirect behavior

Not re-certified from the dashboard this run. Prior runs showed recovery link
generation may rewrite preview `redirectTo` hosts to the production Site URL when
the preview origin is missing from the allowlist. Owner must confirm allowlist
compatibility for production + any preview recovery testing.

## Production domain compatibility

App auth callback: `/auth/callback` with `safeNextPath` / `safeSignupNextPath`.  
Compatible with production Site URL **if** dashboard Site URL and allowlist match
the live production host. **Unverified** until owner completes steps above.

## Confirmation status for verdict

**Production email confirmation: UNVERIFIED** (API access unavailable; no dashboard mutation performed).
