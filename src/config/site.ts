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
  /** Interim geometric mark only — final approved brand logo still required. */
  markStatus: "interim-geometric" as const,
} as const;
