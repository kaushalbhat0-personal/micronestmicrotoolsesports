export const siteConfig = {
  name: "FRAGIX",
  tagline: "Where Competition Connects",
  category: "Global Esports Network",
  description:
    "FRAGIX is a competitive esports platform connecting players, teams and tournament organisers. Build your presence, discover competitions and bring your next tournament to life — starting with BGMI.",
  /**
   * Stable copyright year for SSR/CSR markup parity.
   * Do not derive from `new Date()` during render — that hydrates differently
   * across server/client clocks and time zones near year boundaries.
   */
  copyrightYear: 2026,
  /**
   * Official master logo artwork: `public/assets/Logo/Fragix Logo.png`
   * (kept as the named master). Runtime/public URL must be space-free —
   * Vercel 404s `/assets/Logo/Fragix%20Logo.png`. Served twin (identical
   * bytes): `/assets/Logo/fragix-logo.png`. Favicon remains interim
   * geometric `src/app/icon.svg` until a dedicated icon asset is approved.
   */
  markStatus: "official-logo" as const,
  logoSrc: "/assets/Logo/fragix-logo.png",
  logoHref: "/assets/Logo/fragix-logo.png",
} as const;
