# P22 Route & Navigation Changes

## Public navigation (hidden)

When `PUBLIC_ORG_BRAND_DISCOVERY_ENABLED === false`:

- Main Discover menu: no Organizations / Brands
- Mobile nav: same
- Footer: no org/brand links
- Homepage pathways: players, teams, tournaments, organisers only

## Deferred public routes (preserved modules)

| Route | Behavior |
|---|---|
| `/organizations` | LaunchDeferred shell (noindex) |
| `/organizations/[slug]` | LaunchDeferred shell (noindex) |
| `/brands` | LaunchDeferred shell (noindex) |
| `/brands/[slug]` | LaunchDeferred shell (noindex) |

Underlying readers/components remain in the repo for future re-enable.

## Preserved / emphasized routes

- `/signup?intent=player` → onboarding profile
- `/signup?intent=organiser` → `/onboarding/organiser`
- `/players`, `/teams`, `/organizers`, `/tournaments`
- `/workspace/teams`, `/workspace/organizer`
- Existing player profiles and Share Kit unchanged

## Sitemap

Marketing sitemap remains `/` and `/about` only — org/brand indexes were never sitemap-listed.

## Re-enable checklist

1. Flip `PUBLIC_ORG_BRAND_DISCOVERY_ENABLED` to `true`.
2. Restore Discover/footer links.
3. Confirm directory pages render readers again (flag gate removed/true).
4. Update About availability copy if needed.
