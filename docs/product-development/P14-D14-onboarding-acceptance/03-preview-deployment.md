# 03 — Preview Deployment (P14-D14)

Production was **not** promoted or redeployed.

## Deployment record

| Field | Value |
|---|---|
| Vercel project | `micronestmicrotoolsesports` (`prj_qIXcAEb9pL2Cnf2HCJesyVndAJ4Y`) |
| Team | `kaushal-bhats-projects` |
| Deployment ID | `dpl_5NprVTH7o8mNGcqfo75KLgyvuVFc` |
| URL | `https://micronestmicrotoolsesports-hmbjos0xd-kaushal-bhats-projects.vercel.app` |
| Ready state | `READY` |
| Target | Preview (`target: null`, not production) |
| Source | CLI deploy of committed tree |
| Git ref / SHA | `new-platform` / `890e16cbab0ecc03c2e562e9fe18915bca5e9eff` |
| Commit message | `docs(p14-d13): note docs follow-up SHA in execution summary` |

## Supabase project binding

Preview env keys (names only; values not decrypted/printed) include  
`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_*`.  
No LMS-named env keys observed. Browser session cookie name was  
`sb-knniommcyyhbyiwljisk-auth-token` → Esports ref **`knniommcyyhbyiwljisk`**.

## Protection

Temporary automation bypass was issued for acceptance, then **revoked** after tests.  
A shareable `_vercel_share` link may have been created earlier in the run; if still
active in the Vercel UI for this deployment, revoke it from the deployment
protection panel (secret not retained in docs).

## Production environment

No production env edits, aliases, or promotions performed in this milestone.
