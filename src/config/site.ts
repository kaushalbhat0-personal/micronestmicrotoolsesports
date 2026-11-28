export const siteConfig = {
  name: "FRAGIX",
  tagline: "Where Competition Connects",
  category: "Global Esports Network",
  description:
    "FRAGIX is a global esports network for competitive players — create your identity, share your card, and get BGMI ownership reviewed to appear in the public player registry. Starting with BGMI; multi-game ahead.",
  /**
   * Stable copyright year for SSR/CSR markup parity.
   * Do not derive from `new Date()` during render — that hydrates differently
   * across server/client clocks and time zones near year boundaries.
   */
  copyrightYear: 2026,
  /** Interim geometric mark only — final approved logo asset still required. */
  markStatus: "interim-geometric" as const,
} as const;
