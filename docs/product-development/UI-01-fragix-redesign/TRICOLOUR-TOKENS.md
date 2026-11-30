# FRAGIX UI tricolour tokens

Approved Indian tricolour direction applied on top of UI-01B arena foundation.

| Role | Hex | Usage |
| --- | --- | --- |
| Saffron | `#FF9933` | Primary actions, active nav, highlights (`accent-*`, `primary`) |
| White | `#FFFFFF` | Typography / paper / primary-foreground |
| India green | `#138808` | Success, verified, approved states only (`success`) |
| Ashoka Chakra navy | `#000080` | Restrained secondary accents (`navy-*`, info badge) |
| Arena | `#0A0E14` | Graphite background (`arena-950`) |

Sources of truth:

- `src/app/globals.css` `@theme`
- `src/config/brand.ts`
- `src/lib/share-kit/colors.ts`

Official FRAGIX logo artwork is unchanged and not recoloured.
Runtime URL: `/assets/Logo/fragix-logo.png` (identical bytes to master `Fragix Logo.png`).
The spaced path `/assets/Logo/Fragix%20Logo.png` 404s on Vercel and must not be used at runtime.
Green must not imply tournament publishing approval unless the listing is actually approved.
